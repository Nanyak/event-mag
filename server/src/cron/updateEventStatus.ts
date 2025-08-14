import EventModel from '../models/event.model';

// This function will be called by a cron scheduler (e.g., every hour)
export async function updatePastEvents() {
  const now = new Date();
  const twelveHoursAgo = new Date(now.getTime() - 12 * 60 * 60 * 1000);

  // Update all events where eventDate is before 12 hours ago and status is not 'past'
  const result = await EventModel.updateMany(
    {
      eventDate: { $lt: twelveHoursAgo },
      status: { $ne: 'past' },
    },
    { $set: { status: 'past' } }
  );
  console.log(`Updated ${result.modifiedCount} events to status 'past'`);
}



