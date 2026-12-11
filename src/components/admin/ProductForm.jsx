// components/admin/ProductForm.jsx
// Formulario de alta y edici√≥n: datos, precio opcional, disponibilidad, im√°genes, caracter√≠sticas y ficha.
import { useEffect, useState } from "react";
import { apiPost, apiPut } from "../../api/client.js";

const MAX_IMAGES = 8;
const MAX_SPECS = 10;
const AVAILABILITY_CHOICES = [
  { value: "en_stock", label: "En stock" },
  { value: "pedido_exterior", label: "Pedido al exterior" },
  { value: "agotado", label: "Agotado" }
];

// Convierte la pieza de la API en un borrador editable. Una pieza nueva empieza con valores por defecto.
function toDraft(product) {
  if (product === null) {
    return {
      name: "", slug: "", category: "pin", work: "", price: "", stock: 0,
      availability: "en_stock", description: "", contexto: "", featured: false, recommended: false, featuredOrder: 0, recommendedOrder: 0,
      images: [{ url: "", alt: "", isMain: true }], specs: []
    };
  }
  return {
    name: product.name,
    slug: product.slug,
    category: product.category,
    work: product.work ? product.work._id : "",
    price: product.price === null ? "" : String(product.price),
    stock: product.stock,
    availability: product.availability,
    description: product.description || "",
    contexto: product.contexto || "",
    featured: product.featured === true,
    recommended: product.recommended === true || (product.recommended === undefined && product.featured === true),
    featuredOrder: Number.isInteger(product.featuredOrder) ? ∂ªßq´^