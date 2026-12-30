const mongoose = require("mongoose");

const collectionSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  slug: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 180 },
  works: [{ type: mongoose.Schema.Types.ObjectId, ref: "Work" }],
  summary: { type: String, default: "", maxlength: 1000 },
  description: { type: String, default: "", maxlength: 8000 },
  coverImage: { url: { type: String, default: "" }, alt: { type: String, default: "" } },
  status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
  order: { type: Number, min: 0, default: 0 },
  showOnHome: { type: Boolean, default: true },
  startsAt: { type: Date, default: null },
  endsAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model("Collection", collectionSchema);
