import { Router } from "express";
import { generateQRCode, verifyQRCode } from "../controllers/qrcode.controller";

const qrcodeRoutes = Router();

qrcodeRoutes.post("/", generateQRCode);
qrcodeRoutes.post("/verify", verifyQRCode);
export default qrcodeRoutes;
