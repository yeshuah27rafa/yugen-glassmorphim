// AdminCustomers: eliminación explícita con elección sobre el historial asociado.
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiDelete } from "../../api/client.js";
import { useApi } from "../../hooks/useApi.js";
import DataState from "../DataState.jsx";
import { Dialog } from "../ui/primitives.jsx";

export default function AdminCustomers() {
  const customers = useApi("/admin/clientes");
  const [searchParams] = useSearchParams();
  const filter = searchParams.get("filter") || "all";
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  // Permite elegir entre eliminar solicitudes o conservarlas anonimizadas.
  async function removeCustomer(deleteRequests) {
    if (deleteTarget === null) return;
    setBusy(true);
    setError("");
    try {
      await apiDelete(`/admin/clientes/${deleteTarget.id}?deleteRequests=${deleteRequests ? "true" : "false"}`);
      setDeleteTarget(null);
      await customers.reload();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {error !== "" ? <p className="status status--error" role="alert">{error}</p> : null}
      <DataState
        state={customers.status === "ready" ? { status: "ready", data: customers.data.items } : customers}
        emptyText={filter === "unverified" ? "No hay cuentas pendientes de verificación." : "Todavía no hay cuentas registradas."}
        render={(items) => {
          const visibleItems = filter === "unverified" ? items.filter((item) => item.verified === false) : items;
          if (visibleItems.length === 0) return <div className="empty"><p>{filter === "unverified" ? "No hay cuentas pendientes de verificación." : "Todavía no hay cuentas registradas."}</p></div>;
          return (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th scope="col">Nombre</th><th scope="col">Correo</th><th scope="col">Verificada</th><th scope="col">Solicitudes</th><th scope="col">Registro</th><th scope="col"><span className="sr-only">Acciones</span></th></tr></thead>
              <tbody>{visibleItems.map((item) => (
                <tr key={item.id}>
                  <td data-label="Nombre">{item.name}</td>
                  <td data-label="Correo">{item.email}</td>
                  <td data-label="Verificada">{item.verified ? "Sí" : "No"}</td>
                  <td data-label="Solicitudes">{item.requestCount}</td>
                  <td data-label="Registro">{new Date(item.createdAt).toLocaleDateString()}</td>
                  <td data-label="Acciones"><button className="link-button link-button--danger" type="button" disabled={busy} onClick={() => setDeleteTarget(item)}>Eliminar</button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          );
        }}
      />
      <Dialog open={deleteTarget !== null} title="Eliminar cuenta" description={deleteTarget ? `¿Eliminar la cuenta de ${deleteTarget.email}? Elige qué hacer con sus solicitudes.` : ""} onClose={() => setDeleteTarget(null)}>
        <div className="admin-actions">
          <button className="btn-ghost" type="button" onClick={() => removeCustomer(false)} disabled={busy}>{busy ? "Procesando…" : "Eliminar cuenta y anonimizar solicitudes"}</button>
          <button className="button button--danger" type="button" onClick={() => removeCustomer(true)} disabled={busy}>{busy ? "Procesando…" : "Eliminar cuenta y solicitudes"}</button>
          <button className="btn-ghost" type="button" onClick={() => setDeleteTarget(null)} disabled={busy}>Cancelar</button>
        </div>
      </Dialog>
    </>
  );
}
