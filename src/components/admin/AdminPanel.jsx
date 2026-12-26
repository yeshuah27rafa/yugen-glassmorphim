// components/admin/AdminPanel.jsx
// Panel de piezas: lista, alta, edición y eliminación. Recarga los datos tras cada cambio.
import { useEffect, useRef, useState } from "react";
import { apiDelete } from "../../api/client.js";
import { useApi } from "../../hooks/useApi.js";
import DataState from "../DataState.jsx";
import ProductList from "./ProductList.jsx";
import ProductForm from "./ProductForm.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import { Drawer } from "../ui/primitives.jsx";

export default function AdminPanel({ email, onLogout, logoutError, initialProductSlug }) {
  const products = useApi("/admin/products");
  const works = useApi("/works");
  const categories = useApi("/admin/catalog/categories");
  const initialEditHandled = useRef(false);
  const [editing, setEditing] = useState(null); // null: lista; "new": alta; objeto: edición
  const [notice, setNotice] = useState({ kind: "", text: "" });
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);

  const sessionExpired = products.status === "error" && products.httpStatus === 401;

  useEffect(() => {
    if (initialEditHandled.current || initialProductSlug === "" || products.status !== "ready") return;
    const target = products.data.find((item) => item.slug === initialProductSlug);
    initialEditHandled.current = true;
    if (target) {
      setEditing(target);
      setNotice({ kind: "success", text: `Editando directamente: ${target.name}.` });
    } else {
      setNotice({ kind: "error", text: "No encontramos esa pieza en administración. Puedes localizarla en el listado." });
    }
  }, [initialProductSlug, products.status, products.data]);

  // Evita perder el borrador si se cierra el editor con cambios pendientes.
  function requestClose() {
    if (formDirty) setDiscardConfirmOpen(true);
    else setEditing(null);
  }

  function discardChanges() {
    setDiscardConfirmOpen(false);
    setEditing(null);
    setFormDirty(false);
  }

  function handleSaved() {
    setFormDirty(false);
    setEditing(null);
    setNotice({ kind: "success", text: "Cambios guardados." });
    products.reload();
  }

  function handleDelete(product) {
    setPendingDelete(product);
  }

  async function confirmDelete() {
    if (pendingDelete === null) return;
    setDeleteBusy(true);
    try {
      await apiDelete(`/admin/products/${pendingDelete._id}`);
      setNotice({ kind: "success", text: "Pieza eliminada." });
      setPendingDelete(null);
      products.reload();
    } catch (error) {
      setNotice({ kind: "error", text: error.message });
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="admin-panel">
      <header className="admin-panel__head">
        <div>
          <h1>Piezas</h1>
          <p className="status">Sesión: {email}</p>
        </div>
        <div className="admin-panel__actions">
          {editing === null ? (
            <button className="button" type="button" onClick={() => { setNotice({ kind: "", text: "" }); setFormDirty(false); setEditing("new"); }}>
              Nueva pieza
            </button>
          ) : null}
          <button className="btn-ghost" type="button" onClick={onLogout}>Cerrar sesión</button>
        </div>
      </header>

      {notice.text !== "" ? <p className={notice.kind === "error" ? "status status--error" : "status"} role={notice.kind === "error" ? "alert" : "status"}>{notice.text}</p> : null}
      {logoutError !== "" ? <p className="status status--error" role="alert">{logoutError}</p> : null}

      {sessionExpired ? (
        <div className="status status--error">
          Tu sesión expiró. <button className="link-button" type="button" onClick={onLogout}>Vuelve a iniciar sesión</button>
        </div>
      ) : editing === null ? (
        <DataState
          state={products}
          emptyText="Todavía no hay piezas. Crea la primera con «Nueva pieza»."
          render={(items) => (
            <ProductList
              products={items}
              categories={categories.status === "ready" ? categories.data : []}
              onEdit={(product) => { setNotice({ kind: "", text: "" }); setFormDirty(false); setEditing(product); }}
              onDelete={handleDelete}
            />
          )}
        />
      ) : (
        <Drawer open={editing !== null} title={editing === "new" ? "Nueva pieza" : `Editar: ${editing.name}`} description={formDirty ? "Hay cambios sin guardar. Guarda o descarta antes de salir." : "Edita la pieza y revisa la vista previa antes de guardar."} onClose={requestClose}>
          <ProductForm
            product={editing === "new" ? null : editing}
            worksState={works}
            categoriesState={categories}
            onSaved={handleSaved}
            onCancel={requestClose}
            onDirtyChange={setFormDirty}
          />
        </Drawer>
      )}
      <ConfirmDialog
        open={discardConfirmOpen}
        title="Descartar cambios"
        description="Hay cambios que todavía no se han guardado. Si sales ahora, se perderán."
        confirmLabel="Descartar cambios"
        danger
        onConfirm={discardChanges}
        onClose={() => setDiscardConfirmOpen(false)}
      />
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Eliminar pieza"
        description={pendingDelete ? `¿Eliminar "${pendingDelete.name}"? Esta acción no se puede deshacer.` : ""}
        confirmLabel="Eliminar pieza"
        danger
        busy={deleteBusy}
        onConfirm={confirmDelete}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}
