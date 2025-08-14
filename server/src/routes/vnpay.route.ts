import { Router } from "express";
import { createVnpayQr, checkPaymentVnpay } from "../controllers/vnpay.controller";

const vnpayRoutes = Router();

vnpayRoutes.post("/create-vnpay-qr", createVnpayQr);
vnpayRoutes.get("/check-payment-vnpay", checkPaymentVnpay);
export default vnpayRoutes;
