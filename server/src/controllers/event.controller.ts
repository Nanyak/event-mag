import { CREATED, OK, NOT_FOUND, BAD_REQUEST } from "../constants/http";
import EventModel from "../models/event.model";
import UserModel from "../models/user.model";
import catchErrors from "../utils/catchErrors";
import appAssert from "../utils/appAssert";
import PurchaseModel from "../models/purchase.model";
import TicketModel from "../models/ticket.model";
import { queueWorker } from "../workers/queueWorkers";
import { redisService } from "../services/redis.service";

export const createEventHandler = catchErrors(async (req, res) => {
  // Determine userId: from req.userId (authenticated) or req.body.userId (admin)
  const userId = req.userId || req.body.userId;
  const user = await UserModel.findById(userId);
  appAssert(user, NOT_FOUND, "User not found");
  
  const event = await EventModel.create({
    ...req.body,
    userId,
    author: {
      _id: user._id,
      name: user.name,
      username: user.username,
      image: user.image
    }
  });

  return res.status(CREATED).json(event);
});

export const getEventsHandler = catchErrors(async (req, res) => {
  try {
    const filter: any = {};
    if (req.query.category) {
      filter.category = req.query.category;
    }
    if (req.query.status) {
      filter.status = req.query.status;
    }
    const events = await EventModel.find(filter)
      .sort({ name: 1 })
      .populate('category')
      .lean();
    return res.status(OK).json(events);
  } catch (error) {
    console.error('Error fetching events:', error);
    throw error;
  }
});

export const getEventByIdHandler = catchErrors(async (req, res) => {
  const event = await EventModel.findById(req.params.id).populate('category');
  appAssert(event, NOT_FOUND, "Event not found");

  // Backend protection: If queue is running, require user to be ready
  const eventId = req.params.id;
  const isQueueActive = queueWorker.getStatus(eventId) === 'running';
  if (isQueueActive) {
    const userId = req.userId || req.query.userId || req.body.userId;
    if (!userId) {
      return res.status(403).json({ error: 'You must be logged in and wait your turn in the queue.' });
    }
    const isReady = await redisService.checkUserTurn(userId.toString(), eventId);
    if (!isReady) {
      return res.status(403).json({ error: 'You must wait your turn in the queue.' });
    }
  }

  return res.status(OK).json(event);
});

export const getEventsByUserIdHandler = catchErrors(async (req, res) => {
  const events = await EventModel.find({ userId: req.params.id }).sort({ createdAt: -1 }).populate('category').lean();
  appAssert(events, NOT_FOUND, "Events not found");
  return res.status(OK).json(events);
});

export const incrementEventViewsHandler = catchErrors(async (req, res) => {
  const event = await EventModel.findById(req.params.id).lean();
  appAssert(event, NOT_FOUND, "Event not found");

  // Check if user has already viewed this event
  const userIdStr = req.userId.toString();
  const hasViewed = event.viewedBy?.some(id => id.toString() === userIdStr);
  
  if (!hasViewed) {
    // Increment views and add user to viewedBy array
    const updatedEvent = await EventModel.findByIdAndUpdate(
      req.params.id,
      { 
        $inc: { views: 1 },
        $push: { viewedBy: req.userId }
      },
      { new: true }
    );
    return res.status(OK).json(updatedEvent);
  }

  // If user has already viewed, just return the current event
  return res.status(OK).json(event);
});

export const getEventsByTitleHandler = catchErrors(async (req, res) => {
  const { title, category } = req.query;
  if (!title) {
    return res.status(BAD_REQUEST).json({ message: 'Title query parameter is required' });
  }
  const filter: any = {
    title: { $regex: title as string, $options: 'i' }
  };
  if (category) {
    filter.category = category;
  }
  const events = await EventModel.find(filter)
    .sort({ createdAt: -1 })
    .populate('category')
    .lean();
  return res.status(OK).json(events);
});

// Event summary controller
export const getEventSummaryHandler = catchErrors(async (req, res) => {
  const eventId = req.params.id;

  // Get all tickets for the event
  const tickets = await TicketModel.find({ eventId });

  // Get all confirmed purchases for the event
  const purchases = await PurchaseModel.find({ eventId, status: "confirmed" });

  // Calculate total revenue
  const revenue = purchases.reduce((sum, p) => sum + p.totalPrice, 0);

  // Calculate total possible revenue
  const totalRevenue = tickets.reduce(
    (sum, t) => sum + Number(t.price) * Number(t.quantity.total),
    0
  );

  // Calculate tickets sold (sum of all ticket quantities in purchases)
  const ticketsSold = tickets.reduce((sum, t) => sum + Number(t.quantity.sold), 0);

  // Calculate total tickets
  const totalTickets = tickets.reduce((sum, t) => sum + Number(t.quantity.total), 0);

  // Tickets by type
  const ticketsByType = tickets.map(t => ({
    name: t.name,
    price: t.price,
    sold: t.quantity.sold,
    total: t.quantity.total,
  }));

  // Get event views
  const event = await EventModel.findById(eventId);
  const views = event?.views || 0;

  // Chart data: aggregate purchases by date
  const salesMap: { [key: string]: { revenue: number; tickets: number } } = {};
  purchases.forEach(p => {
    const date = p.createdAt.toISOString().slice(0, 10); // 'YYYY-MM-DD'
    if (!salesMap[date]) salesMap[date] = { revenue: 0, tickets: 0 };
    salesMap[date].revenue += p.totalPrice;
    salesMap[date].tickets += p.tickets.reduce((sum, t) => sum + t.quantity, 0);
  });
  const labels = Object.keys(salesMap).sort();
  const revenueArr = labels.map(date => salesMap[date].revenue);
  const ticketsArr = labels.map(date => salesMap[date].tickets);
  const chart = {
    labels,
    revenue: revenueArr,
    tickets: ticketsArr,
  };

  res.json({
    revenue,
    totalRevenue,
    ticketsSold,
    totalTickets,
    ticketsByType,
    views,
    chart,
  });
});

export const getEventCheckinStatsHandler = catchErrors(async (req, res) => {
  const eventId = req.params.id;

  // Get all tickets for the event
  const tickets = await TicketModel.find({ eventId });

  // Get all confirmed purchases for the event
  const purchases = await PurchaseModel.find({ eventId, status: "confirmed" });

  // Aggregate check-in stats by ticket type
  const byType = tickets.map(ticket => {
    let sold = 0;
    let checkedIn = 0;
    purchases.forEach(purchase => {
      purchase.tickets.forEach(t => {
        if (String(t.ticketId) === String(ticket._id)) {
          sold += t.quantity;
          if (purchase.checked) checkedIn += t.quantity;
        }
      });
    });
    return {
      name: ticket.name,
      price: ticket.price,
      sold,
      checkedIn,
      total: ticket.quantity.total,
      checkinRate: sold ? Math.round((checkedIn / sold) * 100) : 0,
    };
  });

  // Total stats
  const totalSold = byType.reduce((sum, t) => sum + t.sold, 0);
  const totalCheckedIn = byType.reduce((sum, t) => sum + t.checkedIn, 0);
  const checkinRate = totalSold ? Math.round((totalCheckedIn / totalSold) * 100) : 0;

  res.json({
    byType,
    totalSold,
    totalCheckedIn,
    checkinRate,
  });
});

export const updateEventHandler = catchErrors(async (req, res) => {
  const event = await EventModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
  appAssert(event, NOT_FOUND, "Event not found");
  return res.status(OK).json(event);
});

export const deleteEventHandler = catchErrors(async (req, res) => {
  const event = await EventModel.findByIdAndDelete(req.params.id);
  appAssert(event, NOT_FOUND, "Event not found");
  return res.status(OK).json({ success: true });
});

