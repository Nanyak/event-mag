import { VNPay, HashAlgorithm, ProductCode, VnpLocale, dateFormat } from "vnpay";
import { VNPAY_CONFIG } from "../constants/env";
import catchErrors from "../utils/catchErrors";
import PurchaseModel from "../models/purchase.model";
import { BAD_REQUEST, OK } from "../constants/http";
import { ParsedQs } from "qs";

const tenMinutesFromNow = new Date();
tenMinutesFromNow.setMinutes(tenMinutesFromNow.getMinutes() + 10);

export const createVnpayQr = catchErrors(async (req, res) => {
    const { purchaseId, amount, orderInfo } = req.body;
    
    const vnpay = new VNPay({
        tmnCode: VNPAY_CONFIG.tmnCode,
        secureSecret: VNPAY_CONFIG.secureSecret,
        vnpayHost: VNPAY_CONFIG.vnpayHost,
        testMode: true, // Enable test mode for sandbox environment
        hashAlgorithm: HashAlgorithm.SHA512, // Default hash algorithm
    });

    const vnpayResponse = await vnpay.buildPaymentUrl({
        vnp_Amount: amount , 
        vnp_IpAddr: req.ip || "127.0.0.1",
        vnp_TxnRef: purchaseId,
        vnp_OrderInfo: orderInfo,
        vnp_OrderType: ProductCode.Other,
        vnp_ReturnUrl: "http://localhost:3001/vnpay/check-payment-vnpay",
        vnp_Locale: VnpLocale.VN,
        vnp_CreateDate: dateFormat(new Date()),
        vnp_ExpireDate: dateFormat(tenMinutesFromNow),
    });

    return res.status(OK).json({
        status: "success",
        data: {
            paymentUrl: vnpayResponse
        }
    });
});

export const checkPaymentVnpay = catchErrors(async (req, res) => {
    const vnpay = new VNPay({
        tmnCode: VNPAY_CONFIG.tmnCode,
        secureSecret: VNPAY_CONFIG.secureSecret,
        vnpayHost: VNPAY_CONFIG.vnpayHost,
        testMode: true,
        hashAlgorithm: HashAlgorithm.SHA512,
    });

    // Convert query parameters to the expected format
    const queryParams = {
        vnp_Amount: req.query.vnp_Amount as string,
        vnp_OrderInfo: req.query.vnp_OrderInfo as string,
        vnp_TxnRef: req.query.vnp_TxnRef as string,
        vnp_ResponseCode: req.query.vnp_ResponseCode as string,
        vnp_TransactionNo: req.query.vnp_TransactionNo as string,
        vnp_Message: req.query.vnp_Message as string,
        vnp_SecureHash: req.query.vnp_SecureHash as string,
        vnp_TmnCode: req.query.vnp_TmnCode as string,
        vnp_BankCode: req.query.vnp_BankCode as string,
        vnp_PayDate: req.query.vnp_PayDate as string,
        vnp_CardType: req.query.vnp_CardType as string
    };

    const isValidSignature = vnpay.verifyReturnUrl(queryParams);
    
    if (!isValidSignature) {
        return res.status(BAD_REQUEST).json({
            status: "error",
            message: "Invalid signature"
        });
    }

    const purchaseId = queryParams.vnp_TxnRef;
    const responseCode = queryParams.vnp_ResponseCode;
    const transactionNo = queryParams.vnp_TransactionNo;

    // Check if payment was successful (response code 00 means success)
    if (responseCode === "00") {
        // Update purchase status to confirmed
        const purchase = await PurchaseModel.findByIdAndUpdate(
            purchaseId,
            { 
                status: "confirmed",
                paymentDetails: {
                    transactionNo,
                    paymentMethod: "VNPay",
                    paidAt: new Date()
                }
            },
            { new: true }
        );

        if (!purchase) {
            return res.status(BAD_REQUEST).json({
                status: "error",
                message: "Purchase not found"
            });
        }

        // Call queue completion endpoint to process next user
        try {
            await fetch('http://localhost:3001/sqs/queue/complete-purchase', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    userId: purchase.userId, 
                    eventId: purchase.eventId 
                })
            });
        } catch (error) {
            console.error('Error calling queue completion endpoint:', error);
        }

        // Redirect to success page
        return res.redirect(`http://localhost:3000/my-tickets`);
    } else {
        // Update purchase status to failed
        await PurchaseModel.findByIdAndUpdate(
            purchaseId,
            { 
                status: "failed",
                paymentDetails: {
                    transactionNo,
                    paymentMethod: "VNPay",
                    failedAt: new Date(),
                    failureReason: queryParams.vnp_Message || "Payment failed"
                }
            }
        );

        // Redirect to failure page
        return res.redirect(`http://localhost:3000/my-tickets`);
    }
});