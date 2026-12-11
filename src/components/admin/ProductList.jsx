// Tabla de piezas del panel con bÃºsqueda, filtros dinÃ¡micos y acciones de ediciÃ³n/eliminaciÃ³n.
import { useMemo, useState } from "react";
import { availabilityLabel, categoryLabel, formatPrice } from "../../utils/format.js";

const AVAILABILITY = [
  { value: "", label: "Cualquier disponibilidad" },
  { value: "en_stock", label: "En stock" },
  { value: "pedido_exterior", label: "Pedido al exterior" },
  { value: "agotado", label: "Agotado" }
];

export default function ProductList({ products, categories = [], onEdit, onDelete }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [availability, setAvailability] = useState("");
  const labelBySlug = Object.fromEntries(categories.map((item) => [item.slug, item.name]));
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return products.filter((product) => {
      const matchesText = term === "" || [product.name, product.slug, product.work?.title]
        .some((value) => String(value || "").toLocaleLowerCase().includes(term));
      return matchesText && (category === "" || product.category === category)
        && (availability === "" || product.availability === availability);
    });
  }, [products, query, category, availability]);

  return (
    <section className="admin-products" aria-label="Inventario de piezas">
      <div className="admin-filters admin-products__filters">
        <label className="field">
          Buscar pieza u¶»§q«^