import { Router } from "express";
import { createEventHandler, getEventByIdHandler, getEventsByTitleHandler, getEventsByUserIdHandler, getEventsHandler, incrementEventViewsHandler, getEventSummaryHandler, getEventCheckinStatsHandler, updateEventHandler, deleteEventHandler } from "../controllers/event.controller";
import authenticate from "../middleware/authenticate";
import { getCategories, createCategory, updateCategory, deleteCategory } from "../controllers/category.controller";

const eventRoutes = Router();

// prefix: /events
eventRoutes.get("/", getEventsHandler);
eventRoutes.get("/search", getEventsByTitleHandler);
eventRoutes.get("/:id", getEventByIdHandler);
eventRoutes.get("/user/:id", getEventsByUserIdHandler);

eventRoutes.get("/:id/summary", getEventSummaryHandler);
eventRoutes.get("/:id/checkin-stats", getEventCheckinStatsHandler);
// Protected routes (require authentication)
eventRoutes.post("/", authenticate, createEventHandler);
eventRoutes.post("/:id/views", authenticate, incrementEventViewsHandler);
eventRoutes.put("/:id", authenticate, updateEventHandler);
eventRoutes.delete("/:id", authenticate, deleteEventHandler);
// Category routes
// Public
eventRoutes.get("/categories/getAll", getCategories);
// Admin only
eventRoutes.post("/categories", createCategory);
eventRoutes.put("/categories/:id", updateCategory);
eventRoutes.delete("/categories/:id", deleteCategory);

export default eventRoutes;
