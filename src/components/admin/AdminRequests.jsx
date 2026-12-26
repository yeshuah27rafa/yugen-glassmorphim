// components/admin/AdminRequests.jsx
// Bandeja de solicitudes con filtros, detalle, cambios de estado, notas internas y enlaces de contacto.
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiDelete, apiGet, apiPost } from "../../api/client.js";
import { useApi } from "../../hooks/useApi.js";
import { formatPrice } from "../../utils/format.js";
import DataState from "../DataState.jsx";
import ProductImage from "../art/ProductImage.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import styles from "./AdminRequests.module.css";

const STATUS_LABEL = {
  nueva: "Nueva", aprobada: "Aprobada", en_proceso: "En proceso",
  completada: "Completada", rechazada: "Rechazada", cancelada: "Cancelada"
};
const DELIVERY_LABEL = { retiro: "Retiro", entrega_personal: "Entrega personal", envio_nacional: "Envío nacional" };

export default function AdminRequests() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const selected = searchParams.get("id");
  const params = new URLSearchParams();
  if (query !== "") params.set("q", query);
  const list = useApi("/admin/solicitudes?" + params.toString());
  const filteredItems = useMemo(() => {
    if (list.status !== "ready") return [];
    const today = new Date().toDateString();
    return (list.data.items || []).filter((item) => {
      if (status === "") return true;
      if (status === "today") return item.status === "nueva" && new Date(item.createdAt).toDateString() === today;
      if (status === "active") return ["aprobada", "en_proceso"].includes(item.status);
      return item.status === status;
    });
  }, [list.status, list.data, status]);

  useEffect(() => {
    if (list.status === "ready" && selected !== null
      && list.data.items.some((item) => item._id === selected) === false) {
      setSearchParams((current) => { const next = new URLSearchParams(current); next.delete("id"); return next; }, { replace: true });
    }
  }, [list.status, list.data, selected, setSearchParams]);

  // Sincroniza filtros con la URL para que los indicadores abran la cola ya filtrada.
  function selectStatus(value) {
    setStatus(value);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (value === "") next.delete("status");
      else next.set("status", value);
      return next;
    }, { replace: true });
  }

  // Aplica la búsqueda y conserva la solicitud seleccionada en la URL.
  function handleSearch(event) {
    event.preventDefault();
    setQuery(search.trim());
  }

  function selectRequest(id) {
    const nextParams = new URLSearchParams(searchParams);
    if (id === null || id === "") nextParams.delete("id");
    else nextParams.set("id", id);
    setSearchParams(nextParams, { replace: true });
  }

  return (
    <div className="admin-requests">
      <div className="admin-filters">
        <div className={styles.statusTabs} role="group" aria-label="Filtrar solicitudes por estado">
          <button className={styles.statusButton} type="button" aria-pressed={status === ""} onClick={() => selectStatus("")}>Todas</button>
          <button className={styles.statusButton} type="button" aria-pressed={status === "today"} onClick={() => selectStatus("today")}>Hoy</button>
          <button className={styles.statusButton} type="button" aria-pressed={status === "active"} onClick={() => selectStatus("active")}>Aprobadas / en proceso</button>
          {Object.keys(STATUS_LABEL).map((key) => <button className={styles.statusButton} key={key} type="button" aria-pressed={status === key} onClick={() => selectStatus(key)}>{STATUS_LABEL[key]}</button>)}
        </div>
        <form className="field" role="search" onSubmit={handleSearch}>
          Buscar por código, nombre o correo
          <input value={search} onChange={(event) => setSearch(event.target.value)} />
        </form>
      </div>
      <div className="admin-split">
        <div>
          <DataState
            state={list.status === "ready" ? { status: "ready", data: filteredItems } : list}
            emptyText="No hay solicitudes con esos filtros."
            render={(items) => (
              <ul className="admin-list">
                {items.map((item) => (
                  <li key={item._id}>
                    <button type="button" className={selected === item._id ? "admin-list__item admin-list__item--on" : "admin-list__item"} onClick={() => selectRequest(item._id)}>
                      <strong>{item.code}</strong> · {item.contact.name} · {STATUS_LABEL[item.status]}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          />
        </div>
        <div>
          {selected === null ? <p className="status">Elige una solicitud para revisarla.</p> : <RequestDetail id={selected} onChanged={list.reload} onDeleted={() => selectRequest(null)} />}
        </div>
      </div>
    </div>
  );
}

function RequestDetail({ id, onChanged, onDeleted }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState("");
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setError("");
    apiGet(`/admin/solicitudes/${id}`)
      .then((data) => { if (active) setDetail(data); })
      .catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [id, version]);

  function refresh() {
    setVersion((current) => current + 1);
    onChanged();
  }

  async function changeStatus(to) {
    setBusy("estado");
    setError("");
    try {
      await apiPost(`/admin/solicitudes/${id}/estado`, { to });
      refresh();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy("");
    }
  }

  async function addNote(event) {
    event.preventDefault();
    setBusy("nota");
    setError("");
    try {
      await apiPost(`/admin/solicitudes/${id}/notas`, { text: note });
      setNote("");
      refresh();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy("");
    }
  }

  function deleteRequest() {
    setDeleteConfirmOpen(true);
  }

  async function confirmDeleteRequest() {
    setBusy("borrar");
    setError("");
    try {
      await apiDelete(`/admin/solicitudes/${id}`);
      setDeleteConfirmOpen(false);
      onChanged();
      onDeleted();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy("");
    }
  }

  async function markContacted() {
    setBusy("contactado");
    setError("");
    try {
      await apiPost(`/admin/solicitudes/${id}/contactado`, {});
      refresh();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy("");
    }
  }

  if (error !== "") return <p className="status status--error" role="alert">{error}</p>;
  if (detail === null) return <p className="status">Cargando solicitud…</p>;

  const request = detail.request;
  const total = request.items.reduce((sum, item) => (item.priceSnapshot === null ? sum : sum + item.priceSnapshot * item.quantity), 0);

  return (
    <div className="admin-detail">
      <h2>{request.code} · {STATUS_LABEL[request.status]}</h2>
      <p className="status">{request.contact.name} · {request.contact.email} · {request.contact.whatsapp ? `WhatsApp ${request.contact.whatsapp}` : "sin WhatsApp (usa correo)"}</p>
      <p className="status">Entrega: {DELIVERY_LABEL[request.deliveryMethod]}{request.contactedAt ? ` · contactado ${new Date(request.contactedAt).toLocaleString()}` : ""}</p>
      {request.comment ? <p>{request.comment}</p> : null}

      <ul className="admin-lines admin-request-items">
        {request.items.map((item, index) => (
          <li className="admin-request-item" key={`${item.product}-${index}`}>
            <div className="admin-request-item__image">
              <ProductImage image={item.imageSnapshot} product={{ name: item.nameSnapshot, category: "otro" }} />
            </div>
            <div className="admin-request-item__details">
              <strong>{item.nameSnapshot}</strong>
              <span>× {item.quantity} · {item.priceSnapshot === null ? "a consultar" : formatPrice(item.priceSnapshot)}</span>
            </div>
          </li>
        ))}
      </ul>
      <p><strong>Total con precio:</strong> {formatPrice(total)}</p>

      <div className="admin-actions">
        {detail.links.whatsapp ? <a className="button" href={detail.links.whatsapp} target="_blank" rel="noreferrer">Abrir WhatsApp</a> : null}
        <a className="btn-ghost" href={detail.links.email}>Escribir por correo</a>
        <button className="btn-ghost" type="button" onClick={markContacted} disabled={busy !== ""}>{busy === "contactado" ? "Guardando…" : "Marcar contactado"}</button>
        <button className="btn-ghost link-button--danger" type="button" onClick={deleteRequest} disabled={busy !== ""}>{busy === "borrar" ? "Borrando…" : "Borrar solicitud"}</button>
      </div>
      <p className="status">Plantilla sugerida: {detail.links.text}</p>

      <div className="admin-actions">
        {detail.allowedTransitions.map((to) => (
          <button key={to} className="btn-ghost" type="button" onClick={() => changeStatus(to)} disabled={busy !== ""}>{busy === "estado" ? "Actualizando…" : `Pasar a ${STATUS_LABEL[to]}`}</button>
        ))}
      </div>

      <form className="admin-stack" onSubmit={addNote}>
        <label className="field">
          Nota interna (solo administración)
          <textarea rows="2" maxLength="1000" value={note} onChange={(event) => setNote(event.target.value)} />
        </label>
        <button className="btn-ghost" type="submit" disabled={note.trim() === "" || busy !== ""}>{busy === "nota" ? "Guardando…" : "Guardar nota"}</button>
      </form>

      <h3>Notas internas</h3>
      <ul className="admin-lines">
        {request.adminNotes.map((entry, index) => (
          <li key={index}>{entry.text} <span className="status">({entry.by}, {new Date(entry.at).toLocaleString()})</span></li>
        ))}
      </ul>

      <h3>Historial de estados</h3>
      <ul className="admin-lines">
        {request.statusHistory.map((entry, index) => (
          <li key={index}>{entry.from ? `${STATUS_LABEL[entry.from]} a ` : ""}{STATUS_LABEL[entry.to]} · {new Date(entry.at).toLocaleString()} · {entry.by}</li>
        ))}
      </ul>
      <ConfirmDialog open={deleteConfirmOpen} title="Borrar solicitud" description={`La solicitud ${request.code} se eliminará de forma permanente. Esta acción no se puede deshacer.`} confirmLabel="Borrar solicitud" danger busy={busy === "borrar"} onConfirm={confirmDeleteRequest} onClose={() => setDeleteConfirmOpen(false)} />
    </div>
  );
}
