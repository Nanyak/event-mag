import mongoose from "mongoose";

interface ITicketPurchase {
    ticketId: mongoose.Types.ObjectId;
    quantity: number;
    price: number;
}

export interface IPurchaseDocument extends mongoose.Document {
    userId: mongoose.Types.ObjectId;
    eventId: mongoose.Types.ObjectId;
    tickets: ITicketPurchase[];
    totalPrice: number;
    createdAt: Date;
    status: string;
    qrToken: string;
    checked: boolean;
}

const ticketPurchaseSchema = new mongoose.Schema<ITicketPurchase>({
    ticketId: {
        ref: "Ticket",
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    quantity: {
        type: Number,
        required: true,
        min: 1
    },
    price: {
        type: Number,
        required: true,
        min: 0
    }
});

const purchaseSchema = new mongoose.Schema<IPurchaseDocument>({
    userId: {
        ref: "User",
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true
    },
    eventId: {
        ref: "Event",
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true
    },
    tickets: [{
        type: ticketPurchaseSchema,
        required: true
    }],
    totalPrice: { 
        type: Number, 
        required: true,
        min: 0
    },
    createdAt: { 
        type: Date, 
        required: true, 
        default: Date.now() 
    },
    status: { 
        type: String, 
        required: true, 
        default: "pending",
        enum: ["pending", "confirmed", "cancelled", "failed","past"]
    },
    qrToken: { 
        type: String, 
        required: true, 
        unique: true
    },
    checked: {
        type: Boolean,
        default: false
    }
});

const PurchaseModel = mongoose.model<IPurchaseDocument>("Purchase", purchaseSchema);

export default PurchaseModel;