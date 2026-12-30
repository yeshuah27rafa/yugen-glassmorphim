const express = require("express");
const { Category, Product, Work, Collection } = require("../models");
const { serializeProduct, serializeWork } = require("../services/serializers");
const { AppError } = require("../services/errors");

const router = express.Router();
const SORTS = { newest: { createdAt: -1 }, price_asc: { priceCents: 1, createdAt: -1 }, price_desc: { priceCents: -1, createdAt: -1 } };

function safeSearch(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").slice(0, 100);
}

function stockQuery(availability) {
  const available = { $subtract: [{ $ifNull: ["$inventory.onHand", 0] }, { $ifNull: ["$inventory.reserved", 0] }] };
  if (availability === "en_stock") return { availabilityMode: "stock", $expr: { $gt: [available, 0] } };
  if (availability === "agotado") return { $expr: { $lte: [available, 0] }, availabilityMode: { $ne: "preorder" } };
  if (availability === "pedido_exterior") return { availabilityMode: "preorder" };
  return {};
}

async function listProducts(query = {}, extraFilter = {}, limit = 0) {
  const filter = { status: "published", ...extraFilter };
  if (query.category) filter.category = String(query.category).toLowerCase().slice(0, 80);
  if (query.q) filter.name = { $regex: safeSearch(query.q), $options: "i" };
  if (query.availability && ["en_stock", "agotado", "pedido_exterior"].includes(String(query.availability))) Object.assign(filter, stockQuery(String(query.availability)));
  if (query.work) {
    const work = await Work.findOne({ slug: String(query.work).toLowerCase(), status: "published" }).select("_id");
    if (!work) return [];
    filter.work = work._id;
  }
  if (query.collection) {
    const collection = await Collection.findOne({ slug: String(query.collection).toLowerCase(), status: "published" }).select("works");
    if (!collection) return [];
    if (filter.work && !collection.works.includes(filter.work)) return [];
    filter.work ??= { $in: collection.works };
  }
  const requestedSort = String(query.sort || "newest");
  const sort = extraFilter.featured ? { featuredOrder: 1, createdAt: -1 } : extraFilter.recommended ? { recommendedOrder: 1, createdAt: -1 } : SORTS[requestedSort] || SORTS.newest;
  let result = await Product.find(filter).sort(sort).populate("work", "name slug").select("-collection");
  if (limit > 0) result = result.slice(0, limit);
  return result.map(serializeProduct);
}

router.get("/featured", async (req, res, next) => {
  try { return res.json(await listProducts({}, { featured: true }, 6)); } catch (error) { return next(error); }
});

router.get("/recommended", async (req, res, next) => {
  try { return res.json(await listProducts({}, { recommended: true }, 8)); } catch (error) { return next(error); }
});

router.get("/new", async (req, res, next) => {
  try { return res.json(await listProducts({}, {}, 12)); } catch (error) { return next(error); }
});

router.get("/", async (req, res, next) => {
  try { return res.json(await listProducts(req.query)); } catch (error) { return next(error); }
});

router.get("/:slug/related", async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, status: "published" });
    if (!product) throw new AppError(404, "Producto no encontrado.", "PRODUCT_NOT_FOUND");
    const sameWork = product.work ? (await Product.find({ status: "published", work: product.work, _id: { $ne: product._id } }).sort(SORTS.newest).limit(4).populate("work", "name slug").select("-collection")).map(serializeProduct) : [];
    if (sameWork.length >= 4) return res.json(sameWork.slice(0, 4));
    const exclude = [product._id, ...sameWork.map((item) => item._id)];
    const sameCategory = await Product.find({ status: "published", category: product.category, _id: { $nin: exclude } }).sort(SORTS.newest).limit(4 - sameWork.length).populate("work", "name slug").select("-collection");
    return res.json([...sameWork, ...sameCategory.map(serializeProduct)]);
  } catch (error) { return next(error); }
});

router.get("/:slug", async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, status: "published" }).populate("work", "name slug").select("-collection");
    if (!product) throw new AppError(404, "Producto no encontrado.", "PRODUCT_NOT_FOUND");
    return res.json(serializeProduct(product));
  } catch (error) { return next(error); }
});

function createWorkRouter() {
  const works = express.Router();
  works.get("/", async (req, res, next) => {
    try { return res.json((await Work.find({ status: "published" }).sort({ order: 1, name: 1 })).map(serializeWork)); } catch (error) { return next(error); }
  });
  works.get("/:slug", async (req, res, next) => {
    try {
      const work = await Work.findOne({ slug: String(req.params.slug).toLowerCase(), status: "published" });
      if (!work) throw new AppError(404, "Obra no encontrada.", "WORK_NOT_FOUND");
      return res.json(serializeWork(work));
    } catch (error) { return next(error); }
  });
  return works;
}

function createCategoryRouter() {
  const categories = express.Router();
  categories.get("/", async (req, res, next) => {
    try { return res.json(await Category.find({ active: true }).sort({ sortOrder: 1, name: 1 })); } catch (error) { return next(error); }
  });
  return categories;
}

function createCollectionRouter() {
  const collections = express.Router();
  collections.get("/", async (req, res, next) => {
    try { return res.json(await Collection.find({ status: "published" }).sort({ order: 1, name: 1 })); } catch (error) { return next(error); }
  });
  collections.get("/:slug", async (req, res, next) => {
    try {
      const collection = await Collection.findOne({ slug: String(req.params.slug).toLowerCase(), status: "published" });
      if (!collection) throw new AppError(404, "Colección no encontrada.", "COLLECTION_NOT_FOUND");
      const products = await Product.find({ work: { $in: collection.works }, status: "published" }).sort({ featuredOrder: 1, createdAt: -1 }).populate("work", "name slug");
      return res.json({ ...collection.toObject(), products: products.map(serializeProduct) });
    } catch (error) { return next(error); }
  });
  return collections;
}

module.exports = { createCategoryRouter, createCollectionRouter, createProductRouter: () => router, createWorkRouter };
