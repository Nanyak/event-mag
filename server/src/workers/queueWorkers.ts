import { receiveMessage, deleteMessage } from '../services/sqs.service';
import { redisService } from '../services/redis.service';
import { queueService } from '../services/queue.service';

interface WorkerSettings {
  batchSize: number;
  processingInterval: number; // in seconds
  status: 'running' | 'stopped';
  timer: NodeJS.Timeout | null;
}

class QueueWorker {
  private workers: Map<string, WorkerSettings> = new Map();

  start(eventId: string, batchSize = 10, processingInterval = 30): void {
    let worker = this.workers.get(eventId);
    if (worker && worker.status === 'running') {
      console.log(`Queue worker for event ${eventId} is already running`);
      return;
    }
    if (!worker) {
      worker = {
        batchSize,
        processingInterval,
        status: 'stopped',
        timer: null,
      };
      this.workers.set(eventId, worker);
    } else {
      worker.batchSize = batchSize;
      worker.processingInterval = processingInterval;
    }
    worker.status = 'running';
    worker.timer = setInterval(() => {
      this.processEventQueue(eventId, worker!.batchSize).catch(err => {
        console.error(`Error processing queue for event ${eventId}:`, err);
      });
    }, worker.processingInterval * 1000);
    console.log(`Queue worker for event ${eventId} started`);
  }

  stop(eventId: string): void {
    const worker = this.workers.get(eventId);
    if (!worker || worker.status === 'stopped') {
      console.log(`Queue worker for event ${eventId} is not running`);
      return;
    }
    if (worker.timer) {
      clearInterval(worker.timer);
      worker.timer = null;
    }
    worker.status = 'stopped';
    console.log(`Queue worker for event ${eventId} stopped`);
  }

  updateSettings(eventId: string, batchSize: number, processingInterval: number): void {
    const worker = this.workers.get(eventId);
    if (!worker) {
      this.workers.set(eventId, {
        batchSize,
        processingInterval,
        status: 'stopped',
        timer: null,
      });
      return;
    }
    worker.batchSize = batchSize;
    worker.processingInterval = processingInterval;
    if (worker.status === 'running') {
      // Restart interval with new settings
      if (worker.timer) clearInterval(worker.timer);
      worker.timer = setInterval(() => {
        this.processEventQueue(eventId, worker!.batchSize).catch(err => {
          console.error(`Error processing queue for event ${eventId}:`, err);
        });
      }, worker.processingInterval * 1000);
    }
  }

  getStatus(eventId: string): 'running' | 'stopped' {
    const worker = this.workers.get(eventId);
    return worker ? worker.status : 'stopped';
  }

  getBatchSize(eventId: string): number {
    const worker = this.workers.get(eventId);
    return worker ? worker.batchSize : 10;
  }

  getProcessingInterval(eventId: string): number {
    const worker = this.workers.get(eventId);
    return worker ? worker.processingInterval : 30;
  }

  async processEventQueue(eventId: string, batchSize: number): Promise<number> {
    const queueKey = `queue:${eventId}`;
    const readyKey = `ready:${eventId}`;
    const lockKey = `queue:lock:${eventId}`;
    const lockValue = Date.now() + Math.random();
    // Try to acquire lock (set if not exists, expire in 5 seconds)
    const acquired = await redisService.getClient().set(lockKey, lockValue, 'EX', 5, 'NX');
    if (!acquired) {
      console.log(`processEventQueue: Could not acquire lock for event ${eventId}, skipping.`);
      return 0;
    }
    let processedCount = 0;
    try {
      // Get current ready users
      const readyUsers = await redisService.getClient().smembers(readyKey);
      if (readyUsers.length >= batchSize) {
        console.log('Batch already full');
        return 0;
      }
      // Get next users from Redis sorted set (strict FIFO)
      const needed = batchSize - readyUsers.length;
      const userIds = await redisService.getClient().zrange(queueKey, 0, needed - 1);
      if (!userIds || userIds.length === 0) {
        console.log('No users waiting in queue');
        return 0;
      }
      for (const userId of userIds) {
        // Mark as ready in Redis (with expiration)
        await redisService.markUserReady(userId, eventId);
        // Update MongoDB, notify user, etc.
        await queueService.updateQueueEntryStatus(userId, eventId, 'ready');
        processedCount++;
        console.log(`Processed and marked user ${userId} as ready for event ${eventId}`);
      }
    } finally {
      // Release the lock
      await redisService.getClient().del(lockKey);
    }
    return processedCount;
  }
}

export const queueWorker = new QueueWorker();
