import {Router} from "express"
import {joinTicketQueue, getQueuePosition, getQueueStatus, processQueueBatch, testRedis, getQueueStats, completePurchase} from "../controllers/sqs.controller"
const sqsRouter = Router();
// Queue entry endpoint
sqsRouter.post("/queue/join", joinTicketQueue);

// Check position endpoint
sqsRouter.get("/queue/position/:userId", getQueuePosition);

// Queue status endpoint (is it user's turn?)
sqsRouter.get("/queue/status/:userId", getQueueStatus);

// Admin endpoint to process next batch of users
sqsRouter.post("/queue/process", processQueueBatch);
// queue next user if purchase completed
sqsRouter.post("/queue/complete-purchase", completePurchase);
// Test Redis endpoint
sqsRouter.post("/redis/test", testRedis);
//workers endpoints
// Worker control
// sqsRouter.post("/queue/worker/start", startQueueWorker);
// sqsRouter.post("/queue/worker/stop", stopQueueWorker);
sqsRouter.get("/queue/stats/:eventId", getQueueStats);

export default sqsRouter;