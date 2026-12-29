const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema({
  tokenId: { type: String, required: true, unique: true, index: true },
  subjectType: { type: String, enum: ["admin", "customer"], required: true, index: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, required: true },
  csrfHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date, default: null },
  userAgent: { type: String, default: "", maxlength: 500 }
}, { timestamps: true });

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
sessionSchema.index({ subjectType: 1, subjectId: 1, revokedAt: 1 });

module.exports = mongoose.model("Session", sessionSchema);
