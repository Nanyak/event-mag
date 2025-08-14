import cron from "node-cron";
import PurchaseModel from "../models/purchase.model";
import TicketModel from "../models/ticket.model";

const expirePendingPurchases = async () => {
  const timeoutMinutes = 10;
  const cutoff = new Date(Date.now() - timeoutMinutes * 60 * 1000);

  // Find all pending purchases older than cutoff
  const expired = await PurchaseModel.find({
    status: "pending",
    createdAt: { $lt: cutoff }
  });

  for (const purchase of expired) {
    // Restore ticket quantities
    for (const ticket of purchase.tickets) {
      const ticketDoc = await TicketModel.findById(ticket.ticketId);
      if (ticketDoc) {
        ticketDoc.quantity.available = Number(ticketDoc.quantity.available) + ticket.quantity;
        ticketDoc.quantity.sold = Number(ticketDoc.quantity.sold) - ticket.quantity;
        await ticketDoc.save();
      }
    }
    purchase.status = "cancelled";
    await purchase.save();
    console.log(`Expired and cancelled purchase ${purchase._id}`);
  }
};

const updatePurchasesToPast = async () => {
  const now = new Date();
  const twelveHoursMs = 12 * 60 * 60 * 1000;
  const cutoff = new Date(now.getTime() - twelveHoursMs);

  // Find purchases that should be marked as past
  const purchases = await PurchaseModel.find({
    status: { $nin: ["past", "cancelled"] },
  }).populate("eventId");
  
  for (const purchase of purchases) {
    const eventDate = new Date((purchase.eventId as any).eventDate);
    if (purchase.checked === true || eventDate < cutoff) {
      purchase.status = "past";
      await purchase.save();
    }
  }
};

// Run every minute for expiring pending purchases
cron.schedule("* * * * *", expirePendingPurchases);
// Run every hour for marking past purchases
cron.schedule("0 * * * *", updatePurchasesToPast);

export default { expirePendingPurchases, updatePurchasesToPast };