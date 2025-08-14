import { Request, Response } from "express";
import Event from "../models/event.model";
import User from "../models/user.model";
import Ticket from "../models/ticket.model";

export const getStatsHandler = async (req: Request, res: Response) => {
  try {
    const { 
      eventSort = 'createdAt', 
      eventOrder = 'desc',
      eventSearch = '',
      userSort = 'createdAt',
      userOrder = 'desc',
      userSearch = ''
    } = req.query;

    // Get total events
    const totalEvents = await Event.countDocuments();

    // Get total users
    const totalUsers = await User.countDocuments();

    // Get total tickets sold and revenue
    const tickets = await Ticket.find();
    const totalTicketsSold = tickets.reduce((sum: number, ticket) => sum + Number(ticket.quantity.sold || 0), 0);
    const totalRevenue = tickets.reduce((sum: number, ticket) => sum + (Number(ticket.price) * Number(ticket.quantity.sold || 0)), 0);

    // Get recent events with search and sort
    const eventQuery = eventSearch 
      ? { 
          $or: [
            { title: { $regex: eventSearch, $options: 'i' } },
            { location: { $regex: eventSearch, $options: 'i' } }
          ]
        }
      : {};

    const recentEvents = await Event.find(eventQuery)
      .sort({ [eventSort as string]: eventOrder === 'desc' ? -1 : 1 })
      .limit(5)
      .select('title eventDate location image createdAt');

    // Get top selling events
    const eventTickets = await Ticket.aggregate([
      {
        $group: {
          _id: "$eventId",
          totalSold: { $sum: "$quantity.sold" },
          totalRevenue: { $sum: { $multiply: ["$price", "$quantity.sold"] } }
        }
      },
      { $sort: { totalSold: -1 } },
      { $limit: 5 }
    ]);

    // Get event details for top selling events
    const topSellingEvents = await Event.find({
      _id: { $in: eventTickets.map(et => et._id) }
    }).select('title eventDate location image');

    // Combine ticket stats with event details
    const topSellingEventsWithStats = topSellingEvents.map(event => {
      const ticketStats = eventTickets.find(et => et._id.toString() === event._id.toString());
      return {
        ...event.toObject(),
        totalSold: ticketStats?.totalSold || 0,
        totalRevenue: ticketStats?.totalRevenue || 0
      };
    });

    // Get users with search and sort
    const userQuery = userSearch
      ? {
          $or: [
            { name: { $regex: userSearch, $options: 'i' } },
            { email: { $regex: userSearch, $options: 'i' } },
            { username: { $regex: userSearch, $options: 'i' } }
          ]
        }
      : {};

    const users = await User.find(userQuery)
      .sort({ [userSort as string]: userOrder === 'desc' ? -1 : 1 })
      .limit(5)
      .select('name email username image createdAt');

    res.json({
      totalEvents,
      totalUsers,
      totalTicketsSold,
      totalRevenue,
      recentEvents,
      topSellingEvents: topSellingEventsWithStats,
      users
    });
  } catch (error) {
    console.error("Error fetching admin stats:", error);
    res.status(500).json({ message: "Error fetching admin statistics" });
  }
}; 