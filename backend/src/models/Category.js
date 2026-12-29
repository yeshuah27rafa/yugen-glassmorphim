const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  slug: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 80 },
  description: { type: String, default: "", maxlength: 180 },
  kanji: { type: String, default: "", maxlength: 12 },
  seed: { type: String, default: "Yugen", maxlength: 80 },
  imageUrl: { type: String, default: "", maxlength: 2000 },
  sortOrder: { type: Number, min: 0, default: 0, validate: Number.isInteger },
  active: { type: Boolean, default: true },
  showOnHome: { type: Boolean, default: true }
}, { timestamps: true });

categorySchema.index({ active: 1, sortOrder: 1 });
module.exports = mongoose.model("Category", categorySchema);
