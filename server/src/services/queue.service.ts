import { QueueEntry, IQueueEntry } from '../models/queueEntry.model';
import { redisService } from './redis.service';

class QueueService {
  // Create a queue entry in MongoDB
  async createQueueEntry(userId: string, eventId: string, metadata: any = {}): Promise<IQueueEntry> {
    // Get position from Redis
    const position = await redisService.getQueuePosition(userId, eventId);
    
    // Create MongoDB entry
    const queueEntry = new QueueEntry({
      userId,
      eventId,
      position,
      entryTime: new Date(),
      status: 'waiting',
      metadata
    });
    
    await queueEntry.save();
    return queueEntry;
  }
  
  // Update queue entry status
  async updateQueueEntryStatus(userId: string, eventId: string, status: IQueueEntry['status']): Promise<IQueueEntry | null> {
    const updates: Partial<IQueueEntry> = { status };
    
    if (status === 'ready' || status === 'processing') {
      updates.processedTime = new Date();
    }
    
    if (status === 'completed' || status === 'expired') {
      const entry = await QueueEntry.findOne({ userId, eventId, status: { $in: ['waiting', 'ready', 'processing'] } });
      if (entry) {
        const waitTime = entry.processedTime 
          ? (entry.processedTime.getTime() - entry.entryTime.getTime()) / 1000
          : (Date.now() - entry.entryTime.getTime()) / 1000;
        updates.waitTime = waitTime;
      }
    }
    
    return await QueueEntry.findOneAndUpdate(
      { userId, eventId, status: { $in: ['waiting', 'ready', 'processing'] } },
      updates,
      { new: true }
    );
  }
  
  // Get queue statistics for an event
  async getQueueStats(eventId: string): Promise<any> {
    const [
      totalEntries,
      waitingCount,
      readyCount,
      completedCount,
      expiredCount,
      avgWaitTime
    ] = await Promise.all([
      QueueEntry.countDocuments({ eventId }),
      QueueEntry.countDocuments({ eventId, status: 'waiting' }),
      QueueEntry.countDocuments({ eventId, status: 'ready' }),
      QueueEntry.countDocuments({ eventId, status: 'completed' }),
      QueueEntry.countDocuments({ eventId, status: 'expired' }),
      QueueEntry.aggregate([
        { $match: { eventId, waitTime: { $exists: true } } },
        { $group: { _id: null, avgWaitTime: { $avg: '$waitTime' } } }
      ])
    ]);
    
    return {
      totalEntries,
      waitingCount,
      readyCount,
      completedCount,
      expiredCount,
      avgWaitTime: avgWaitTime[0]?.avgWaitTime || 0
    };
  }
  
  // Get user's queue history
  async getUserQueueHistory(userId: string): Promise<IQueueEntry[]> {
    return await QueueEntry.find({ userId }).sort({ entryTime: -1 }).limit(10);
  }

  // Get number of processed users for an event
  async getProcessedUsersCount(eventId: string): Promise<number> {
    return await QueueEntry.countDocuments({ eventId, status: 'completed' });
  }

  // Get the last processed time for an event
  async getLastProcessedTime(eventId: string): Promise<Date | null> {
    const last = await QueueEntry.findOne({ eventId, status: 'completed', processedTime: { $exists: true } })
      .sort({ processedTime: -1 })
      .select('processedTime');
    return last?.processedTime || null;
  }

  // Get all queue users for an event
  async getQueueUsers(eventId: string): Promise<IQueueEntry[]> {
    return await QueueEntry.find({ eventId }).sort({ position: 1 });
  }

  // Clear all queue entries for an event
  async clearQueue(eventId: string): Promise<void> {
    await QueueEntry.deleteMany({ eventId });
  }
}

export const queueService = new QueueService();
