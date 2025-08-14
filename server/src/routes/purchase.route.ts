import {Router} from "express";
import {cancelPurchaseHandler, createPurchaseHandler, getPurchaseHandler, checkinPurchaseHandler, getPurchasesByEventHandler} from "../controllers/purchase.controller";
import authenticate from "../middleware/authenticate";

const purchaseRoutes = Router();

// prefix: /purchases
purchaseRoutes.post("/", authenticate, createPurchaseHandler);
purchaseRoutes.get("/user/:userId", authenticate, getPurchaseHandler);
purchaseRoutes.put("/:id", authenticate, cancelPurchaseHandler);
purchaseRoutes.put("/qr/checkin", authenticate, checkinPurchaseHandler);
purchaseRoutes.get("/event/:eventId", authenticate, getPurchasesByEventHandler);
export default purchaseRoutes;