// Bandeja editorial de mensajes: distingue el contacto general de las consultas sobre piezas.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiDelete, apiPost } from "../../api/client.js";
import { useApi } from "../../hooks/useApi.js";
import { useCatalogCategories } from "../CatalogContext.jsx";
import ProductImage from "../art/ProductImage.jsx";
import DataState from "../DataState.jsx";

export default function AdminMessages() {
  const messages = useApi("/admin/mensajes");
  const categories = useCatalogCategories();
  const categoryName = Object.fromEntries(categories.map((item) => [item.slug, item.name]));
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const items = messages.status === "ready" ? (messages.data.items || []) : [];
  const messageState = messages.status === "ready" ? { ...messages, data: items } : messages;
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return items.filter((item) => {
      const type = item.product || item.subjectType === "product" ? "product" : "general";
      const statusMatches = filter === "all" || filter === type || filter === item.status;
      const searchable = [item.name, item.email, item.message, item.product?.name, item.product?.work?.title].filter(Boolean).join(" ").toLocaleLowerCase();
      return status¶»§q«^