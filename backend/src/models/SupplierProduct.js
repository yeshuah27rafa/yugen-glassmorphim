const mongoose = require("mongoose");

const supplierProductSchema = new mongoose.Schema({
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  supplierSku: { type: String, default: "", trim: true, uppercase: true, maxlength: 80 },
  unitCostCents: { type: Number, min: 0, required: true, validate: Number.isInteger },
  currency: { type: String, enum: ["USD", "PAB"], default: "USD" },
  minimumQuantity: { type: Number, min: 1, default: 1, validate: Number.isInteger },
  leadTimeDays: { type: Number, min: 0, default: null },
  lastQuotedAt: { type: Date, default: Date.now },
  active: { type: Boolean, default: true },
  notes: { type: String, default: "", maxlength: 1000 }
}, { timestamps: true });

supplierProductSchema.index({ supplier: 1, product: 1 }, { unique: true });

module.exports = mongoose.model("SupplierProduct", supplierProductSchema);
