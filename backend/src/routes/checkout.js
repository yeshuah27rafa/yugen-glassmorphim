const express = require("express");
const { z } = require("zod");
const { Product } = require("../models");
const { AppError } = require("../services/errors");
const { serializeProduct } = require("../services/serializers");

function createCheckoutRouter(config) {
  const router = express.Router();

  router.get("/checkout/config", (req, res) => res.json({
    deliveryFees: config.deliveryFees,
    yappy: { receiverName: config.yappyReceiver.name, receiverPhone: config.yappyReceiver.phone, configured: Boolean(config.yappyReceiver.name || config.yappyReceiver.phone) }
  }));

  router.post("/carrito/resumen", async (req, res, next) => {
    try {
      const parsed = z.object({ items: z.array(z.object({ productId: z.string().regex(/^[a-f\d]{24}$/i), quantity: z.number().int().positive().max(20) })).max(30) }).safeParse(req.body);
      if (!parsed.success) throw new AppError(400, "La lista de piezas no es válida.", "INVALID_CART");
      const quantities = new Map();
      for (const line of parsed.data.items) quantities.set(line.productId, (quantities.get(line.productId) || 0) + line.quantity);
      const products = await Product.find({ _id: { $in: [...quantities.keys()] }, status: "published" }).populate("work", "name slug");
      const byId = new Map(products.map((product) => [String(product._id), product]));
      const lines = parsed.data.items.map((line) => {
        const product = byId.get(line.productId);
        if (!product) return { productId: line.productId, quantity: line.quantity, missing: true, unavailableReason: "Producto no publicado o inexistente." };
        const serialized = serializeProduct(product);
        const enoughStock = product.availabilityMode === "stock" && serialized.availableUnits >= quantities.get(line.productId);
        return {
          productId: line.productId,
          quantity: quantities.get(line.productId),
          missing: !enoughStock,
          unavailableReason: enoughStock ? "" : "No hay unidades disponibles para la cantidad solicitada.",
          _id: serialized._id,
          name: serialized.name,
          slug: serialized.slug,
          category: serialized.category,
          work: serialized.work?.title || "",
          price: serialized.price,
          availability: serialized.availability,
          availableUnits: serialized.availableUnits,
          mainImage: serialized.mainImage
        };
      });
      return res.json({ lines });
    } catch (error) { return next(error); }
  });

  return router;
}

module.exports = { createCheckoutRouter };
