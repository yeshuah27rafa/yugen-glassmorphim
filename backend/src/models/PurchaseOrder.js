const mongoose = require("mongoose");

const purchaseLineSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  skuSnapshot: { type: String, default: "" },
  nameSnapshot: { type: String, required: true },
  quantityOrdered: { type: Number, required: true, min: 1, validate: Number.isInteger },
  quantityReceived: { type: Number, min: 0, default: 0, validate: Number.isInteger },
  unitCostCents: { type: Number, required: true, min: 0, validate: Number.isInteger }
}, { _id: false });

const purchaseOrderSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, index: true },
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", required: true },
  status: { type: String, enum: ["draft", "ordered", "partially_received", "received", "canceled"], default: "draft", index: true },
  currency: { type: String, enum: ["USD", "PAB"], default: "USD" },
  items: { type: [purchaseLineSchema], validate: (items) => Array.isArray(items) && items.length > 0 },
  shippingCostCents: { type: Number, min: 0, default: 0, validate: Number.isInteger },
  taxCents: { type: Number, min: 0, default: 0, validate: Number.isInteger },
  orderedAt: { type: Date, default: null },
  receivedAt: { type: Date, default: null },
  notes: { type: String, default: "", maxlength: 5000 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "AdminUser", required: true }
}, { timestamps: true });

purchaseOrderSchema.index({ supplier: 1, createdAt: -1 });

module.exports = mongoose.model("PurchaseOrder", purchaseOrderSchema);
