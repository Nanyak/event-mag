import Redis from 'ioredis';
import { REDIS_HOST, REDIS_PORT, REDIS_PASSWORD, REDIS_USERNAME } from '../constants/env';
import { queueWorker } from '../workers/queueWorkers';


class RedisService {
  private client: Redis;
  private subClient!: Redis;
  private readonly QUEUE_PREFIX = 'queue:';
  private readonly READY_PREFIX = 'ready:';
  private readonly USER_PREFIX = 'user:';
  private readonly EXPIRATION_TIME = 60 * 10; // 10 minutes
  private readonly RATE_LIMIT_PREFIX = 'ratelimit:';
  private readonly DEFAULT_RATE_LIMIT = 5; // 5 requests
  private readonly DEFAULT_WINDOW = 60; // 60 seconds

  // Add public getter
  get expirationTime(): number {
    return this.EXPIRATION_TIME;
  }
  getClient(): Redis {
    return this.client;
  }
  constructor() {
    this.client = new Redis({
      host: REDIS_HOST,
      port: parseInt(REDIS_PORT),
      password: REDIS_PASSWORD,
      username: REDIS_USERNAME,
    });
    
    this.client.on('error', (err) => {
      console.error('Redis connection error:', err);
    });
    
    // Set up expiration listener
    this.setupExpirationListener();
  }
  
  private setupExpirationListener(): void {
    // Create a separate client for subscription
    this.subClient = new Redis({
      host: REDIS_HOST,
      port: parseInt(REDIS_PORT),
      password: REDIS_PASSWORD,
      username: REDIS_USERNAME,
    });
    
    // Enable keyspace notifications for expired events
    this.client.config('SET', 'notify-keyspace-events', 'Ex');
    
    // Subscribe to expired events
    this.subClient.psubscribe('__keyevent@0__:expired');
    
    // Handle expired keys
    this.subClient.on('pmessage', async (_pattern, _channel, message) => {
      // Check if it's a user key that expired
      if (message.startsWith(this.USER_PREFIX)) {
        const parts = message.split(':');
        if (parts.length >= 3) {
          const userId = parts[1];
          const eventId = parts[2];
          
          console.log(`User ${userId} ready status expired for event ${eventId}`);
          
          // Remove from ready queue
          await this.removeFromQueue(userId, eventId);
          // Immediately refill the ready set up to batch size 10
          await queueWorker.processEventQueue(eventId, 10);
          
          // Update MongoDB status
          try {
            const { queueService } = require('./queue.service');
            await queueService.updateQueueEntryStatus(userId, eventId, 'expired');
          } catch (err) {
            console.error('Error updating queue entry status:', err);
          }
        }
      }
    });
  }
  
  // Store user's position in queue with timestamp as score
  async setQueuePosition(userId: string, eventId: string): Promise<number> {
    const queueKey = `${this.QUEUE_PREFIX}${eventId}`;
    const timestamp = Date.now();
    
    // Add to sorted set with timestamp as score
    await this.client.zadd(queueKey, timestamp, userId);
    
    // Store user metadata
    await this.client.hset(
      `${this.USER_PREFIX}${userId}:${eventId}`,
      {
        joinTime: timestamp,
        status: 'waiting'
      }
    );
    
    // Get position (add 1 because Redis ranks are 0-based)
    const position = await this.client.zrank(queueKey, userId);
    
    // Log for debugging
    console.log(`User ${userId} added to queue ${eventId} at position ${position !== null ? position + 1 : 0} with timestamp ${timestamp}`);
    
    return position !== null ? position + 1 : 0;
  }

  // Get user's current position in queue
  async getQueuePosition(userId: string, eventId: string): Promise<number> {
    const queueKey = `${this.QUEUE_PREFIX}${eventId}`;
    const position = await this.client.zrank(queueKey, userId);
    
    // If user not found in queue, return 0
    return position !== null ? position + 1 : 0;
  }

  // Mark when it's a user's turn to purchase
  async markUserReady(userId: string, eventId: string): Promise<void> {
    const queueKey = `${this.QUEUE_PREFIX}${eventId}`;
    const readyKey = `${this.READY_PREFIX}${eventId}`;
    const userKey = `${this.USER_PREFIX}${userId}:${eventId}`;
    
    // Check if user exists in queue before removing
    const exists = await this.client.zscore(queueKey, userId);
    
    if (exists) {
      console.log(`Marking user ${userId} as ready and removing from queue ${eventId}`);
      
      // Remove from waiting queue
      await this.client.zrem(queueKey, userId);
      
      // Add to ready set with expiration
      await this.client.sadd(readyKey, userId);
      
      // Update user status
      await this.client.hset(userKey, 'status', 'ready');
      
      // Set expiration on user's ready status
      await this.client.expire(userKey, this.EXPIRATION_TIME);
    } else {
      console.log(`User ${userId} not found in queue ${eventId} or already marked ready`);
    }
  }
  

  // Check if it's a user's turn to purchase
  async checkUserTurn(userId: string, eventId: string): Promise<boolean> {
    const readyKey = `${this.READY_PREFIX}${eventId}`;
    const isMember = await this.client.sismember(readyKey, userId);
    return isMember === 1;
  }

  // Get total users in queue
  async getQueueSize(eventId: string): Promise<number> {
    const queueKey = `${this.QUEUE_PREFIX}${eventId}`;
    return await this.client.zcard(queueKey);
  }

  // Get currently active users in queue
  async getActiveUsers(eventId: string, limit: number = 10): Promise<string[]> {
    const queueKey = `${this.QUEUE_PREFIX}${eventId}`;
    return await this.client.zrange(queueKey, 0, limit - 1);
  }

  // Calculate estimated wait time based on position
  async calculateWaitTime(position: number, eventId: string): Promise<number> {
    // Simple calculation: 30 seconds per person
    // In a real system, you'd use historical processing rates
    return position * 30;
  }

  // Remove user from queue (when purchase completed or expired)
  async removeFromQueue(userId: string, eventId: string): Promise<void> {
    const queueKey = `${this.QUEUE_PREFIX}${eventId}`;
    const readyKey = `${this.READY_PREFIX}${eventId}`;
    const userKey = `${this.USER_PREFIX}${userId}:${eventId}`;
    
    await this.client.zrem(queueKey, userId);
    await this.client.srem(readyKey, userId);
    await this.client.del(userKey);
    
    console.log(`Removed user ${userId} from all queue data for event ${eventId}`);
  }
  
  async getReadyUsersCount(eventId: string): Promise<number> {
    const readyKey = `${this.READY_PREFIX}${eventId}`;
    return await this.client.scard(readyKey);
  }

  // Clear all users from the queue and ready sets for an event
  async clearQueue(eventId: string): Promise<void> {
    const queueKey = `${this.QUEUE_PREFIX}${eventId}`;
    const readyKey = `${this.READY_PREFIX}${eventId}`;
    // Remove all users from queue and ready sets
    await this.client.del(queueKey);
    await this.client.del(readyKey);
  }

  // Add rate limiting method
  async checkRateLimit(userId: string, eventId: string): Promise<{ allowed: boolean; remaining: number; reset: number }> {
    const key = `${this.RATE_LIMIT_PREFIX}${eventId}:${userId}`;
    const now = Date.now();
    const windowMs = this.DEFAULT_WINDOW * 1000;
    const limit = this.DEFAULT_RATE_LIMIT;

    // Get current count and window start
    const multi = this.client.multi();
    multi.zremrangebyscore(key, 0, now - windowMs); // Remove old entries
    multi.zcard(key); // Get current count
    multi.zadd(key, now, `${now}`); // Add current request
    multi.expire(key, this.DEFAULT_WINDOW); // Set expiry
    multi.zrange(key, 0, -1, 'WITHSCORES'); // Get all timestamps

    const results = await multi.exec();
    if (!results) {
      throw new Error('Redis transaction failed');
    }

    const count = results[1][1] as number;
    const timestamps = results[4][1] as string[];

    // Calculate reset time (oldest timestamp + window)
    const reset = timestamps.length > 0 
      ? parseInt(timestamps[1]) + windowMs 
      : now + windowMs;

    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      reset
    };
  }

  // Update atomicJoinQueue to include rate limiting
  async atomicJoinQueue(userId: string, eventId: string): Promise<{ position: number; isNew: boolean; rateLimit?: { remaining: number; reset: number } }> {
    // Check rate limit first
    const rateLimit = await this.checkRateLimit(userId, eventId);
    if (!rateLimit.allowed) {
      throw new Error(`Rate limit exceeded. Try again in ${Math.ceil((rateLimit.reset - Date.now()) / 1000)} seconds`);
    }

    const queueKey = `${this.QUEUE_PREFIX}${eventId}`;
    const userKey = `${this.USER_PREFIX}${userId}:${eventId}`;
    const seqKey = `queue:seq:${eventId}`;

    // Use Redis transaction to make the operation atomic
    const multi = this.client.multi();
    
    // Check if user exists and get current position
    multi.zrank(queueKey, userId);
    // Increment the sequence for this event
    multi.incr(seqKey);
    // Store user metadata (only if not exists)
    multi.hsetnx(userKey, 'status', 'waiting');

    const results = await multi.exec();
    if (!results) {
      throw new Error('Redis transaction failed');
    }

    const [positionResult, seqResult] = results;
    const position = positionResult[1] as number | null;
    const seq = seqResult[1] as number;

    let isNew = false;
    if (position === null) {
      // User not in queue, add with new sequence as score
      await this.client.zadd(queueKey, seq, userId);
      await this.client.hset(userKey, 'joinSeq', seq);
      isNew = true;
    }

    // Get user's position in queue using ZRANK
    const newPosition = await this.client.zrank(queueKey, userId);
    return { 
      position: newPosition !== null ? newPosition + 1 : 0, 
      isNew,
      rateLimit: {
        remaining: rateLimit.remaining,
        reset: rateLimit.reset
      }
    };
  }
}

export const redisService = new RedisService();