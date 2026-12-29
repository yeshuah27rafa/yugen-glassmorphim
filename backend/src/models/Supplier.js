const mongoose = require("mongoose");

const supplierSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 180 },
  legalName: { type: String, default: "", trim: true, maxlength: 220 },
  country: { type: String, default: "PA", uppercase: true, minlength: 2, maxlength: 2 },
  contactName: { type: String, default: "", trim: true, maxlength: 180 },
  email: { type: String, default: "", trim: true, lowercase: true, maxlength: 254 },
  phone: { type: String, default: "", trim: true, maxlength: 40 },
  website: { type: String, default: "", trim: true, maxlength: 500 },
  sourcingType: { type: String, enum: ["local_wholesale", "international_wholesale", "manufacturer", "consignment", "affiliate", "other"], default: "local_wholesale" },
  status: { type: String, enum: ["active", "inactive", "under_review"], default: "under_review", index: true },
  notes: { type: String, default: "", maxlength: 5000 },
  terms: { payment: { type: String, default: "", maxlength: 1000 }, leadTimeDays: { type: Number, min: 0, default: null }, minimumOrderCents: { type: Number, min: 0, default: null } }
}, { timestamps: true });

supplierSchema.index({ name: 1 });
supplierSchema.index({ status: 1, sourcingType: 1 });

module.exports = mongoose.model("Supplier", supplierSchema);
