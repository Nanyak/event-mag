import { Router } from "express";
import {
  createTicketHandler,
  getTicketsHandlerbyEventId,
  updateTicketHandler,
  deleteTicketHandler,
  getTicketByIdHandler
} from "../controllers/ticket.controller";

const adminTicketsRoutes = Router();

adminTicketsRoutes.get("/:eventId", getTicketsHandlerbyEventId);
adminTicketsRoutes.get("/ticket/:id", getTicketByIdHandler);
adminTicketsRoutes.post("/", createTicketHandler);
adminTicketsRoutes.put("/:id", updateTicketHandler);
adminTicketsRoutes.delete("/:id", deleteTicketHandler);

export default adminTicketsRoutes; 