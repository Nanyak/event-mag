import mongoose from "mongoose";

export interface TicketDocument extends mongoose.Document{
    eventId: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    name: string;
    createdAt: Date;
    price: number;
    description: string;
    quantity: {
      total: Number,
      available: Number,
      sold: Number
    },
    status: string;
}

const ticketSchema = new mongoose.Schema<TicketDocument>({
    eventId: {
        ref:"Event",
        type:mongoose.Schema.Types.ObjectId,
        required:true,
        index:true
    },
    userId: {
        ref:"User",
        type:mongoose.Schema.Types.ObjectId,
        required:true,
        index:true
    },
    name: { type: String, required: true },
    createdAt: { type: Date, required: true, default: Date.now() },
    price: { type: Number, required: true },
    description: { type: String,default: "" },
    quantity: {
      total: { type: Number, required: true, default: 1 },
      available: { type: Number, required: true, default: 1 },
      sold: { type: Number, required: true, default: 0 }
    },
    status: { type: String, required: true, default: "active" },
})

const TicketModel = mongoose.model<TicketDocument>("Ticket", ticketSchema);

export default TicketModel;