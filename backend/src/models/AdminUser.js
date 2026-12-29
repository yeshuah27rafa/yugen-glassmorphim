const mongoose = require("mongoose");

const adminUserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["owner", "admin", "operator"], default: "operator", index: true },
  permissions: [{ type: String, trim: true, maxlength: 100 }],
  status: { type: String, enum: ["active", "disabled"], default: "active", index: true },
  lastLoginAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model("AdminUser", adminUserSchema);
