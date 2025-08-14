// server/src/controllers/recommend.controller.ts
import { Request, Response } from "express";
import EventModel from "../models/event.model";
import PurchaseModel from "../models/purchase.model";

export const getRecommendedEvents = async (req: Request, res: Response) => {
  const userId = req.userId || req.query.userId;

  // If no userId, return popular events as default
  if (!userId) {
    const popular = await EventModel.find()
      .sort({ views: -1 })
      .limit(10)
      .populate('category');
    return res.json(popular);
  }

  // 1. Find categories the user interacted with (views or purchases)
  // Get last 10 events the user viewed or purchased
  const viewedEvents = await EventModel.find({ viewedBy: userId }).sort({ updatedAt: -1 }).limit(10);
  const purchasedEvents = await PurchaseModel.find({ userId }).sort({ createdAt: -1 }).limit(10).populate({ path: 'eventId', populate: { path: 'category' } });
  const categoryCounts: { [catId: string]: number } = {};

  viewedEvents.forEach(ev => {
    let catId: string | undefined = undefined;
    if (ev.category && typeof ev.category === 'object' && '_id' in ev.category) {
      catId = String((ev.category as any)._id);
    } else if (ev.category) {
      catId = String(ev.category);
    }
    if (catId) categoryCounts[catId] = (categoryCounts[catId] || 0) + 1;
  });
  purchasedEvents.forEach(p => {
    // p.eventId may be an ObjectId or a populated event
    const event = p.eventId as any;
    let catId: string | undefined = undefined;
    if (event?.category && typeof event.category === 'object' && '_id' in event.category) {
      catId = String(event.category._id);
    } else if (event?.category) {
      catId = String(event.category);
    }
    if (catId) categoryCounts[catId] = (categoryCounts[catId] || 0) + 1;
  });

  // 2. Get top categories
  const topCategories = Object.entries(categoryCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([catId]) => catId)
    .slice(0, 2);

  let recommended: any[] = [];
  if (topCategories.length > 0) {
    // Recommend events from top categories, excluding already viewed/purchased
    recommended = await EventModel.find({
      category: { $in: topCategories },
      viewedBy: { $ne: userId }
    })
      .sort({ eventDate: 1 })
      .limit(10)
      .populate('category');
  }

  // 3. Fallback: popular events
  if (recommended.length < 5) {
    const popular = await EventModel.find()
      .sort({ views: -1 })
      .limit(10)
      .populate('category');
    // Merge, avoiding duplicates
    const seen = new Set(recommended.map(ev => ev._id.toString()));
    recommended = [
      ...recommended,
      ...popular.filter(ev => !seen.has(ev._id.toString()))
    ].slice(0, 10);
  }

  res.json(recommended);
};