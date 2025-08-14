import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectToDatabase from "./config/db";
import errorHandler from "./middleware/errorHandler";
import authenticate from "./middleware/authenticate";
import authRoutes from "./routes/auth.route";
import userRoutes from "./routes/user.route";
import sessionRoutes from "./routes/session.route";
import eventRoutes from "./routes/event.route";
import { APP_ORIGIN, NODE_ENV, PORT } from "./constants/env";
import usersRoutes from "./routes/users.route";
import ticketRoutes from "./routes/ticket.route";
import purchaseRoutes from "./routes/purchase.route";
import qrcodeRoutes from "./routes/qrcode.route";
import vnpayRoutes from "./routes/vnpay.route";
import s3Router from "./routes/s3.route";
import sqsRouter from "./routes/sqs.route";
import { queueWorker } from "./workers/queueWorkers";
import adminEventsRoutes from "./routes/adminEvents.route";
import adminUsersRoutes from "./routes/adminUsers.route";
import adminTicketsRoutes from "./routes/adminTickets.route";
import adminStatsRoutes from "./routes/adminStats.route";
import queueRoutes from "./routes/queue.route";
import "./cron/updatePurchaseStatus";
import { updatePastEvents } from "./cron/updateEventStatus";
import recommendRoutes from "./routes/recommend.route";

const app = express();

// add middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: NODE_ENV === "development" ? ["http://localhost:3000", "http://localhost:3002"] : APP_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(cookieParser());

// health check
app.get("/", (_, res) => {
  return res.status(200).json({
    status: "healthy",
  });
});

// user routes
app.use("/auth", authRoutes);
app.use("/user", authenticate, userRoutes);
app.use("/sessions", authenticate, sessionRoutes);
app.use("/events", eventRoutes);
app.use("/users", usersRoutes);
app.use("/tickets", ticketRoutes);
app.use("/purchases", purchaseRoutes);
app.use("/qrcode", qrcodeRoutes);
app.use("/vnpay", vnpayRoutes);
app.use("/s3", s3Router);
app.use("/sqs", sqsRouter);
app.use("/queue", queueRoutes);
//admin routes
app.use("/admin/events", adminEventsRoutes);
app.use("/admin/users", adminUsersRoutes);
app.use("/admin/tickets", adminTicketsRoutes);
app.use("/admin/stats", adminStatsRoutes);
app.use("/admin/queue", queueRoutes);
app.use("/recommend", recommendRoutes);
// error handler
app.use(errorHandler);
//start queue worker

  // setTimeout(() => {
  // console.log('Starting queue worker...');
  //   queueWorker.start();
  // }, 5000);

setInterval(updatePastEvents, 60 * 60 * 1000); // every hour  
app.listen(PORT, async () => {
  console.log(`Server listening on port ${PORT} in ${NODE_ENV} environment`);
  await connectToDatabase();
});
