import { Router } from "express";
import {
  createEventHandler,
  getEventsHandler,
  getEventByIdHandler,
  updateEventHandler,
  deleteEventHandler,
} from "../controllers/event.controller";

const adminEventsRoutes = Router();

adminEventsRoutes.get("/", getEventsHandler);
adminEventsRoutes.get("/:id", getEventByIdHandler);
adminEventsRoutes.post("/", createEventHandler);
adminEventsRoutes.put("/:id", updateEventHandler);
adminEventsRoutes.delete("/:id", deleteEventHandler);

export default adminEventsRoutes; 