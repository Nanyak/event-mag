import { Router } from "express";
import { createTicketHandler, getTicketsHandlerbyEventId } from "../controllers/ticket.controller";
import authenticate from "../middleware/authenticate";

const ticketRoutes = Router();

// prefix: /tickets
ticketRoutes.post("/", authenticate, createTicketHandler);
ticketRoutes.get("/:eventId", getTicketsHandlerbyEventId);
export default ticketRoutes;
