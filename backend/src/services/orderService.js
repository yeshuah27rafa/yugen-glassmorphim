const crypto = require("node:crypto");
const mongoose = require("mongoose");
const { Customer, Order, Product } = require("../models");
const { applyMovementInSession } = require("./inventoryService");
const { removePaymentProof } = require("./paymentProofStorage");
const { AppError } = require("./errors");

const TRANSITIONS = {
  awaiting_payment: ["payment_review", "canceled"],
  payment_review: ["confirmed", "payment_rejected"],
  payment_rejected: ["payment_review", "canceled"],
  confirmed: ["preparing"],
  preparing: ["ready_for_pickup", "in_transit"],
  ready_for_pickup: ["delivered"],
  in_transit: ["delivered"],
  delivered: [],
  canceled: [],
  refunded: []
};

function makeOrderCode() {
  const date = new Date().toISOString().slice(2, 10).replaceAll("-", "");
  return `YG-${date}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

async function createOrder({ customerId, items, delivery, deliveryFees = { pickup: 0 } }) {
  if (Array.isArray(items) === false || items.length === 0 || items.length > 30) {
    throw new AppError(400, "Incluye entre una y treinta piezas en el pedido.", "INVALID_ITEMS");
  }
  if (["pickup", "local_delivery", "national_shipping"].includes(delivery?.method) === false) {
    throw new AppError(400, "El método de entrega no es válido.", "INVALID_DELIVERY");
  }
  const shippingCents = deliveryFees[delivery.method];
  if (!Number.isInteger(shippingCents) || shippingCents < 0) {
    throw new AppError(409, "El costo de esta entrega aún no está configurado. Elige retiro local o consulta a Yūgen.", "DELIVERY_FEE_UNAVAILABLE");
  }

  const session = await mongoose.startSession();
  let created;
  try {
    await session.withTransaction(async () => {
      const customer = await Customer.findOne({ _id: customerId, status: "active" }).session(session);
      if (customer === null) throw new AppError(401, "La cuenta no está disponible.", "CUSTOMER_NOT_ACTIVE");

      const quantities = new Map();
      for (const line of items) {
        const quantity = Number(line.quantity);
        if (Number.isInteger(quantity) === false || quantity < 1 || quantity > 20) {
          throw new AppError(400, "La cantidad solicitada no es válida.", "INVALID_QUANTITY");
        }
        quantities.set(String(line.productId), (quantities.get(String(line.productId)) || 0) + quantity);
      }

      const productIds = [...quantities.keys()];
      const products = await Product.find({ _id: { $in: productIds }, status: "published" }).session(session);
      if (products.length !== productIds.length) throw new AppError(409, "Una pieza del carrito ya no está disponible.", "PRODUCT_UNAVAILABLE");

      const orderId = new mongoose.Types.ObjectId();
      const orderItems = [];
      let subtotalCents = 0;
      for (const product of products) {
        const quantity = quantities.get(String(product._id));
        if (product.availabilityMode !== "stock") throw new AppError(409, `${product.name} requiere confirmación de disponibilidad antes de comprar.`, "AVAILABILITY_CONFIRMATION_REQUIRED");
        if (Number.isInteger(product.priceCents) === false) throw new AppError(409, `${product.name} requiere una cotización antes de comprar.`, "PRICE_UNAVAILABLE");
        const lineTotalCents = product.priceCents * quantity;
        subtotalCents += lineTotalCents;
        const image = product.images.find((entry) => entry.isMain) || product.images[0] || {};
        orderItems.push({
          product: product._id,
          skuSnapshot: product.sku || "",
          nameSnapshot: product.name,
          imageSnapshot: { url: image.url || "", alt: image.alt || "" },
          unitPriceCents: product.priceCents,
          quantity,
          lineTotalCents
        });
        await applyMovementInSession({
          productId: product._id,
          kind: "order_reserved",
          reservedDelta: quantity,
          referenceType: "order",
          referenceId: orderId,
          note: "Reserva creada al iniciar pedido.",
          actorId: customerId,
          actorRole: "customer",
          session
        });
      }

      const taxCents = 0;
      const order = new Order({
        _id: orderId,
        code: makeOrderCode(),
        customer: customer._id,
        customerSnapshot: { name: customer.name, email: customer.email, phone: delivery?.addressSnapshot?.phone || customer.phone || "" },
        items: orderItems,
        currency: "USD",
        subtotalCents,
        shippingCents,
        taxCents,
        totalCents: subtotalCents + shippingCents + taxCents,
        delivery,
        status: "awaiting_payment",
        payment: { provider: "yappy_manual", status: "pending" },
        events: [{ type: "order_created", from: null, to: "awaiting_payment", actorId: customerId, actorRole: "customer" }]
      });
      await order.save({ session });
      created = order;
    });
  } finally {
    await session.endSession();
  }
  return created;
}

async function submitPaymentReference({ orderId, customerId, reference = "", proofStorageKey = "" }) {
  const order = await Order.findOne({ _id: orderId, customer: customerId }).select("+payment.proofStorageKey");
  if (order === null) throw new AppError(404, "No encontramos ese pedido.", "ORDER_NOT_FOUND");
  if (["awaiting_payment", "payment_rejected"].includes(order.status) === false) {
    throw new AppError(409, "Este pedido ya no acepta una referencia de pago.", "PAYMENT_STATE_CONFLICT");
  }
  const cleanReference = String(reference || "").trim().slice(0, 120);
  if (cleanReference.length < 2 && !proofStorageKey) throw new AppError(400, "Adjunta el comprobante o escribe la referencia de Yappy.", "PAYMENT_EVIDENCE_REQUIRED");
  const previousProofStorageKey = order.payment.proofStorageKey;
  order.payment.customerReference = cleanReference;
  if (proofStorageKey) order.payment.proofStorageKey = proofStorageKey;
  order.payment.submittedAt = new Date();
  order.payment.status = "proof_submitted";
  const previous = order.status;
  order.status = "payment_review";
  order.events.push({ type: "payment_reference_submitted", from: previous, to: "payment_review", actorId: customerId, actorRole: "customer" });
  await order.save();
  if (proofStorageKey && previousProofStorageKey && previousProofStorageKey !== proofStorageKey) await removePaymentProof(previousProofStorageKey).catch(() => {});
  return order;
}

async function decidePayment({ orderId, adminId, decision, note = "" }) {
  if (["verified", "rejected"].includes(decision) === false) throw new AppError(400, "La decisión de pago no es válida.", "INVALID_PAYMENT_DECISION");
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);
      if (order === null) throw new AppError(404, "No encontramos ese pedido.", "ORDER_NOT_FOUND");
      if (order.payment.status !== "proof_submitted" || order.status !== "payment_review") {
        throw new AppError(409, "El pedido no está esperando verificación de pago.", "PAYMENT_STATE_CONFLICT");
      }
      order.payment.status = decision;
      order.payment.reviewedBy = adminId;
      order.payment.reviewedAt = new Date();
      order.payment.rejectionReason = decision === "rejected" ? String(note).trim().slice(0, 1000) : "";
      const from = order.status;
      order.status = decision === "verified" ? "confirmed" : "payment_rejected";
      order.events.push({ type: `payment_${decision}`, from, to: order.status, note: String(note).trim().slice(0, 1000), actorId: adminId, actorRole: "admin" });
      await order.save({ session });
      updated = order;
    });
  } finally {
    await session.endSession();
  }
  return updated;
}

async function transitionOrder({ orderId, adminId, to, note = "" }) {
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);
      if (order === null) throw new AppError(404, "No encontramos ese pedido.", "ORDER_NOT_FOUND");
      if (["payment_review", "payment_rejected", "confirmed"].includes(to) ||
          (to === "ready_for_pickup" && order.delivery.method !== "pickup") ||
          (to === "in_transit" && order.delivery.method === "pickup") ||
          (TRANSITIONS[order.status] || []).includes(to) === false) {
        throw new AppError(409, `No se puede cambiar el pedido de ${order.status} a ${to}.`, "ORDER_STATE_CONFLICT");
      }
      const from = order.status;
      if (to === "canceled") {
        for (const line of order.items) {
          await applyMovementInSession({ productId: line.product, kind: "reservation_released", reservedDelta: -line.quantity, referenceType: "order", referenceId: order._id, note: "Reserva liberada al cancelar el pedido.", actorId: adminId, actorRole: "admin", session });
        }
      }
      if (to === "delivered") {
        for (const line of order.items) {
          await applyMovementInSession({ productId: line.product, kind: "sale_completed", onHandDelta: -line.quantity, reservedDelta: -line.quantity, referenceType: "order", referenceId: order._id, note: "Venta completada al entregar el pedido.", actorId: adminId, actorRole: "admin", session });
        }
      }
      order.status = to;
      order.events.push({ type: "order_status_changed", from, to, note: String(note).trim().slice(0, 1000), actorId: adminId, actorRole: "admin" });
      await order.save({ session });
      updated = order;
    });
  } finally {
    await session.endSession();
  }
  return updated;
}

async function cancelCustomerOrder({ orderId, customerId, note = "Cancelado por el cliente." }) {
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne({ _id: orderId, customer: customerId }).session(session);
      if (!order) throw new AppError(404, "No encontramos ese pedido.", "ORDER_NOT_FOUND");
      if (["awaiting_payment", "payment_rejected"].includes(order.status) === false) throw new AppError(409, "Este pedido ya no se puede cancelar desde la cuenta.", "ORDER_STATE_CONFLICT");
      for (const line of order.items) {
        await applyMovementInSession({ productId: line.product, kind: "reservation_released", reservedDelta: -line.quantity, referenceType: "order", referenceId: order._id, note, actorId: customerId, actorRole: "customer", session });
      }
      const from = order.status;
      order.status = "canceled";
      order.events.push({ type: "order_canceled_by_customer", from, to: "canceled", note, actorId: customerId, actorRole: "customer" });
      await order.save({ session });
      updated = order;
    });
  } finally { await session.endSession(); }
  return updated;
}

module.exports = { cancelCustomerOrder, createOrder, submitPaymentReference, decidePayment, transitionOrder, TRANSITIONS };

