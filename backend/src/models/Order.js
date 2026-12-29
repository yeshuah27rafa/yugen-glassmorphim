const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  skuSnapshot: { type: String, default: "" },
  nameSnapshot: { type: String, required: true },
  imageSnapshot: { url: { type: String, default: "" }, alt: { type: String, default: "" } },
  unitPriceCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
  quantity: { type: Number, required: true, min: 1, max: 20, validate: Number.isInteger },
  lineTotalCents: { type: Number, required: true, min: 0, validate: Number.isInteger }
}, { _id: false });

const orderEventSchema = new mongoose.Schema({
  type: { type: String, required: true, maxlength: 80 },
  from: { type: String, default: null, maxlength: 80 },
  to: { type: String, default: null, maxlength: 80 },
  note: { type: String, default: "", maxlength: 1000 },
  actorId: { type: mongoose.Schema.Types.ObjectId, default: null },
  actorRole: { type: String, enum: ["customer", "admin", "system"], required: true },
  at: { type: Date, default: Date.now }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
  customerSnapshot: { name: { type: String, required: true }, email: { type: String, required: true }, phone: { type: String, default: "" } },
  items: { type: [orderItemSchema], validate: (items) => Array.isArray(items) && items.length > 0 },
  currency: { type: String, enum: ["USD", "PAB"], default: "USD" },
  subtotalCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
  shippingCents: { type: Number, min: 0, default: 0, validate: Number.isInteger },
  taxCents: { type: Number, min: 0, default: 0, validate: Number.isInteger },
  totalCents: { type: Number, required: true, min: 0, validate: Number.isInteger },
  delivery: { method: { type: String, enum: ["pickup", "local_delivery", "national_shipping"], required: true }, addressSnapshot: { type: mongoose.Schema.Types.Mixed, default: null }, instructions: { type: String, default: "", maxlength: 1000 } },
  status: { type: String, enum: ["awaiting_payment", "payment_review", "confirmed", "preparing", "ready_for_pickup", "in_transit", "delivered", "payment_rejected", "canceled", "refunded"], default: "awaiting_payment", index: true },
  payment: { provider: { type: String, enum: ["yappy_manual"], default: "yappy_manual" }, status: { type: String, enum: ["pending", "proof_submitted", "verified", "rejected", "refunded"], default: "pending", index: true }, customerReference: { type: String, default: "", maxlength: 120 }, proofStorageKey: { type: String, default: "", maxlength: 500, select: false }, submittedAt: { type: Date, default: null }, reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "AdminUser", default: null }, reviewedAt: { type: Date, default: null }, rejectionReason: { type: String, default: "", maxlength: 1000 } },
  events: { type: [orderEventSchema], default: [] },
  adminNotes: [{ text: { type: String, required: true, maxlength: 2000 }, by: { type: mongoose.Schema.Types.ObjectId, ref: "AdminUser", required: true }, at: { type: Date, default: Date.now } }]
}, { timestamps: true });

orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ "payment.status": 1, createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);

