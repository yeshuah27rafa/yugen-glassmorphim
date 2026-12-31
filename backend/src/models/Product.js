const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema({
  url: { type: String, required: true, trim: true },
  alt: { type: String, default: "", trim: true, maxlength: 240 },
  isMain: { type: Boolean, default: false },
  order: { type: Number, min: 0, default: 0 }
}, { _id: false });

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 180 },
  slug: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 180 },
  sku: { type: String, trim: true, uppercase: true, sparse: true, unique: true, maxlength: 80 },
  description: { type: String, default: "", maxlength: 8000 },
  curatorNote: { type: String, trim:true, maxlength:1200 },
  contexto: { type: String, default: "", maxlength: 8000 },
  format: { type: String, default: "", maxlength: 120 },
  category: { type: String, required: true, trim: true, lowercase: true, maxlength: 80 },
  collection: { type: mongoose.Schema.Types.ObjectId, ref: "Collection", default: null },
  work: { type: mongoose.Schema.Types.ObjectId, ref: "Work", default: null },
  priceCents: { type: Number, min: 0, default: null, validate: (value) => value === null || Number.isInteger(value) },
  currency: { type: String, enum: ["USD", "PAB"], default: "USD" },
  status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
  availabilityMode: { type: String, enum: ["stock", "preorder", "on_request"], default: "stock" },
  images: { type: [imageSchema], default: [] },
  inventory: {
    onHand: { type: Number, min: 0, default: 0, validate: Number.isInteger },
    reserved: { type: Number, min: 0, default: 0, validate: Number.isInteger },
    reorderPoint: { type: Number, min: 0, default: 0, validate: Number.isInteger }
  },
  featured: { type: Boolean, default: false },
  featuredOrder: { type: Number, min: 0, default: 0 },
  recommended: { type: Boolean, default: false },
  recommendedOrder: { type: Number, min: 0, default: 0 },
  specifications: [{ label: { type: String, trim: true, maxlength: 100 }, value: { type: String, trim: true, maxlength: 500 } }]
}, { timestamps: true, suppressReservedKeysWarning: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

productSchema.virtual("availableUnits").get(function availableUnits() {
  return Math.max(0, (this.inventory?.onHand || 0) - (this.inventory?.reserved || 0));
});
productSchema.index({ status: 1, category: 1, createdAt: -1 });
productSchema.index({ collection: 1, status: 1, featuredOrder: 1 });
productSchema.index({ work: 1, status: 1 });
productSchema.index({ name: "text", description: "text", category: "text" });

module.exports = mongoose.model("Product", productSchema);


