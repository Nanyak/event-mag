import { Request, Response } from 'express';
import catchErrors from '../utils/catchErrors';
import { queueWorker } from '../workers/queueWorkers';
import { redisService } from '../services/redis.service';
import { queueService } from '../services/queue.service';

// Start the queue worker for an event
export const startWorker = catchErrors(async (req: Request, res: Response) => {
  const { eventId } = req.params;
  const { batchSize = 10, processingInterval = 30 } = req.body;

  // Start the worker with specified settings
  await queueWorker.start(eventId, batchSize, processingInterval);

  res.json({
    success: true,
    message: 'Queue worker started',
    settings: { batchSize, processingInterval }
  });
});

// Stop the queue worker for an event
export const stopWorker = catchErrors(async (req: Request, res: Response) => {
  const { eventId } = req.params;

  // Stop the worker
  await queueWorker.stop(eventId);

  res.json({
    success: true,
    message: 'Queue worker stopped'
  });
});

// Update worker settings
export const updateWorkerSettings = catchErrors(async (req: Request, res: Response) => {
  const { eventId } = req.params;
  const { batchSize, processingInterval } = req.body;

  // Update worker settings
  await queueWorker.updateSettings(eventId, batchSize, processingInterval);

  res.json({
    success: true,
    message: 'Worker settings updated',
    settings: { batchSize, processingInterval }
  });
});

// Get queue statistics
export const getQueueStats = catchErrors(async (req: Request, res: Response) => {
  const { eventId } = req.params;

  let queueSize = 0;
  let activeUsers: string[] = [];
  let processedUsers = 0;
  let lastProcessed = null;
  let workerStatus: 'running' | 'stopped' | 'error' = 'stopped';
  let batchSize = 10;
  let processingInterval = 30;

  try {
    [queueSize, activeUsers, processedUsers, lastProcessed, workerStatus] = await Promise.all([
      redisService.getQueueSize(eventId),
      redisService.getActiveUsers(eventId),
      queueService.getProcessedUsersCount(eventId),
      queueService.getLastProcessedTime(eventId),
      queueWorker.getStatus(eventId)
    ]);
    batchSize = queueWorker.getBatchSize(eventId);
    processingInterval = queueWorker.getProcessingInterval(eventId);
  } catch (err) {
    // If Redis or MongoDB is empty, just use defaults above
    // Only log the error, do not throw or return 404
    console.warn('getQueueStats: returning default stats due to error:', err);
  }

  res.json({
    queueSize: queueSize || 0,
    activeUsers: activeUsers ? activeUsers.length : 0,
    processedUsers: processedUsers || 0,
    lastProcessed: lastProcessed || null,
    workerStatus: workerStatus || 'stopped',
    batchSize,
    processingInterval
  });
});

// Get queue users
export const getQueueUsers = catchErrors(async (req: Request, res: Response) => {
  const { eventId } = req.params;

  const users = await queueService.getQueueUsers(eventId);

  res.json(users);
});

// Process a batch of users
export const processQueueBatch = catchErrors(async (req: Request, res: Response) => {
  const { eventId } = req.params;
  const { batchSize = 10 } = req.body;

  const processed = await queueWorker.processEventQueue(eventId, batchSize);

  res.json({
    success: true,
    processed
  });
});

// Clear the queue
export const clearQueue = catchErrors(async (req: Request, res: Response) => {
  const { eventId } = req.params;

  await Promise.all([
    redisService.clearQueue(eventId),
    queueService.clearQueue(eventId)
  ]);

  res.json({
    success: true,
    message: 'Queue cleared'
  });
}); 