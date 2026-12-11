// components/admin/AdminRequests.jsx
// Bandeja de solicitudes con filtros, detalle, cambios de estado, notas internas y enlaces de contacto.
import { useEffect, useState } from "react";
import { apiDelete, apiGet, apiPost } from "../../api/client.js";
import { useApi } from "../../hooks/useApi.js";
import { formatPrice } from "../../utils/format.js";
import DataState from "../DataState.jsx";

const STATUS_LABEL = {
  nueva: "Nueva", aprobada: "Aprobada", en_proceso: "En proceso",
  completada: "Completada", rechazada: "Rechazada", cancelada: "Cancelada"
};
const DELIVERY_LABEL = { retiro: "Retiro", entrega_personal: "Entrega personal", envio_nacional: "EnvÃ­o nacional" };

export default function AdminRequests() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const params = new URLSearchParams();
  if (status !== "") params.set("status", status);
  if (query !== "") params.set("q", query);
  const list = useApi("/admin/solicitudes?" + params.toString());

  useEffect(() => {
    if (list.status === "ready" && selected !== null
      && list.data.items.some((item) => item._id === selected) === false) {
      setSelected(null);
    }
  }, [list.status, list.data, selected]);

  function handleSearch(event) {
    event.preventDefault();
    setQuery(search.trim());
  }

  return (
    <div className="admin-requests">
      <div className="admi¶»§q«^