import PurchaseModel from "../models/purchase.model";
import catchErrors from "../utils/catchErrors";
import { CREATED, OK } from "../constants/http";
import crypto from "crypto";
import TicketModel from "../models/ticket.model";
import appAssert from "../utils/appAssert";
import { BAD_REQUEST } from "../constants/http";
import EventModel from "../models/event.model";

const generateQrToken = () => crypto.randomBytes(16).toString("hex");

export const createPurchaseHandler = catchErrors(async (req, res) => {
  const { userId, eventId, tickets } = req.body;

  // Validate tickets array
  appAssert(
    Array.isArray(tickets) && tickets.length > 0,
    BAD_REQUEST,
    "Tickets array is required and must not be empty"
  );

  // Calculate total price and validate tickets
  let totalPrice = 0;
  const validatedTickets = [];

  for (const ticket of tickets) {
    const { ticketId, quantity } = ticket;
    
    // Find ticket and validate
    const ticketDoc = await TicketModel.findById(ticketId);
    appAssert(ticketDoc, BAD_REQUEST, `Ticket ${ticketId} not found`);
    appAssert(
      ticketDoc.eventId.toString() === eventId,
      BAD_REQUEST,
      `Ticket ${ticketId} does not belong to event ${eventId}`
    );
    appAssert(
      ticketDoc.quantity.available >= quantity,
      BAD_REQUEST,
      `Not enough tickets available for ${ticketDoc.name}`
    );

    // Calculate price for this ticket type
    const ticketPrice = Number(ticketDoc.price) * quantity;
    totalPrice += ticketPrice;

    validatedTickets.push({
      ticketId,
      quantity,
      price: ticketDoc.price
    });

    // Update available tickets
    ticketDoc.quantity.available = Number(ticketDoc.quantity.available) - quantity;
    ticketDoc.quantity.sold = Number(ticketDoc.quantity.sold) + quantity;
    await ticketDoc.save();
  }

  const purchase = await PurchaseModel.create({
    userId,
    eventId,
    tickets: validatedTickets,
    totalPrice,
    qrToken: generateQrToken()
  });

  return res.status(CREATED).json(purchase);
});

export const getPurchaseHandler = catchErrors(async (req, res) => {
  const purchases = await PurchaseModel.find({ 
    userId: req.params.userId,
    status: { $ne: 'pending' }
  })
  .populate("eventId")
  .populate("tickets.ticketId")
  .exec();
  
  return res.status(OK).json(purchases);
});

export const cancelPurchaseHandler = catchErrors(async (req, res) => {
  const purchase = await PurchaseModel.findById(req.params.id);
  appAssert(purchase, BAD_REQUEST, "Purchase not found");
  appAssert(
    purchase.status === "pending" || purchase.status === "confirmed",
    BAD_REQUEST,
    "Can only cancel pending or confirmed purchases"
  );

  // Restore ticket quantities
  for (const ticket of purchase.tickets) {
    const ticketDoc = await TicketModel.findById(ticket.ticketId);
    if (ticketDoc) {
      ticketDoc.quantity.available = Number(ticketDoc.quantity.available) + ticket.quantity;
      ticketDoc.quantity.sold = Number(ticketDoc.quantity.sold) - ticket.quantity;
      await ticketDoc.save();
    }
  }

  purchase.status = "cancelled";
  await purchase.save();

  return res.status(OK).json(purchase);
});

export const confirmPurchaseHandler = catchErrors(async (req, res) => {
  const purchase = await PurchaseModel.findByIdAndUpdate(
    req.params.id, 
    { status: "confirmed" }, 
    { new: true }
  );
  appAssert(purchase, BAD_REQUEST, "Purchase not found");
  await fetch('http://localhost:3001/sqs/queue/complete-purchase',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: purchase.userId, eventId: purchase.eventId })
    }
  );
  return res.status(OK).json(purchase);
});

export const checkinPurchaseHandler = catchErrors(async (req, res) => {
  const { qrToken } = req.body;
  // Find the purchase first (to get eventId)
  const purchaseDoc = await PurchaseModel.findOne({ qrToken }).populate("eventId");
  if (!purchaseDoc) return res.status(404).json({ message: "Purchase not found" });
  const now = new Date();
  // Check if the QR code is expired or already used
  const eventDate = new Date((purchaseDoc.eventId as any).eventDate);
  const twelveHoursMs = 12 * 60 * 60 * 1000;
  const isPast = eventDate.getTime() < now.getTime() - twelveHoursMs || purchaseDoc.checked;

  if (purchaseDoc.status === "past" || isPast) {
  return res.status(400).json({ error: "QR code expired or already used" });
}
  // Fetch the event to check eventDate
  const event = await EventModel.findById(purchaseDoc.eventId);
  if (!event) return res.status(404).json({ message: "Event not found" });

  // Only allow check-in within 11 hours before eventDate
  const checkinAllowedTime = new Date(event.eventDate.getTime() - 11 * 60 * 60 * 1000);
  if (now < checkinAllowedTime) {
    return res.status(400).json({ message: "Check-in is only allowed within 11 hours before the event date." });
  }

  // Only allow event creator to check in
  if (String(event.userId) !== String(req.userId)) {
    return res.status(403).json({ message: "Only the event creator can check in tickets for this event." });
  }

  // Atomic update: only set checked=true if currently false
  const purchase = await PurchaseModel.findOneAndUpdate(
    { qrToken, checked: false },
    { $set: { checked: true } },
    { new: true }
  );
  if (!purchase) return res.status(400).json({ message: "Already checked in or not found" });

  res.json({ success: true, purchase });
});

export const getPurchasesByEventHandler = catchErrors(async (req, res) => {
  const { eventId } = req.params;
  const purchases = await PurchaseModel.find({ eventId }).populate("tickets.ticketId");
  res.json(purchases);
});