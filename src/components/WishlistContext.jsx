// Estado compartido de deseos: local para visitantes y persistente en la cuenta del cliente.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { clienteGet, clientePut, setCustomerCsrfToken } from "../api/client.js";
import { clearWishlist, readWishlist, WISHLIST_EVENT, writeWishlist } from "../utils/wishlistStorage.js";

const WishlistContext = createContext(null);
export const WISHLIST_OPEN_EVENT = "yugen-wishlist-open";
export function openWishlistDrawer() {
  window.dispatchEvent(new Event(WISHLIST_OPEN_EVENT));
}

function normalizeProduct(product) {
  const id = String(product?._id || product?.id || product?.productId || "");
  if (!id) return null;
  const mainImage = product.mainImage || (Array.isArray(product.images) ? product.images.find((image) => image?.isMain) || product.images[0] : null) || null;
  return {
    id,
    _id: id,
    name: String(product.name || "Pieza guardada"),
    slug: String(product.slug || ""),
    category: String(product.category || "otro"),
    price: product.price === null || product.price === undefined ? null : Number(product.price),
    availability: String(product.availability || "en_stock"),
    mainImage,
    images: Array.isArray(product.images) ? product.images : [],
    work: product.work || null,
    contexto: String(product.contexto || "")
  };
}

function uniqueProducts(products) {
  const map = new Map();
  products.forEach((p¶»§q«^