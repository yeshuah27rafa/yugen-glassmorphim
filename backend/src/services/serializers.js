function serializeWork(work) {
  if (!work) return null;
  const value = typeof work.toObject === "function" ? work.toObject() : work;
  return { ...value, title: value.title || value.name, cover: value.cover || value.coverImage?.url || "", sortOrder: value.sortOrder ?? value.order ?? 0, catalogOrder: value.catalogOrder ?? value.order, active: value.status === "published", showOnHome: value.showOnHome !== false };
}

function serializeProduct(product) {
  if (!product) return null;
  const value = typeof product.toObject === "function" ? product.toObject({ virtuals: true }) : product;
  delete value.collection; // La pertenencia se determina a través de la obra.
  const inventory = value.inventory || {};
  const onHand = Number(inventory.onHand || 0);
  const reserved = Number(inventory.reserved || 0);
  const availableUnits = Math.max(0, onHand - reserved);
  let availability = availableUnits > 0 ? "en_stock" : "agotado";
  if (value.availabilityMode === "preorder") availability = "pedido_exterior";
  return {
    ...value,
    work: serializeWork(value.work),
    price: Number.isInteger(value.priceCents) ? value.priceCents / 100 : null,
    stock: onHand,
    reserved,
    availableUnits,
    availability,
    specs: value.specs || value.specifications || [],
    presentation: value.presentation || value.format || "",
    mainImage: value.images?.find((image) => image.isMain) || value.images?.[0] || null
  };
}

module.exports = { serializeProduct, serializeWork };
