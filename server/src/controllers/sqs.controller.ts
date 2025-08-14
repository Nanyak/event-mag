// import {sendMessage,receiveMessage, deleteMessage } from "../services/sqs.service";
// import catchErrors from "../utils/catchErrors";
// export const joinTicketQueue = catchErrors(async (req, res) => {
//   const { userId, eventId, metadata = {} } = req.body;
  
//   if (!userId || !eventId) {
//     throw new Error("userId and eventId are required");
//   }
  
//   // Generate a queue entry with timestamp
//   const queueName = `event-${eventId}-queue`;
//   const messageId = await sendMessage(JSON.stringify({
//     userId,
//     eventId,
//     timestamp: new Date().toISOString(),
//     ...metadata
//   }), queueName);
  
//   // Store position in Redis (implement this in a Redis service)
//   // await redisService.setQueuePosition(userId, eventId, position);
  
//   res.json({ 
//     success: true, 
//     messageId,
//     queueEntry: {
//       userId,
//       eventId,
//       entryTime: new Date().toISOString()
//     }
//   });
// });

// export const getQueuePosition = catchErrors(async (req, res) => {
//   const { userId } = req.params;
//   const { eventId } = req.query;
  
//   if (!userId || !eventId) {
//     throw new Error("userId and eventId are required");
//   }
  
//   // Get position from Redis (implement this in a Redis service)
//   // const position = await redisService.getQueuePosition(userId, eventId);
//   // const estimatedWaitTime = await calculateWaitTime(position);
  
//   // For now, return mock data
//   res.json({
//     userId,
//     eventId,
//     // position,
//     // estimatedWaitTime,
//     status: "waiting"
//   });
// });

// export const getQueueStatus = catchErrors(async (req, res) => {
//   const { userId } = req.params;
//   const { eventId } = req.query;
  
//   if (!userId || !eventId) {
//     throw new Error("userId and eventId are required");
//   }
  
//   // Check if user's turn has arrived (implement this logic)
//   // const isReady = await checkUserTurn(userId, eventId);
  
//   res.json({
//     userId,
//     eventId,
//     // isReady,
//     status: "waiting", // or "ready" or "expired"
//     // expirationTime: isReady ? new Date(Date.now() + 10*60000).toISOString() : null
//   });
// });

// export const processQueueBatch = catchErrors(async (req, res) => {
//   const { eventId, batchSize = 10 } = req.body;
  
//   if (!eventId) {
//     throw new Error("eventId is required");
//   }
  
//   const queueName = `event-${eventId}-queue`;
//   const messages = await receiveMessage(queueName, batchSize);
  
//   // Process the messages (implement this logic)
//   // const processedUsers = await processUsers(messages, eventId);
  
//   res.json({
//     success: true,
//     processed: messages?.length,
//     // users: processedUsers
//   });
// });
// sqs.controller.ts
import { Request, Response } from 'express';
import { sendMessage, receiveMessage, deleteMessage } from '../services/sqs.service';
import catchErrors from '../utils/catchErrors';
import { redisService } from '../services/redis.service';
import { queueService } from '../services/queue.service';
import { queueWorker } from '../workers/queueWorkers';

// Add Redis service import here when implemented

export const joinTicketQueue = catchErrors(async (req: Request, res: Response) => {
  const { userId, eventId } = req.body;
  
  if (!userId || !eventId) {
    return res.status(400).json({ error: "userId and eventId are required" });
  }

  try {
    // Use atomic join operation with rate limiting
    const { position, isNew, rateLimit } = await redisService.atomicJoinQueue(userId, eventId);
    
    res.json({
      success: true,
      position,
      isNew,
      rateLimit,
      message: isNew ? "Successfully joined queue" : "Already in queue"
    });
  } catch (error: any) {
    if (error.message.includes('Rate limit exceeded')) {
      return res.status(429).json({
        success: false,
        error: error.message,
        rateLimit: {
          remaining: 0,
          reset: error.message.match(/\d+/)?.[0] || 60
        }
      });
    }
    throw error; // Let the error handler deal with other errors
  }
});

export const getQueuePosition = catchErrors(async (req: Request, res: Response) => {
  const { userId } = req.params;
  const { eventId } = req.query;
  
  if (!userId || !eventId) {
    return res.status(400).json({ error: "userId and eventId are required" });
  }
  
  // Check if user is in ready set
  const isReady = await redisService.checkUserTurn(userId, eventId as string);
  let status: 'waiting' | 'ready' | 'expired' = 'waiting';
  let expirationTime: string | null = null;
  if (isReady) {
    status = 'ready';
    expirationTime = new Date(Date.now() + redisService.expirationTime).toISOString();
  } else {
    // Check if user is still in the queue
    const position = await redisService.getQueuePosition(userId, eventId as string);
    if (position === 0) {
      status = 'expired';
    }
  }
  const position = await redisService.getQueuePosition(userId, eventId as string);
  const estimatedWaitTime = await redisService.calculateWaitTime(position, eventId as string);
  res.json({
    userId,
    eventId,
    position,
    estimatedWaitTime,
    status,
    expirationTime
  });
});

export const getQueueStatus = catchErrors(async (req: Request, res: Response) => {
  const { userId } = req.params;
  const { eventId } = req.query;
  
  if (!userId || !eventId) {
    return res.status(400).json({ error: "userId and eventId are required" });
  }
  
  // Check if user's turn has arrived (implement later)
  const isReady = await redisService.checkUserTurn(userId, eventId as string);
  
  res.json({
    userId,
    eventId,
    isReady,
    status: isReady ? "ready" : "waiting",
    expirationTime: isReady ? new Date(Date.now() + redisService.expirationTime).toISOString() : null
  });

});

export const processQueueBatch = catchErrors(async (req: Request, res: Response) => {
  const { eventId, batchSize = 10 } = req.body;
  
  if (!eventId) {
    return res.status(400).json({ error: "eventId is required" });
  }
  
  const queueName = `event-${eventId}-queue`;
  const messages = await receiveMessage(queueName, batchSize);
  
  const processedUsers = [];
  
  for (const message of messages) {
    if (message?.ReceiptHandle && message?.Body) {
      try {
        // Parse the outer message
        const outerData = JSON.parse(message.Body);
        // Parse the inner message string
        const userData = JSON.parse(outerData.message);
        console.log('Processing message:', userData);
        processedUsers.push(userData);
        
        // Delete the message after processing
        await deleteMessage(message.ReceiptHandle);
        
        // Update Redis to mark user as ready
        if (userData.userId && userData.eventId) {
          await redisService.markUserReady(userData.userId, userData.eventId);
        } else {
          console.error('Invalid message data:', userData);
        }
      } catch (error) {
        console.error('Error processing message:', error);
      }
    }
  }
  
  res.json({
    success: true,
    processed: processedUsers.length,
    users: processedUsers
  });
});

// export const startQueueWorker = catchErrors(async (req: Request, res: Response) => {
//   queueWorker.start();
//   res.json({ success: true, message: 'Queue worker started' });
// });

// export const stopQueueWorker = catchErrors(async (req: Request, res: Response) => {
//   queueWorker.stop();
//   res.json({ success: true, message: 'Queue worker stopped' });
// });

export const getQueueStats = catchErrors(async (req: Request, res: Response) => {
  const { eventId } = req.params;
  
  if (!eventId) {
    return res.status(400).json({ error: "eventId is required" });
  }
  
  const redisQueueSize = await redisService.getQueueSize(eventId);
  
  // Get MongoDB stats if queue service exists
  let mongoStats = {};
  if (queueService.getQueueStats) {
    mongoStats = await queueService.getQueueStats(eventId);
  }
  
  res.json({
    eventId,
    redisQueueSize,
    mongoStats,
    timestamp: new Date().toISOString()
  });
});

// Define types for Redis test results
interface RedisOperationResult {
  success: boolean;
  position?: number;
  size?: number;
  isReady?: boolean;
  users?: any[];
}

interface RedisTestResults {
  connection: string;
  operations: {
    setPosition?: RedisOperationResult;
    getPosition?: RedisOperationResult;
    queueSize?: RedisOperationResult;
    markReady?: RedisOperationResult;
    checkTurn?: RedisOperationResult;
    activeUsers?: RedisOperationResult;
    cleanup?: RedisOperationResult;
  };
}

//
export const completePurchase = catchErrors(async (req: Request, res: Response) => {
  const { userId, eventId } = req.body;
  
  if (!userId || !eventId) {
    return res.status(400).json({ error: "userId and eventId are required" });
  }
  
  try {
    // Mark purchase as completed
    await queueService.updateQueueEntryStatus(userId, eventId, 'completed');
    
    // Remove user from Redis queue
    await redisService.removeFromQueue(userId, eventId);
    
    // Process next users in queue to fill up to batch size 3
    await queueWorker.processEventQueue(eventId, 3);
    
    res.json({
      success: true,
      message: "Purchase completed and next users processed"
    });
  } catch (error: any) {
    console.error("Error completing purchase:", error);
    res.status(500).json({
      success: false,
      error: error?.message || 'An unknown error occurred'
    });
  }
});

// Helper function to process the next user in queue
async function processNextUser(eventId: string): Promise<boolean> {
  try {
    const queueName = `event-${eventId}-queue`;
    const messages = await receiveMessage(queueName, 1);
    
    if (!messages || messages.length === 0) {
      console.log(`No users waiting in queue for event ${eventId}`);
      return false;
    }
    
    const message = messages[0];
    if (!message?.ReceiptHandle || !message?.Body) {
      console.error(`Invalid message format for event ${eventId}`);
      return false;
    }

    let userData;
    try {
      userData = JSON.parse(message.Body);
    } catch (error) {
      console.error(`Failed to parse message body for event ${eventId}:`, error);
      return false;
    }

    if (!userData.userId || !userData.eventId) {
      console.error(`Invalid user data in message for event ${eventId}:`, userData);
      return false;
    }
      
      console.log(`Processing next user ${userData.userId} for event ${eventId}`);
      
      // Mark user as ready in Redis
      await redisService.markUserReady(userData.userId, userData.eventId);
      
      // Update MongoDB status
      await queueService.updateQueueEntryStatus(userData.userId, userData.eventId, 'ready');
      
      // Delete message from SQS
      await deleteMessage(message.ReceiptHandle);
      
      return true;
  } catch (error) {
    console.error(`Error processing next user for event ${eventId}:`, error);
    return false;
  }
}

export const testRedis = catchErrors(async (req: Request, res: Response) => {
  const { userId, eventId } = req.body;
  
  if (!userId || !eventId) {
    return res.status(400).json({ error: "userId and eventId are required" });
  }
  
  try {
    // Test Redis connection and operations
    const results: RedisTestResults = {
      connection: "Connected successfully",
      operations: {}
    };
    
    // Test setQueuePosition
    const position = await redisService.setQueuePosition(userId, eventId);
    results.operations.setPosition = { success: true, position };
    
    // Test getQueuePosition
    const retrievedPosition = await redisService.getQueuePosition(userId, eventId);
    results.operations.getPosition = { success: true, position: retrievedPosition };
    
    // Test getQueueSize
    const queueSize = await redisService.getQueueSize(eventId);
    results.operations.queueSize = { success: true, size: queueSize };
    
    // Test markUserReady
    await redisService.markUserReady(userId, eventId);
    results.operations.markReady = { success: true };
    
    // Test checkUserTurn
    const isReady = await redisService.checkUserTurn(userId, eventId);
    results.operations.checkTurn = { success: true, isReady };
    
    // Test getActiveUsers
    const activeUsers = await redisService.getActiveUsers(eventId, 5);
    results.operations.activeUsers = { success: true, users: activeUsers };
    
    // Clean up test data
    await redisService.removeFromQueue(userId, eventId);
    results.operations.cleanup = { success: true };
    
    res.json({
      success: true,
      results
    });
  } catch (error: any) {
    console.error("Redis test failed:", error);
    res.status(500).json({
      success: false,
      error: error?.message || 'An unknown error occurred',
      stack: process.env.NODE_ENV === 'development' ? error?.stack : undefined
    });
  }
});
