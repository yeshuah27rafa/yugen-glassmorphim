const mongoose = require("mongoose");
const { InventoryMovement, Product, PurchaseOrder } = require("../models");
const { AppError } = require("./errors");

async function receivePurchase({ purchaseOrderId, receivedQuantities, adminId, note = "" }) {
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const purchase = await PurchaseOrder.findById(purchaseOrderId).session(session);
      if (purchase === null) throw new AppError(404, "No encontramos esa compra al proveedor.", "PURCHASE_NOT_FOUND");
      if (["ordered", "partially_received"].includes(purchase.status) === false) {
        throw new AppError(409, "Esta compra no acepta más recepciones.", "PURCHASE_STATE_CONFLICT");
      }
      const quantities = receivedQuantities || {};
      if (!purchase.items.some(line => quantities[String(line.product)] > 0)) throw new AppError(400, "Indica cuántas unidades llegaron.", "EMPTY_RECEIPT");
      for (const line of purchase.items) {
        const requested = Number(quantities[String(line.product)] || 0);
        if (Number.isInteger(requested) === false || requested < 0 || requested > line.quantityOrdered - line.quantityReceived) {
          throw new AppError(400, `La cantidad recibida de ${line.nameSnapshot} supera lo pendiente.`, "INVALID_RECEIVED_QUANTITY");
        }
        if (requested === 0) continue;
        const product = await Product.findByIdAndUpdate(line.product, { $inc: { "inventory.onHand": requested } }, { new: true, session, runValidators: true });
        if (product === null) throw new AppError(409, `La pieza ${line.nameSnapshot} ya no está en el catálogo.`, "PRODUCT_UNAVAILABLE");
        line.quantityReceived += requested;
        await InventoryMovement.create([{
          product: product._id,
          kind: "purchase_received",
          onHandDelta: requested,
          reservedDelta: 0,
          onHandAfter: product.inventory.onHand,
          reservedAfter: product.inventory.reserved,
          referenceType: "purchase_order",
          referenceId: purchase._id,
          note: String(note).trim().slice(0, 1000),
          actorId: adminId,
          actorRole: "admin"
        }], { session });
      }
      const complete = purchase.items.every((line) => line.quantityReceived === line.quantityOrdered);
      const receivedAny = purchase.items.some((line) => line.quantityReceived > 0);
      purchase.status = complete ? "received" : (receivedAny ? "partially_received" : "ordered");
      if (complete) purchase.receivedAt = new Date();
      await purchase.save({ session });
      updated = purchase;
    });
  } finally {
    await session.endSession();
  }
  return updated;
}

module.exports = { receivePurchase };
