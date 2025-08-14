import QRcode from "qrcode";
import { BAD_REQUEST, CREATED, NOT_FOUND, OK } from "../constants/http";
import catchErrors from "../utils/catchErrors";
import PurchaseModel from "../models/purchase.model";

export const generateQRCode = catchErrors(async (req, res) => {
  const { qrToken } = req.body;
  if (!qrToken || typeof qrToken !== 'string') {
    throw new Error('qrToken is required and must be a string');
  }
  const qrCode = await QRcode.toDataURL(qrToken);
  return res.status(CREATED).json({ qrCode });
});
export const verifyQRCode = catchErrors(async (req, res) => {
    const purchase = await PurchaseModel.findOne({qrToken: req.body.qrToken});
    if(!purchase) return res.status(NOT_FOUND).json({message: "Purchase not found"});
    if(purchase.status === "cancelled") return res.status(BAD_REQUEST).json({message: "Purchase is cancelled"});
    if(purchase.status === "used") return res.status(BAD_REQUEST).json({message: "Purchase is already used"});
    if(purchase.status === "confirmed") return res.status(OK).json({message: "Purchase is valid"});
    return res.status(BAD_REQUEST).json({message: "Purchase is not valid"});
});