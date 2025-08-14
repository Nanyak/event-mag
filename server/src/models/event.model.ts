import mongoose from "mongoose";

interface Author {
  _id: mongoose.Types.ObjectId;
  name: string;
  username: string;
  image?: string;
}

export interface IEvent extends mongoose.Document {
  userId: mongoose.Types.ObjectId;
  author: Author;
  createdAt: Date;
  eventDate: Date;
  location: string;
  description: string;
  image: string;
  category: mongoose.Types.ObjectId;
  title: string;
  views: number;
  status: "draft" | "pending" | "upcoming" | "past";
  viewedBy: mongoose.Types.ObjectId[];
}

const EventSchema = new mongoose.Schema<IEvent>(
  {
    userId: {
      ref: "User",
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },
    author: {
      _id: { type: mongoose.Schema.Types.ObjectId, required: true },
      name: { type: String, required: true },
      username: { type: String, required: true },
      image: String
    },
    createdAt: { type: Date, required: true, default: Date.now() },
    eventDate: { type: Date, required: true },
    location: { type: String, required: true },
    description: { type: String, required: true },
    image: { type: String, required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    title: { type: String, required: true, default: "" },
    views: { type: Number, required: true, default: 0 },
    viewedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    status: { type: String, required: true, default: "pending" },
  },
  {
    timestamps: true,
  }
);

// Add indexes for better query performance
EventSchema.index({ createdAt: -1 });
EventSchema.index({ eventDate: 1 });
EventSchema.index({ category: 1 });
EventSchema.index({ "author.username": 1 });

const EventModel = mongoose.model<IEvent>("Event", EventSchema);
export default EventModel;