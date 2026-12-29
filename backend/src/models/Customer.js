const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema({
  label: { type: String, default: "Principal", trim: true, maxlength: 80 },
  recipient: { type: String, required: true, trim: true, maxlength: 160 },
  phone: { type: String, default: "", trim: true, maxlength: 40 },
  line1: { type: String, required: true, trim: true, maxlength: 240 },
  line2: { type: String, default: "", trim: true, maxlength: 240 },
  city: { type: String, required: true, trim: true, maxlength: 120 },
  province: { type: String, default: "", trim: true, maxlength: 120 },
  postalCode: { type: String, default: "", trim: true, maxlength: 30 },
  country: { type: String, default: "PA", uppercase: true, minlength: 2, maxlength: 2 },
  isDefault: { type: Boolean, default: false }
});

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 254 },
  phone: { type: String, default: "", trim: true, maxlength: 40 },
  passwordHash: { type: String, required: true, select: false },
  status: { type: String, enum: ["active", "disabled"], default: "active", index: true },
  emailVerifiedAt: { type: Date, default: null },
  privacyNoticeVersion: { type: String, required: true, maxlength: 40 },
  privacyAcceptedAt: { type: Date, required: true },
  tokenVersion: { type: Number, default: 0 },
  wishlist: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }], default: [] },
  savedCart: { type: [{ product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" }, quantity: { type: Number, min: 1, max: 20 } }], default: [] },
  addresses: { type: [addressSchema], default: [] }
}, { timestamps: true });

module.exports = mongoose.model("Customer", customerSchema);
