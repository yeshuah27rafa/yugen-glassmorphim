const mongoose = require("mongoose");

const workSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 180 },
  slug: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 180 },
  summary: { type: String, default: "", maxlength: 1000 },
  synopsis: { type: String, default: "", maxlength: 2000 },
  year: { type: String, default: "", maxlength: 12 },
  showOnHome: { type: Boolean, default: true },
  description: { type: String, default: "", maxlength: 8000 },
  coverImage: { url: { type: String, default: "" }, alt: { type: String, default: "" } },
  status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
  order: { type: Number, min: 0, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model("Work", workSchema);
