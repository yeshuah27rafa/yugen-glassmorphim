const crypto = require("node:crypto");
const express = require("express");
const { z } = require("zod");
const { AuditLog, Category, Collection, Customer, InventoryMovement, Order, Product, PurchaseOrder, SiteContent, Supplier, SupplierProduct, Work } = require("../models");
const { applyMovement } = require("../services/inventoryService");
const { decidePayment, transitionOrder } = require("../services/orderService");
const { receivePurchase } = require("../services/purchaseService");
const { proofPath } = require("../services/paymentProofStorage");
const fs = require("node:fs/promises");
const { serializeProduct, serializeWork } = require("../services/serializers");
const { AppError } = require("../services/errors");
const { requireCsrf, requireSession } = require("../services/sessionService");

const idSchema = z.string().regex(/^[a-f\d]{24}$/i);
const productSchema = z.object({ name: z.string().trim().min(1).max(180), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180), sku: z.string().trim().max(80).optional(), description: z.string().max(8000).optional(), contexto: z.string().max(8000).optional(), curatorNote: z.string().trim().max(1200).optional(), category: z.string().trim().min(1).max(80), format: z.string().max(120).optional(), work: z.union([idSchema, z.literal("")]).nullable().optional(), priceCents: z.number().int().nonnegative().nullable().optional(), price: z.union([z.number(), z.string().regex(/^\d*(?:\.\d{0,2})?$/)]).nullable().optional(), stock: z.number().int().nonnegative().max(100000).optional(), currency: z.enum(["USD", "PAB"]).optional(), status: z.enum(["draft", "published", "archived"]).optional(), availabilityMode: z.enum(["stock", "preorder", "on_request"]).optional(), availability: z.enum(["en_stock", "agotado", "pedido_exterior"]).optional(), images: z.array(z.object({ url: z.string().max(2000), alt: z.string().max(240).optional(), isMain: z.boolean().optional(), order: z.number().int().nonnegative().optional() })).max(30).optional(), featured: z.boolean().optional(), featuredOrder: z.number().int().nonnegative().optional(), recommended: z.boolean().optional(), recommendedOrder: z.number().int().nonnegative().optional(), specifications: z.array(z.object({ label: z.string().max(100), value: z.string().max(500) })).max(40).optional(), specs: z.array(z.object({ label: z.string().max(100), value: z.string().max(500) })).max(40).optional() });
function normalizeProduct(data) {
  const normalized = { ...data };
  if (normalized.priceCents === undefined && normalized.price !== undefined) normalized.priceCents = normalized.price === null || normalized.price === "" ? null : Math.round(Number(normalized.price) * 100);
  if (normalized.availabilityMode === undefined && normalized.availability) normalized.availabilityMode = normalized.availability === "pedido_exterior" ? "preorder" : "stock";
  if (normalized.work === "") normalized.work = null;
  if (normalized.specifications === undefined && normalized.specs !== undefined) normalized.specifications = normalized.specs;
  delete normalized.price;
  delete normalized.availability;
  delete normalized.specs;
  const stock = normalized.stock;
  delete normalized.stock;
  return { normalized, stock };
}
const supplierSchema = z.object({ name: z.string().trim().min(1).max(180), legalName: z.string().max(220).optional(), country: z.string().length(2).optional(), contactName: z.string().max(180).optional(), email: z.email().or(z.literal("")).optional(), phone: z.string().max(40).optional(), website: z.string().max(500).optional(), sourcingType: z.enum(["local_wholesale", "international_wholesale", "manufacturer", "consignment", "affiliate", "other"]).optional(), status: z.enum(["active", "inactive", "under_review"]).optional(), notes: z.string().max(5000).optional(), terms: z.object({ payment: z.string().max(1000).optional(), leadTimeDays: z.number().int().nonnegative().nullable().optional(), minimumOrderCents: z.number().int().nonnegative().nullable().optional() }).optional() });
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res)).catch(next);
const parse = (schema, input) => { const result = schema.safeParse(input); if (!result.success) throw new AppError(400, "Revisa los datos enviados.", "VALIDATION_FAILED"); return result.data; };
const adminId = (req) => req.auth.subject._id;

function createAdminOperationsRouter(config) {
  const router = express.Router();
  router.use(requireSession("admin", config));
  router.use((req, res, next) => ["GET", "HEAD", "OPTIONS"].includes(req.method) ? next() : requireCsrf()(req, res, next));

  const categorySchema = z.object({ name: z.string().trim().min(1).max(60), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80), description: z.string().max(180).optional(), kanji: z.string().max(12).optional(), seed: z.string().max(80).optional(), imageUrl: z.string().max(2000).optional(), sortOrder: z.number().int().nonnegative().max(9999).optional(), active: z.boolean().optional(), showOnHome: z.boolean().optional() });
  router.get("/catalog/categories", asyncRoute(async (req, res) => res.json(await Category.find().sort({ sortOrder: 1, name: 1 }))));
  router.post("/catalog/categories", asyncRoute(async (req, res) => {
    const category = await Category.create(parse(categorySchema, req.body));
    await AuditLog.create({ actor: adminId(req), action: "category_created", entityType: "category", entityId: category._id });
    return res.status(201).json(category);
  }));
  router.put("/catalog/categories/:id", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "La categoría indicada no es válida.", "INVALID_ID");
    const data = parse(categorySchema.partial(), req.body);
    const category = await Category.db.transaction(async session => {
      const old = await Category.findById(req.params.id).session(session);
      if (!old) return null;
      if (data.slug && data.slug !== old.slug) {
        await Product.updateMany({ category: old.slug }, { $set: { category: data.slug } }, { session });
      }
      return Category.findByIdAndUpdate(old._id, { $set: data }, { session, new: true, runValidators: true });
    });
    if (!category) throw new AppError(404, "Categoría no encontrada.", "CATEGORY_NOT_FOUND");
    return res.json(category);
  }));
  router.delete("/catalog/categories/:id", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "La categoría indicada no es válida.", "INVALID_ID");
    const category = await Category.findById(req.params.id);
    if (!category) throw new AppError(404, "Categoría no encontrada.", "CATEGORY_NOT_FOUND");
    if (await Product.exists({ category: category.slug })) throw new AppError(409, "Mueve primero las piezas asignadas a esta categoría.", "CATEGORY_IN_USE");
    await category.deleteOne();
    return res.status(204).end();
  }));

  const workSchema = z.object({ title: z.string().trim().min(1).max(180), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180), year: z.union([z.string().max(12), z.number().int().min(1900).max(2200)]).optional(), synopsis: z.string().max(2000).optional(), cover: z.string().max(2000).optional(), sortOrder: z.number().int().nonnegative().max(9999).optional(), catalogOrder: z.number().int().nonnegative().max(9999).or(z.literal("").transform(() => undefined)).optional(), showOnHome: z.boolean().optional() });
  const normalizeWork = ({ title, sortOrder, catalogOrder, cover, ...data }) => ({ ...data, name: title, order: sortOrder ?? catalogOrder ?? 0, coverImage: { url: cover || "", alt: title }, status: "published" });
  router.get("/obras", asyncRoute(async (req, res) => res.json((await Work.find().sort({ order: 1, name: 1 })).map((work) => serializeWork(work)))));
  router.post("/obras", asyncRoute(async (req, res) => {
    const work = await Work.create(normalizeWork(parse(workSchema, req.body)));
    await AuditLog.create({ actor: adminId(req), action: "work_created", entityType: "work", entityId: work._id });
    return res.status(201).json(serializeWork(work));
  }));
  router.put("/obras/:id", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "La obra indicada no es válida.", "INVALID_ID");
    const parsed = parse(workSchema.partial(), req.body);
    const fields = {};
    if (parsed.title !== undefined) fields.name = parsed.title;
    if (parsed.slug !== undefined) fields.slug = parsed.slug;
    if (parsed.year !== undefined) fields.year = String(parsed.year);
    if (parsed.synopsis !== undefined) { fields.synopsis = parsed.synopsis; fields.summary = parsed.synopsis.slice(0, 1000); }
    if (parsed.cover !== undefined) fields.coverImage = { url: parsed.cover, alt: parsed.title || "" };
    if (parsed.sortOrder !== undefined || parsed.catalogOrder !== undefined) fields.order = parsed.sortOrder ?? parsed.catalogOrder;
    if (parsed.showOnHome !== undefined) fields.showOnHome = parsed.showOnHome;
    const work = await Work.findByIdAndUpdate(req.params.id, { $set: fields }, { new: true, runValidators: true });
    if (!work) throw new AppError(404, "Obra no encontrada.", "WORK_NOT_FOUND");
    return res.json(serializeWork(work));
  }));
  router.delete("/obras/:id", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "La obra indicada no es válida.", "INVALID_ID");
    if (await Product.exists({ work: req.params.id })) throw new AppError(409, "Desvincula primero las piezas de esta obra.", "WORK_IN_USE");
    if (await Collection.exists({ works: req.params.id })) throw new AppError(409, "Retira primero la obra de sus colecciones.", "WORK_IN_COLLECTION");
    const work = await Work.findByIdAndDelete(req.params.id);
    if (!work) throw new AppError(404, "Obra no encontrada.", "WORK_NOT_FOUND");
    return res.status(204).end();
  }));

  async function validateWorks(data) {
    if (!data.works) return;
    data.works = [...new Set(data.works.map(id => id.toLowerCase()))];
    if (await Work.countDocuments({ _id: { $in: data.works } }) !== data.works.length)
      throw new AppError(400, "Alguna obra ya no existe. Actualiza la selección.", "UNKNOWN_WORK");
  }
  const collectionSchema = z.object({ works: z.array(idSchema).max(500).optional(), name: z.string().trim().min(1).max(160), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180), summary: z.string().max(1000).optional(), description: z.string().max(8000).optional(), coverUrl: z.string().max(2000).optional(), coverAlt: z.string().max(240).optional(), status: z.enum(["draft", "published", "archived"]).optional(), order: z.number().int().nonnegative().max(9999).optional(), showOnHome: z.boolean().optional(), startsAt: z.union([z.string().datetime(), z.null()]).optional(), endsAt: z.union([z.string().datetime(), z.null()]).optional() });
  const serializeCollection = (collection) => { const value = collection.toObject(); return { ...value, title: value.name, cover: value.coverImage?.url || "" }; };
  router.get("/collections", asyncRoute(async (req, res) => res.json((await Collection.find().sort({ order: 1, name: 1 })).map(serializeCollection))));
  router.post("/collections", asyncRoute(async (req, res) => {
    const data = parse(collectionSchema, req.body);
    await validateWorks(data);
    const collection = await Collection.create({ ...data, coverImage: { url: data.coverUrl || "", alt: data.coverAlt || data.name } });
    await AuditLog.create({ actor: adminId(req), action: "collection_created", entityType: "collection", entityId: collection._id });
    return res.status(201).json(serializeCollection(collection));
  }));
  router.put("/collections/:id", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "La colección indicada no es válida.", "INVALID_ID");
    const data = parse(collectionSchema.partial(), req.body);
    await validateWorks(data);
    const fields = { ...data };
    delete fields.coverUrl;
    delete fields.coverAlt;
    if (data.coverUrl !== undefined || data.coverAlt !== undefined) fields.coverImage = { url: data.coverUrl || "", alt: data.coverAlt || data.name || "" };
    const collection = await Collection.findByIdAndUpdate(req.params.id, { $set: fields }, { new: true, runValidators: true });
    if (!collection) throw new AppError(404, "Colección no encontrada.", "COLLECTION_NOT_FOUND");
    await AuditLog.create({ actor: adminId(req), action: "collection_updated", entityType: "collection", entityId: collection._id });
    return res.json(serializeCollection(collection));
  }));
  router.delete("/collections/:id", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "La colección indicada no es válida.", "INVALID_ID");
    const collection = await Collection.findByIdAndDelete(req.params.id);
    if (!collection) throw new AppError(404, "Colección no encontrada.", "COLLECTION_NOT_FOUND");
    return res.status(204).end();
  }));

  async function validateProduct(data) {
    if (data.work && !await Work.exists({ _id: data.work })) throw new AppError(400, "Selecciona una obra existente.", "UNKNOWN_WORK");
    if (data.category && !await Category.exists({ slug: data.category })) throw new AppError(400, "Selecciona una categoría existente.", "UNKNOWN_CATEGORY");
  }
  router.get("/products", asyncRoute(async (req, res) => {
    const filter = {};
    if (req.query.status) filter.status = String(req.query.status);
    if (req.query.q) filter.$or = [{ name: { $regex: String(req.query.q).slice(0, 80), $options: "i" } }, { sku: { $regex: String(req.query.q).slice(0, 80), $options: "i" } }];
    const products = await Product.find(filter).sort({ updatedAt: -1 }).limit(300).populate("work", "name slug").populate("collection", "name slug");
    return res.json(products.map(serializeProduct));
  }));
  router.post("/products", asyncRoute(async (req, res) => {
    const { normalized: data, stock = 0 } = normalizeProduct(parse(productSchema, req.body));
    await validateProduct(data);
    const product = await Product.create({ ...data, inventory: { onHand: 0, reserved: 0, reorderPoint: 0 } });
    if (stock > 0) await applyMovement({ productId: product._id, kind: "opening_balance", onHandDelta: stock, referenceType: "manual", note: "Existencia inicial del producto.", actorId: adminId(req), actorRole: "admin" });
    await AuditLog.create({ actor: adminId(req), action: "product_created", entityType: "product", entityId: product._id });
    return res.status(201).json(serializeProduct(await Product.findById(product._id).populate("work", "name slug")));
  }));
  router.put("/products/:id", asyncRoute(async (req, res) => {
    const { normalized: data, stock } = normalizeProduct(parse(productSchema.partial(), req.body));
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "El producto indicado no es válido.", "INVALID_ID");
    await validateProduct(data);
    const before = await Product.findById(req.params.id);
    if (!before) throw new AppError(404, "Producto no encontrado.", "PRODUCT_NOT_FOUND");
    if (stock !== undefined && stock !== before.inventory.onHand) await applyMovement({ productId: before._id, kind: "correction", onHandDelta: stock - before.inventory.onHand, referenceType: "manual", note: "Ajuste desde el formulario de producto.", actorId: adminId(req), actorRole: "admin" });
    const product = await Product.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true }).populate("work", "name slug").populate("collection", "name slug");
    await AuditLog.create({ actor: adminId(req), action: "product_updated", entityType: "product", entityId: product._id });
    return res.json(serializeProduct(product));
  }));
  router.delete("/products/:id", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "El producto indicado no es válido.", "INVALID_ID");
    const product = await Product.findByIdAndUpdate(req.params.id, { $set: { status: "archived" } }, { new: true });
    if (!product) throw new AppError(404, "Producto no encontrado.", "PRODUCT_NOT_FOUND");
    await AuditLog.create({ actor: adminId(req), action: "product_archived", entityType: "product", entityId: product._id });
    return res.status(204).end();
  }));

  router.get("/inventory", asyncRoute(async (req, res) => {
    const filter = {};
    if (req.query.q) filter.name = { $regex: String(req.query.q).slice(0, 80), $options: "i" };
    const products = await Product.find(filter).sort({ name: 1 }).limit(300).select("name slug sku status inventory");
    return res.json(products.map((product) => ({ ...product.toObject(), availableUnits: Math.max(0, product.inventory.onHand - product.inventory.reserved) })));
  }));
  router.get("/inventory/movements", asyncRoute(async (req, res) => {
    const filter = {};
    if (req.query.productId && idSchema.safeParse(String(req.query.productId)).success) filter.product = String(req.query.productId);
    const rows = await InventoryMovement.find(filter).sort({ createdAt: -1 }).limit(Math.min(200, Math.max(1, Number(req.query.limit) || 100))).populate("product", "name sku slug");
    return res.json(rows);
  }));
  router.post("/inventory/movements", asyncRoute(async (req, res) => {
    const schema = z.object({ productId: idSchema, kind: z.enum(["opening_balance", "correction", "damage", "return_received"]), quantity: z.number().int().positive().max(100000), direction: z.enum(["in", "out"]), note: z.string().trim().min(1).max(1000) });
    const data = parse(schema, req.body);
    const delta = data.direction === "in" ? data.quantity : -data.quantity;
    const product = await applyMovement({ productId: data.productId, kind: data.kind, onHandDelta: delta, referenceType: data.kind === "return_received" ? "return" : "manual", note: data.note, actorId: adminId(req), actorRole: "admin" });
    await AuditLog.create({ actor: adminId(req), action: "inventory_movement_created", entityType: "product", entityId: product._id });
    return res.status(201).json(serializeProduct(product));
  }));

  router.get("/suppliers", asyncRoute(async (req, res) => res.json(await Supplier.find(req.query.status ? { status: String(req.query.status) } : {}).sort({ name: 1 }).limit(500))));
  router.post("/suppliers", asyncRoute(async (req, res) => {
    const supplier = await Supplier.create(parse(supplierSchema, req.body));
    await AuditLog.create({ actor: adminId(req), action: "supplier_created", entityType: "supplier", entityId: supplier._id });
    return res.status(201).json(supplier);
  }));
  router.put("/suppliers/:id", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "El proveedor indicado no es válido.", "INVALID_ID");
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, { $set: parse(supplierSchema.partial(), req.body) }, { new: true, runValidators: true });
    if (!supplier) throw new AppError(404, "Proveedor no encontrado.", "SUPPLIER_NOT_FOUND");
    await AuditLog.create({ actor: adminId(req), action: "supplier_updated", entityType: "supplier", entityId: supplier._id });
    return res.json(supplier);
  }));
  router.delete("/suppliers/:id", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "El proveedor indicado no es válido.", "INVALID_ID");
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, { status: "inactive" }, { new: true });
    if (!supplier) throw new AppError(404, "Proveedor no encontrado.", "SUPPLIER_NOT_FOUND");
    return res.status(204).end();
  }));
  router.get("/suppliers/:id/products", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "El proveedor indicado no es válido.", "INVALID_ID");
    if (!await Supplier.exists({ _id: req.params.id })) throw new AppError(404, "Proveedor no encontrado.", "SUPPLIER_NOT_FOUND");
    return res.json(await SupplierProduct.find({ supplier: req.params.id }).sort({ updatedAt: -1 }).populate("product", "name slug sku priceCents currency status"));
  }));
  router.post("/suppliers/:id/products", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "El proveedor indicado no es válido.", "INVALID_ID");
    const data = parse(z.object({ productId: idSchema, supplierSku: z.string().max(80).optional(), unitCostCents: z.number().int().nonnegative(), currency: z.enum(["USD", "PAB"]).optional(), minimumQuantity: z.number().int().positive().max(100000).optional(), leadTimeDays: z.number().int().nonnegative().nullable().optional(), active: z.boolean().optional(), notes: z.string().max(1000).optional() }), req.body);
    if (!await Supplier.exists({ _id: req.params.id })) throw new AppError(404, "Proveedor no encontrado.", "SUPPLIER_NOT_FOUND");
    if (!await Product.exists({ _id: data.productId })) throw new AppError(404, "Producto no encontrado.", "PRODUCT_NOT_FOUND");
    const association = await SupplierProduct.findOneAndUpdate({ supplier: req.params.id, product: data.productId }, { $set: { ...data, supplier: req.params.id, product: data.productId, lastQuotedAt: new Date() } }, { upsert: true, new: true, runValidators: true }).populate("product", "name slug sku priceCents currency status");
    await AuditLog.create({ actor: adminId(req), action: "supplier_product_updated", entityType: "supplier_product", entityId: association._id });
    return res.status(200).json(association);
  }));
  router.delete("/suppliers/:id/products/:productId", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success || !idSchema.safeParse(req.params.productId).success) throw new AppError(400, "La relación indicada no es válida.", "INVALID_ID");
    const association = await SupplierProduct.findOneAndUpdate({ supplier: req.params.id, product: req.params.productId }, { $set: { active: false } }, { new: true });
    if (!association) throw new AppError(404, "Relación de proveedor y producto no encontrada.", "SUPPLIER_PRODUCT_NOT_FOUND");
    return res.status(204).end();
  }));

  router.get("/orders", asyncRoute(async (req, res) => {
    const filter = {};
    if (req.query.status) filter.status = String(req.query.status);
    if (req.query.paymentStatus) filter["payment.status"] = String(req.query.paymentStatus);
    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(500).select("code customerSnapshot items totalCents currency delivery status payment createdAt updatedAt");
    return res.json(orders);
  }));
  router.get("/orders/:id", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "El pedido indicado no es válido.", "INVALID_ID");
    const order = await Order.findById(req.params.id).select("+payment.proofStorageKey").populate("payment.reviewedBy", "name email");
    if (!order) throw new AppError(404, "Pedido no encontrado.", "ORDER_NOT_FOUND");
    const result = order.toObject();
    result.payment.hasProof = Boolean(result.payment.proofStorageKey);
    delete result.payment.proofStorageKey;
    return res.json(result);
  }));
  router.get("/orders/:id/payment-proof", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "El pedido indicado no es válido.", "INVALID_ID");
    const order = await Order.findById(req.params.id).select("+payment.proofStorageKey");
    if (!order?.payment?.proofStorageKey) throw new AppError(404, "Este pedido no tiene comprobante adjunto.", "PAYMENT_PROOF_NOT_FOUND");
    const file = proofPath(order.payment.proofStorageKey);
    try { await fs.access(file); } catch { throw new AppError(404, "El comprobante adjunto ya no está disponible en este entorno.", "PAYMENT_PROOF_NOT_FOUND"); }
    res.set("Cache-Control", "private, no-store");
    res.set("X-Content-Type-Options", "nosniff");
    return res.sendFile(file);
  }));
  router.post("/orders/:id/payment-decision", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "El pedido indicado no es válido.", "INVALID_ID");
    const data = parse(z.object({ decision: z.enum(["verified", "rejected"]), note: z.string().max(1000).optional() }), req.body);
    const order = await decidePayment({ orderId: req.params.id, adminId: adminId(req), ...data });
    await AuditLog.create({ actor: adminId(req), action: `payment_${data.decision}`, entityType: "order", entityId: order._id });
    return res.json(order);
  }));
  router.post("/orders/:id/status", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "El pedido indicado no es válido.", "INVALID_ID");
    const data = parse(z.object({ status: z.string().max(40), note: z.string().max(1000).optional() }), req.body);
    const order = await transitionOrder({ orderId: req.params.id, adminId: adminId(req), to: data.status, note: data.note });
    await AuditLog.create({ actor: adminId(req), action: "order_status_changed", entityType: "order", entityId: order._id });
    return res.json(order);
  }));

  router.get("/customers", asyncRoute(async (req, res) => {
    const filter = {};
    if (["active", "disabled"].includes(String(req.query.status))) filter.status = String(req.query.status);
    if (req.query.q) {
      const query = String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").slice(0, 80);
      filter.$or = [{ name: { $regex: query, $options: "i" } }, { email: { $regex: query, $options: "i" } }, { phone: { $regex: query, $options: "i" } }];
    }
    const [customers, orderStats] = await Promise.all([
      Customer.find(filter).sort({ createdAt: -1 }).limit(500).select("name email phone status emailVerifiedAt createdAt lastLoginAt"),
      Order.aggregate([{ $group: { _id: "$customer", orderCount: { $sum: 1 }, spendCents: { $sum: { $cond: [{ $eq: ["$payment.status", "verified"] }, "$totalCents", 0] } } } }])
    ]);
    const stats = new Map(orderStats.map((item) => [String(item._id), item]));
    return res.json(customers.map((customer) => ({ ...customer.toObject(), ...stats.get(String(customer._id)) })));
  }));
  router.get("/customers/:id", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "La cuenta indicada no es válida.", "INVALID_ID");
    const customer = await Customer.findById(req.params.id).select("name email phone status emailVerifiedAt privacyNoticeVersion privacyAcceptedAt addresses wishlist createdAt lastLoginAt");
    if (!customer) throw new AppError(404, "No encontramos esa cuenta.", "CUSTOMER_NOT_FOUND");
    const orders = await Order.find({ customer: customer._id }).sort({ createdAt: -1 }).limit(30).select("code status totalCents currency createdAt payment.status");
    return res.json({ customer, orders });
  }));
  router.put("/customers/:id", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "La cuenta indicada no es válida.", "INVALID_ID");
    const data = parse(z.object({ name: z.string().trim().min(2).max(120).optional(), phone: z.string().max(40).optional(), status: z.enum(["active", "disabled"]).optional() }), req.body);
    const customer = await Customer.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true }).select("name email phone status emailVerifiedAt createdAt lastLoginAt");
    if (!customer) throw new AppError(404, "No encontramos esa cuenta.", "CUSTOMER_NOT_FOUND");
    await AuditLog.create({ actor: adminId(req), action: "customer_updated", entityType: "customer", entityId: customer._id });
    return res.json(customer);
  }));

  router.get("/purchases", asyncRoute(async (req, res) => res.json(await PurchaseOrder.find(req.query.status ? { status: String(req.query.status) } : {}).sort({ createdAt: -1 }).limit(300).populate("supplier", "name country"))));
  router.post("/purchases", asyncRoute(async (req, res) => {
    const schema = z.object({ supplierId: idSchema, items: z.array(z.object({ productId: idSchema, quantity: z.number().int().positive().max(100000), unitCostCents: z.number().int().nonnegative() })).min(1).max(100), shippingCostCents: z.number().int().nonnegative().optional(), taxCents: z.number().int().nonnegative().optional(), notes: z.string().max(5000).optional(), status: z.enum(["draft", "ordered"]).default("draft") });
    const data = parse(schema, req.body);
    const supplier = await Supplier.findById(data.supplierId);
    if (!supplier || supplier.status !== "active") throw new AppError(400, "Selecciona un proveedor activo.", "SUPPLIER_UNAVAILABLE");
    const ids = data.items.map((item) => item.productId);
    const products = await Product.find({ _id: { $in: ids } });
    if (products.length !== ids.length) throw new AppError(400, "Una pieza de la compra no existe.", "PRODUCT_UNAVAILABLE");
    const byId = new Map(products.map((product) => [String(product._id), product]));
    const items = data.items.map((item) => { const product = byId.get(item.productId); return { product: product._id, skuSnapshot: product.sku || "", nameSnapshot: product.name, quantityOrdered: item.quantity, unitCostCents: item.unitCostCents }; });
    const order = await PurchaseOrder.create({ code: `PO-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`, supplier: supplier._id, items, shippingCostCents: data.shippingCostCents || 0, taxCents: data.taxCents || 0, notes: data.notes || "", status: data.status, orderedAt: data.status === "ordered" ? new Date() : null, createdBy: adminId(req) });
    return res.status(201).json(order);
  }));
  router.post("/purchases/:id/receive", asyncRoute(async (req, res) => {
    if (!idSchema.safeParse(req.params.id).success) throw new AppError(400, "La compra indicada no es válida.", "INVALID_ID");
    const data = parse(z.object({ receivedQuantities: z.record(z.string(), z.number().int().nonnegative()), note: z.string().max(1000).optional() }), req.body);
    return res.json(await receivePurchase({ purchaseOrderId: req.params.id, adminId: adminId(req), ...data }));
  }));

  router.get("/dashboard", asyncRoute(async (req, res) => {
    const [ordersAwaitingPayment, paymentReview, lowStock, recentOrders, activeSuppliers, customerCount, biggest, best, sales] = await Promise.all([
      Order.countDocuments({ status: "awaiting_payment" }), Order.countDocuments({ status: "payment_review" }),
      Product.countDocuments({ $expr: { $lte: [{ $subtract: ["$inventory.onHand", "$inventory.reserved"] }, "$inventory.reorderPoint"] }, status: { $ne: "archived" } }),
      Order.find().sort({ createdAt: -1 }).limit(8).select("code customerSnapshot status totalCents currency createdAt payment.status"),
      Supplier.countDocuments({ status: "active" }), Customer.countDocuments({}),
      Order.findOne({ "payment.status": "verified" }).sort({ totalCents: -1 }).select("code totalCents currency"),
      Order.aggregate([{ $match: { "payment.status": "verified" } }, { $unwind: "$items" },
        { $group: { _id: "$items.product", name: { $first: "$items.nameSnapshot" }, units: { $sum: "$items.quantity" } } },
        { $sort: { units: -1, name: 1 } }, { $limit: 1 }]),
      Order.aggregate([{ $match: { "payment.status": "verified" } }, { $group: { _id: null, total: { $sum: "$totalCents" }, count: { $sum: 1 } } }])
    ]);
    return res.json({ biggest, best: best[0], sales: sales[0], preview: config.seedEmptyPreview, ordersAwaitingPayment, paymentReview, lowStock, recentOrders, activeSuppliers, customerCount });
  }));
  router.get("/activity", asyncRoute(async (req, res) => res.json(await AuditLog.find().sort({ createdAt: -1 }).limit(100).populate("actor", "name email"))));
  const siteContentDefaults = { heroKicker: "YŪGEN SANTUARIO / 幽玄", heroTitle: "Un lugar para las piezas que permanecen.", heroDescription: "Arte, objetos y ediciones vinculadas a historias que dejan algo en nosotros.", heroImageUrl: "", featuredEyebrow: "OBRAS DESTACADAS // FEATURED WORKS", featuredTitle: "Piezas para detenerse.", manifestoHeading: "La conexión va antes que la categoría.", manifestoBody: "No seleccionamos nuestro catálogo únicamente por lo que una obra representa, sino también por lo que nos hace sentir y por cómo consigue expresarlo." };
  router.get("/content", asyncRoute(async (req, res) => res.json((await SiteContent.findOne({ key: "main" }).lean()) || siteContentDefaults)));
  router.put("/content", asyncRoute(async (req, res) => {
    const image = z.string().trim().max(2000).refine(value => !value || value.startsWith("/assets/") || /^https:\/\//i.test(value));
    const data = parse(z.object({
      archiveVersion:z.literal(1).optional(), portraitUrl:image.optional(), manifestoImageUrl:image.optional(),
      manifestoTitle:z.string().trim().min(1).max(180).optional(), manifestoIntro:z.string().max(1000).optional(),
      catalogIntro:z.string().trim().max(300).optional(), catalogProductId:z.union([idSchema,z.literal("")]).optional(),
      leadProductId:z.union([idSchema,z.literal("")]).optional(),
      heroKicker: z.string().max(120), heroTitle: z.string().trim().min(1).max(180), heroDescription: z.string().max(1000), heroImageUrl: image, featuredEyebrow: z.string().max(160), featuredTitle: z.string().trim().min(1).max(180), manifestoHeading: z.string().trim().min(1).max(180), manifestoBody: z.string().max(2000) }), req.body);
    const content = await SiteContent.findOneAndUpdate({ key: "main" }, { $set: data, $setOnInsert: { key: "main" } }, { upsert: true, new: true, runValidators: true });
    await AuditLog.create({ actor: adminId(req), action: "site_content_updated", entityType: "site_content", entityId: content._id });
    return res.json(content);
  }));
  router.get("/reports", asyncRoute(async (req, res) => {
    const range = Number(req.query.days) === 30 ? 30 : 7;
    // El comercio opera en Panamá (UTC-5). Incluye hoy y los días naturales anteriores.
    const now = new Date();
    const today = new Date(now.getTime() - 5 * 3600000).toISOString().slice(0,10);
    const since = new Date(Date.parse(today + "T00:00:00-05:00") - (range-1)*86400000);
    const verified = { "payment.status": "verified", "payment.reviewedAt": { $gte: since, $lte: now } };
    const [daily, ordersByStatus, bestSellers, stock, suppliers, entries] = await Promise.all([
      Order.aggregate([{ $match: verified }, { $group: {
        _id: { currency: "$currency", date: { $dateToString: { date: "$payment.reviewedAt", timezone: "America/Panama", format: "%Y-%m-%d" } } },
        count: { $sum: 1 }, revenueCents: { $sum: "$totalCents" }
      } }, { $project: { _id: 0, currency: "$_id.currency", date: "$_id.date", count: 1, revenueCents: 1 } }, { $sort: { date: 1 } }]),
      Order.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: "$status", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Order.aggregate([{ $match: verified }, { $unwind: "$items" }, { $group: { _id: "$items.product", name: { $first: "$items.nameSnapshot" }, units: { $sum: "$items.quantity" }, revenueCents: { $sum: "$items.lineTotalCents" } } }, { $sort: { units: -1 } }, { $limit: 10 }]),
      Product.aggregate([{ $match: { status: { $ne: "archived" } } }, { $project: { name: 1, sku: 1, onHand: "$inventory.onHand", reserved: "$inventory.reserved", reorderPoint: "$inventory.reorderPoint", availableUnits: { $subtract: ["$inventory.onHand", "$inventory.reserved"] } } }, { $match: { $expr: { $lte: ["$availableUnits", "$reorderPoint"] } } }, { $sort: { availableUnits: 1 } }, { $limit: 20 }]),
      Supplier.countDocuments({ status: "active" }),
      req.query.detail === "1" ? Order.find({ $or: [verified, { createdAt:{ $gte:since, $lte:now } }] })
        .select("code customer customerSnapshot.name items currency status subtotalCents shippingCents taxCents totalCents payment.status payment.reviewedAt createdAt")
        .sort({createdAt:-1}).lean() : undefined
    ]);
    const totals = new Map();
    for (const day of daily) {
      const total = totals.get(day.currency) || { _id: day.currency, count: 0, revenueCents: 0 };
      total.count += day.count;
      total.revenueCents += day.revenueCents;
      totals.set(day.currency, total);
    }
    return res.json({ rangeDays: range, since, until:now, entries, today, daily, sales: [...totals.values()], ordersByStatus, bestSellers, stock, activeSuppliers: suppliers });
  }));
  return router;
}

module.exports = { createAdminOperationsRouter };
