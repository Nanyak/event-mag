import { Router } from "express";
import { getRecommendedEvents } from "../controllers/recommend.controller";

const recommendRouter = Router();
recommendRouter.get("/", getRecommendedEvents);
export default recommendRouter;

