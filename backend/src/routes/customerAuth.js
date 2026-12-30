const express = require("express");
const { rateLimit } = require("express-rate-limit");
const multer = require("multer");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const crypto = require("node:crypto");
const { z } = require("zod");
const { Customer, Order, Product } = require("../models");
const { Session } = require("../models");
const { AppError } = require("../services/errors");
const { cancelCustomerOrder, createOrder, submitPaymentReference } = require("../services/orderService");
const { serializeProduct } = require("../services/serializers");
const { removePaymentProof, savePaymentProof } = require("../services/paymentProofStorage");
const { clearSessionCookies, issueSession, requireCsrf, requireSession, revokeSession, setSessionCookies } = require("../services/sessionService");

const PRIVACY_NOTICE_VERSION = "2026-12-29";
const DUMMY_HASH = bcrypt.hashSync("not-a-yugen-customer-password", 12);
const loginSchema = z.object({ email: z.email().max(254), password: z.string().min(1).max(128) });
const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().max(254),
  password: z.string().min(10).max(128),
  privacyAccepted: z.literal(true),
  privacyNoticeVersion: z.literal(PRIVACY_NOTICE_VERSION)
});
const legacyOrderStatus = { awaiting_payment: "nueva", payment_review: "en_proceso", confirmed: "aprobada", preparing: "en_proceso", ready_for_pickup: "en_proceso", in_transit: "en_proceso", delivered: "completada", payment_rejected: "rechazada", canceled: "cancelada", refunded: "completada" };
function serializeOrderForAccount(order) {
  const value = typeof order.toObject === "function" ? order.toObject() : order;
  return {
    ...value,
    status: legacyOrderStatus[value.status] || value.status,
    deliveryMethod: { pickup: "retiro", local_delivery: "entrega_personal", national_shipping: "envio_nacional" }[value.delivery?.method] || value.delivery?.method,
    items: (value.items || []).map((item) => ({ ...item, name: item.nameSnapshot, image: item.imageSnapshot, price: item.unitPriceCents / 100 }))
  };
}

function createCustomerAuthRouter(config) {
  const router = express.Router();
  const registerLimit = rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false });
  const loginLimit = rateLimit({ windowMs: 15 * 60_000, limit: 30, skipSuccessfulRequests: true, standardHeaders: "draft-7", legacyHeaders: false });
  const session = requireSession("customer", config);
  const proofUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

  router.post("/registro", registerLimit, async (req, res, next) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) throw new AppError(400, "Revisa nombre, correo, contraseña y aceptación del aviso de privacidad.", "INVALID_REGISTRATION");
      const input = parsed.data;
      const email = input.email.trim().toLowerCase();
      const existing = await Customer.exists({ email });
      if (existing) throw new AppError(409, "Ya existe una cuenta con este correo. Inicia sesión o recupera la contraseña.", "EMAIL_EXISTS");
      const passwordHash = await bcrypt.hash(input.password, 12);
      try {
        await Customer.create({ name: input.name, email, passwordHash, status: "active", emailVerifiedAt: new Date(), privacyNoticeVersion: PRIVACY_NOTICE_VERSION, privacyAcceptedAt: new Date() });
      } catch (error) {
        if (error.code === 11000) throw new AppError(409, "Ya existe una cuenta con este correo. Inicia sesión o recupera la contraseña.", "EMAIL_EXISTS");
        throw error;
      }
      return res.status(201).json({ message: "Tu cuenta se creó correctamente. Ya puedes iniciar sesión." });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/entrar", loginLimit, async (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) throw new AppError(400, "Escribe un correo y una contraseña válidos.", "INVALID_LOGIN");
      const email = parsed.data.email.trim().toLowerCase();
      const customer = await Customer.findOne({ email, status: "active" }).select("+passwordHash");
      const matches = await bcrypt.compare(parsed.data.password, customer?.passwordHash || DUMMY_HASH);
      if (!customer || !matches) throw new AppError(401, "El correo o la contraseña no coinciden.", "INVALID_CREDENTIALS");
      const issued = await issueSession({ subject: customer, kind: "customer", config, userAgent: req.get("user-agent") || "" });
      setSessionCookies(res, issued, config, "customer");
      return res.json({ name: customer.name, email: customer.email, csrfToken: issued.csrfToken, expiresAt: issued.expiresAt });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/me", session, (req, res) => {
    const customer = req.auth.subject;
    return res.json({ id: customer.id, name: customer.name, email: customer.email, phone: customer.phone, csrfToken: req.cookies?.yugen_renewal_customer_csrf || "" });
  });

  router.post("/salir", session, requireCsrf(), async (req, res, next) => {
    try {
      await revokeSession(req.auth.session);
      clearSessionCookies(res, config, "customer");
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  });

  router.put("/perfil", session, requireCsrf(), async (req, res, next) => {
    try {
      const parsed = z.object({ name: z.string().trim().min(2).max(120) }).safeParse(req.body);
      if (!parsed.success) throw new AppError(400, "El nombre debe tener entre 2 y 120 caracteres.", "INVALID_NAME");
      const customer = await Customer.findByIdAndUpdate(req.auth.subject._id, { $set: { name: parsed.data.name } }, { new: true, runValidators: true });
      return res.json({ name: customer.name });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/clave", session, requireCsrf(), async (req, res, next) => {
    try {
      const parsed = z.object({ currentPassword: z.string().min(1).max(128), newPassword: z.string().min(10).max(128) }).safeParse(req.body);
      if (!parsed.success) throw new AppError(400, "La contraseña nueva debe tener al menos 10 caracteres.", "INVALID_PASSWORD");
      const customer = await Customer.findById(req.auth.subject._id).select("+passwordHash");
      if (!customer || !(await bcrypt.compare(parsed.data.currentPassword, customer.passwordHash))) throw new AppError(401, "La contraseña actual no coincide.", "INVALID_CREDENTIALS");
      customer.passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
      await customer.save();
      await Session.updateMany({ subjectType: "customer", subjectId: customer._id, revokedAt: null, _id: { $ne: req.auth.session._id } }, { $set: { revokedAt: new Date() } });
      return res.json({ message: "La contraseña se actualizó correctamente.", csrfToken: req.cookies?.yugen_renewal_customer_csrf || "" });
    } catch (error) { return next(error); }
  });

  router.delete("/eliminar", session, requireCsrf(), async (req, res, next) => {
    const transaction = await mongoose.startSession();
    const proofKeys = [];
    try {
      const parsed = z.object({ password: z.string().min(1).max(128) }).safeParse(req.body);
      if (!parsed.success) throw new AppError(400, "Escribe tu contraseña actual para continuar.", "PASSWORD_REQUIRED");
      const customer = await Customer.findById(req.auth.subject._id).select("+passwordHash");
      if (!customer || !(await bcrypt.compare(parsed.data.password, customer.passwordHash))) throw new AppError(401, "La contraseña actual no coincide.", "INVALID_CREDENTIALS");
      await transaction.withTransaction(async () => {
        const orders = await Order.find({ customer: customer._id }).select("+payment.proofStorageKey").session(transaction);
        orders.forEach((order) => { if (order.payment?.proofStorageKey) proofKeys.push(order.payment.proofStorageKey); });
        await Order.updateMany({ customer: customer._id }, { $set: { "customerSnapshot.name": "Cuenta eliminada", "customerSnapshot.email": "", "customerSnapshot.phone": "", "delivery.addressSnapshot": null, "delivery.instructions": "", "payment.customerReference": "", "payment.proofStorageKey": "" } }, { session: transaction });
        customer.name = "Cuenta eliminada";
        customer.email = `deleted-${String(customer._id)}@account.invalid`;
        customer.phone = "";
        customer.status = "disabled";
        customer.passwordHash = await bcrypt.hash(crypto.randomBytes(48).toString("base64url"), 12);
        customer.wishlist = [];
        customer.savedCart = [];
        customer.addresses = [];
        customer.tokenVersion += 1;
        await customer.save({ session: transaction });
        await Session.updateMany({ subjectType: "customer", subjectId: customer._id, revokedAt: null }, { $set: { revokedAt: new Date() } }, { session: transaction });
      });
      await Promise.allSettled(proofKeys.map((key) => removePaymentProof(key)));
      clearSessionCookies(res, config, "customer");
      return res.status(204).end();
    } catch (error) { return next(error); }
    finally { await transaction.endSession(); }
  });

  router.get("/favoritos", session, async (req, res, next) => {
    try {
      const customer = await Customer.findById(req.auth.subject._id).populate({ path: "wishlist", select: "name slug category work priceCents currency status images", populate: { path: "work", select: "name slug" } });
      return res.json({ products: (customer?.wishlist || []).filter(Boolean).map(serializeProduct) });
    } catch (error) {
      return next(error);
    }
  });

  router.put("/favoritos", session, requireCsrf(), async (req, res, next) => {
    try {
      const parsed = z.object({ productIds: z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(200) }).safeParse(req.body);
      if (!parsed.success) throw new AppError(400, "La lista de deseos no es válida.", "INVALID_WISHLIST");
      const ids = [...new Set(parsed.data.productIds)];
      const products = await Product.find({ _id: { $in: ids }, status: "published" }).select("_id");
      const validIds = products.map((product) => product._id);
      await Customer.updateOne({ _id: req.auth.subject._id }, { $set: { wishlist: validIds } });
      const updated = await Customer.findById(req.auth.subject._id).populate({ path: "wishlist", select: "name slug category work priceCents currency status images", populate: { path: "work", select: "name slug" } });
      return res.json({ products: (updated?.wishlist || []).filter(Boolean).map(serializeProduct) });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/datos", session, async (req, res, next) => {
    try {
      const [customer, orders] = await Promise.all([
        Customer.findById(req.auth.subject._id).select("name email phone createdAt emailVerifiedAt wishlist").populate({ path: "wishlist", select: "name slug category priceCents currency" }),
        Order.find({ customer: req.auth.subject._id }).sort({ createdAt: -1 }).limit(500)
      ]);
      return res.json({ profile: { name: customer.name, email: customer.email, phone: customer.phone, createdAt: customer.createdAt, emailVerifiedAt: customer.emailVerifiedAt }, requests: orders.map(serializeOrderForAccount), orders, wishlist: (customer.wishlist || []).filter(Boolean).map((product) => ({ id: String(product._id), name: product.name, slug: product.slug, category: product.category })) });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/pedidos", session, async (req, res, next) => {
    try {
      const orders = await mongoose.model("Order").find({ customer: req.auth.subject._id }).sort({ createdAt: -1 }).limit(200).select("code items totalCents shippingCents currency delivery status payment.status payment.customerReference payment.submittedAt createdAt updatedAt");
      return res.json(orders);
    } catch (error) { return next(error); }
  });

  router.get("/pedidos/:id", session, async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) throw new AppError(400, "El pedido indicado no es válido.", "INVALID_ID");
      const order = await mongoose.model("Order").findOne({ _id: req.params.id, customer: req.auth.subject._id }).select("code items subtotalCents shippingCents taxCents totalCents currency delivery status payment.status payment.customerReference payment.submittedAt payment.reviewedAt payment.rejectionReason events createdAt updatedAt");
      if (!order) throw new AppError(404, "No encontramos ese pedido.", "ORDER_NOT_FOUND");
      return res.json(order);
    } catch (error) { return next(error); }
  });

  function requirePaymentSetup(req, res, next) {
    if (!config.yappyReceiver.name && !config.yappyReceiver.phone) {
      return res.status(503).json({ error: "Los pedidos y pagos están desactivados hasta configurar Yappy.", code: "PAYMENTS_DISABLED" });
    }
    next();
  }
  router.post("/pedidos", session, requireCsrf(), requirePaymentSetup, async (req, res, next) => {
    try {
      const parsed = z.object({ items: z.array(z.object({ productId: z.string().regex(/^[a-f\d]{24}$/i), quantity: z.number().int().positive().max(20) })).min(1).max(30), delivery: z.object({ method: z.enum(["pickup", "local_delivery", "national_shipping"]), addressSnapshot: z.record(z.string(), z.unknown()).nullish(), instructions: z.string().max(1000).optional() }) }).safeParse(req.body);
      if (!parsed.success) throw new AppError(400, "Revisa las piezas y el método de entrega.", "INVALID_ORDER");
      const order = await createOrder({ customerId: req.auth.subject._id, ...parsed.data, deliveryFees: config.deliveryFees });
      return res.status(201).json(order);
    } catch (error) { return next(error); }
  });

  router.post("/pedidos/:id/pago", session, requireCsrf(), requirePaymentSetup, proofUpload.single("proof"), async (req, res, next) => {
    let newProof = null;
    try {
      if (!mongoose.isValidObjectId(req.params.id)) throw new AppError(400, "El pedido indicado no es válido.", "INVALID_ID");
      const parsed = z.object({ reference: z.string().trim().max(120).optional().default("") }).safeParse(req.body);
      if (!parsed.success) throw new AppError(400, "La referencia de Yappy no es válida.", "INVALID_PAYMENT_REFERENCE");
      if (req.file) newProof = await savePaymentProof(req.file.buffer);
      const order = await submitPaymentReference({ orderId: req.params.id, customerId: req.auth.subject._id, reference: parsed.data.reference, proofStorageKey: newProof?.key || "" });
      return res.json(order);
    } catch (error) {
      if (newProof) await removePaymentProof(newProof.key).catch(() => {});
      return next(error);
    }
  });

  router.post("/pedidos/:id/cancelar", session, requireCsrf(), async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) throw new AppError(400, "El pedido indicado no es válido.", "INVALID_ID");
      return res.json(await cancelCustomerOrder({ orderId: req.params.id, customerId: req.auth.subject._id }));
    } catch (error) { return next(error); }
  });

  // Compatibilidad con el historial de cuenta que ya existía: las solicitudes pasan a representar pedidos.
  router.get("/solicitudes", session, async (req, res, next) => {
    try {
      const orders = await Order.find({ customer: req.auth.subject._id }).sort({ createdAt: -1 }).limit(200);
      return res.json({ requests: orders.map(serializeOrderForAccount) });
    } catch (error) { return next(error); }
  });
  router.get("/solicitudes/:code", session, async (req, res, next) => {
    try {
      const order = await Order.findOne({ code: req.params.code, customer: req.auth.subject._id });
      if (!order) throw new AppError(404, "No encontramos ese pedido.", "ORDER_NOT_FOUND");
      return res.json(serializeOrderForAccount(order));
    } catch (error) { return next(error); }
  });
  router.post("/solicitudes/:code/cancelar", session, requireCsrf(), async (req, res, next) => {
    try {
      const order = await Order.findOne({ code: req.params.code, customer: req.auth.subject._id }).select("_id");
      if (!order) throw new AppError(404, "No encontramos ese pedido.", "ORDER_NOT_FOUND");
      return res.json(serializeOrderForAccount(await cancelCustomerOrder({ orderId: order._id, customerId: req.auth.subject._id })));
    } catch (error) { return next(error); }
  });

  return router;
}

module.exports = { createCustomerAuthRouter };
