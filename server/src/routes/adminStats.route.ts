import { Router } from "express";
import { getStatsHandler } from "../controllers/adminStats.controller";

const adminStatsRoutes = Router();

adminStatsRoutes.get("/", getStatsHandler);

export default adminStatsRoutes; 