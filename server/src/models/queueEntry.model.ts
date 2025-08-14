import mongoose, { Schema, Document } from 'mongoose';

export interface IQueueEntry extends Document {
  userId: string;
  eventId: string;
  entryTime: Date;
  processedTime?: Date;
  status: 'waiting' | 'ready' | 'processing' | 'completed' | 'expired' | 'abandoned';
  position: number;
  waitTime?: number;
  metadata?: Record<string, any>;
}

const QueueEntrySchema: Schema = new Schema({
  userId: { type: String, required: true },
  eventId: { type: String, required: true },
  entryTime: { type: Date, default: Date.now },
  processedTime: { type: Date },
  status: { 
    type: String, 
    enum: ['waiting', 'ready', 'processing', 'completed', 'expired', 'abandoned'],
    default: 'waiting'
  },
  position: { type: Number, required: true },
  waitTime: { type: Number },
  metadata: { type: Schema.Types.Mixed }
}, {
  timestamps: true
});

// Create compound index for faster lookups
QueueEntrySchema.index({ userId: 1, eventId: 1 });
QueueEntrySchema.index({ eventId: 1, status: 1 });

export const QueueEntry = mongoose.model<IQueueEntry>('QueueEntry', QueueEntrySchema);
