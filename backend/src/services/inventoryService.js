const mongoose = require("mongoose");
const { Product, InventoryMovement } = require("../models");
const { AppError } = require("./errors");

async function applyMovementInSession({ productId, kind, onHandDelta = 0, reservedDelta = 0, referenceType, referenceId = null, note = "", actorId = null, actorRole = "system", session }) {
  if (Number.isInteger(onHandDelta) === false || Number.isInteger(reservedDelta) === false) {
    throw new AppError(400, "El movimiento de inventario debe usar unidades enteras.", "INVALID_QUANTITY");
  }
  const product = await Product.findOneAndUpdate({
    _id: productId,
    $expr: {
      $and: [
        { $gte: [{ $add: ["$inventory.onHand", onHandDelta] }, 0] },
        { $gte: [{ $add: ["$inventory.reserved", reservedDelta] }, 0] },
        { $gte: [{ $add: ["$inventory.onHand", onHandDelta] }, { $add: ["$inventory.reserved", reservedDelta] }] }
      ]
    }
  }, { $inc: { "inventory.onHand": onHandDelta, "inventory.reserved": reservedDelta } }, { new: true, session, runValidators: true });

  if (product === null) {
    throw new AppError(409, "No hay existencias disponibles para completar ese movimiento.", "INSUFFICIENT_STOCK");
  }

  await InventoryMovement.create([{
    product: product._id,
    kind,
    onHandDelta,
    reservedDelta,
    onHandAfter: product.inventory.onHand,
    reservedAfter: product.inventory.reserved,
    referenceType,
    referenceId,
    note,
    actorId,
    actorRole
  }], { session });
  return product;
}

async function applyMovement(input) {
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      updated = await applyMovementInSession({ ...input, session });
    });
  } finally {
    await session.endSession();
  }
  return updated;
}

module.exports = { applyMovement, applyMovementInSession };
