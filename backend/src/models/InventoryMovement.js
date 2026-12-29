const mongoose = require("mongoose");

const inventoryMovementSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
  kind: { type: String, enum: ["opening_balance", "purchase_received", "order_reserved", "reservation_released", "sale_completed", "return_received", "damage", "correction"], required: true },
  onHandDelta: { type: Number, required: true, validate: Number.isInteger },
  reservedDelta: { type: Number, required: true, default: 0, validate: Number.isInteger },
  onHandAfter: { type: Number, required: true, min: 0, validate: Number.isInteger },
  reservedAfter: { type: Number, required: true, min: 0, validate: Number.isInteger },
  referenceType: { type: String, enum: ["purchase_order", "order", "manual", "return"], required: true },
  referenceId: { type: mongoose.Schema.Types.ObjectId, default: null },
  note: { type: String, default: "", maxlength: 1000 },
  actorId: { type: mongoose.Schema.Types.ObjectId, default: null },
  actorRole: { type: String, enum: ["admin", "customer", "system"], required: true }
}, { timestamps: true });

inventoryMovementSchema.index({ createdAt: -1 });

module.exports = mongoose.model("InventoryMovement", inventoryMovementSchema);
