import mongoose from "mongoose";

const orderHistorySchema = new mongoose.Schema({
  // Sparse unique indexes preserve pre-v2 orders with no provider or request IDs.
  requestId: { type: String, unique: true, sparse: true },
  providerOrderId: { type: String, unique: true, sparse: true },
  providerPaymentId: { type: String, unique: true, sparse: true },
  provisioningUntil: Date,
  mode: { type: String, default: "Delivery" },
  customerName: { type: String, required: true },
  phoneNumber: { type: String, required: true },
  address: { type: String, required: true },
  items: [
    {
      id: String,
      title: { type: String, required: true },
      price: { type: Number, required: true },
      quantity: { type: Number, required: true },
    },
  ],
  totalPrice: { type: Number, required: true },
  paymentMethod: { type: String, required: true },
  status: { type: String, default: "New" },
  createdAt: { type: Date, default: Date.now },
  paymentDone: { type: Boolean, default: false },
});

orderHistorySchema.index({ createdAt: -1 });

export const OrderHistory = mongoose.model("OrderHistory", orderHistorySchema);
