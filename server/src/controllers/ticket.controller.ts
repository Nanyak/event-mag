import TicketModel from "../models/ticket.model";
import catchErrors from "../utils/catchErrors";
import appAssert from "../utils/appAssert";
import { NOT_FOUND } from "../constants/http";

export const createTicketHandler = catchErrors(async (req, res) => {
  const ticket = await TicketModel.create(req.body);
  return res.status(201).json(ticket);
});
export const getTicketsHandlerbyEventId = catchErrors(async (req, res) => {
  const tickets = await TicketModel.find({ eventId: req.params.eventId });
  appAssert(tickets, NOT_FOUND, "Tickets not found");
  return res.status(200).json(tickets);
});
export const updateTicketHandler = catchErrors(async (req, res) => {
  const ticket = await TicketModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
  appAssert(ticket, NOT_FOUND, "Ticket not found");
  res.json(ticket);
});

export const deleteTicketHandler = catchErrors(async (req, res) => {
  const ticket = await TicketModel.findByIdAndDelete(req.params.id);
  appAssert(ticket, NOT_FOUND, "Ticket not found");
  res.json({ success: true });
});

export const getTicketByIdHandler = catchErrors(async (req, res) => {
  const ticket = await TicketModel.findById(req.params.id);
  appAssert(ticket, NOT_FOUND, "Ticket not found");
  res.json(ticket);
});