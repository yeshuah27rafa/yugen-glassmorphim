import {money,label} from "./orderUtils.js";
import Orders from "./Orders.jsx";
import Reports from "./Reports.jsx";
import { coverUrl } from "../../utils/editorial.js";
import ContentStudio from "./ContentStudio.jsx";
import { GroupPreview, ImageChoices } from "./VisualPreview.jsx";
import SalesChart from "./SalesChart.jsx";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { apiDelete, apiGet, apiPost, apiPut } from "../../api/client.js";
import { useApi } from "../../hooks/useApi.js";
import DataState from "../DataState.jsx";

function Dashboard({ onNavigate }) {
  const state = useApi("/admin/dashboard");
  return <section className="admin-panel admin-ops" aria-labelledby="admin-ops-dashboard-title">
    <header className="admin-panel__head"><div><p className="micro">F.19 · Operación de Yūgen</p><h1 id="admin-ops-dashboard-title">Resumen del santuario</h1><p className="status">Pedidos, pagos en revisión e inventario que requieren atención.</p></div><button className="btn-ghost" type="button" onClick={state.reload}>Actualizar</button></header>
    {state.status === "loading" ? <p className="status status--loading" role="status">Cargando el resumen…</p> : state.status === "error" ? <p className="status status--error" role="alert">{state.error}</p> : <>
      {(() => { const data = state.data || {}; return <>
      {data.preview && <p className="status">Entorno de prueba · Los registros DEMO son simulaciones y se incluyen en los indicadores.</p>}
      <div className="dashboard-lead">
        <SalesChart onNavigate={onNavigate}/>
        <section className="tasks"><h2>Requieren atención</h2>
          {[
            ["Pagos para verificar",data.paymentReview,"pedidos",{status:"payment_review"}],
            ["Pedidos esperando pago",data.ordersAwaitingPayment,"pedidos",{status:"awaiting_payment"}],
            ["Piezas en nivel bajo",data.lowStock,"inventario",{stock:"low"}]
          ].map(([name,n,section,filters])=><button key={name} onClick={()=>onNavigate(section,filters)}>
            <b data-pending={n>0}>{String(n).padStart(2,"0")}</b><span>{name}</span><ArrowUpRight/></button>)}
          <div><button onClick={()=>onNavigate("proveedores")}>Proveedores activos <strong>{data.activeSuppliers}</strong></button>
          <button onClick={()=>onNavigate("clientes")}>Cuentas de clientes <strong>{data.customerCount}</strong></button></div>
        </section>
      </div>
      <div className="admin-ops__metrics historic">
        <button onClick={()=>onNavigate("reportes")}><span>Pagos verificados · histórico</span><strong>{money(data.sales?.total)}</strong>{data.sales?.count || 0} pedidos</button>
        {data.biggest && <button onClick={()=>onNavigate("pedidos",{id:data.biggest._id})}><span>Mayor pedido verificado</span><strong>{money(data.biggest.totalCents)}</strong>{data.biggest.code}</button>}
        {data.best && <button onClick={()=>onNavigate("reportes")}><span>Pieza más vendida</span><strong>{data.best.units} uds.</strong>{data.best.name}</button>}
      </div>
      <div className="admin-ops__section"><div><p className="micro">Actividad reciente</p><h2>Pedidos nuevos</h2></div>{data.recentOrders?.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Pedido</th><th>Cliente</th><th>Estado</th><th>Total</th><th>Fecha</th></tr></thead><tbody>{data.recentOrders.map((order) => <tr key={order._id}><td><button className="link-button" onClick={()=>onNavigate("pedidos",{id:order._id})}>{order.code}</button></td><td>{order.customerSnapshot?.name}</td><td>{label(order.status)}</td><td>{money(order.totalCents, order.currency)}</td><td>{new Date(order.createdAt).toLocaleDateString("es-PA")}</td></tr>)}</tbody></table></div> : <p className="status">Los pedidos aparecerán aquí cuando se registren.</p>}</div>
      </>; })()}
    </>}
  </section>;
}

function Inventory() {
  const products = useApi("/admin/inventory");
  const [low,setLow] = useState(()=>new URLSearchParams(location.search).get("stock")==="low");
  const inventory = low && products.data ? {...products,data:products.data.filter(p=>p.status!=="archived" && p.availableUnits<=p.inventory.reorderPoint)} : products;
  const movements = useApi("/admin/inventory/movements?limit=40");
  const [draft, setDraft] = useState({ productId: "", kind: "correction", direction: "in", quantity: "1", note: "" });
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setFeedback("");
    try { await apiPost("/admin/inventory/movements", { ...draft, quantity: Number(draft.quantity) }); setFeedback("Movimiento registrado."); setDraft((current) => ({ ...current, note: "" })); await Promise.all([products.reload(), movements.reload()]); }
    catch (error) { setFeedback(error.message || "No pudimos registrar el movimiento."); }
    finally { setBusy(false); }
  }
  return <section className="admin-panel admin-ops" aria-labelledby="admin-inventory-title">
    <header className="admin-panel__head"><div><p className="micro">F.21 · Existencias</p><h1 id="admin-inventory-title">Inventario</h1><p className="status">Cada entrada y salida queda asociada a una pieza y un motivo.</p></div><button className="btn-ghost" type="button" onClick={() => { products.reload(); movements.reload(); }}>Actualizar</button></header>
    <form className="admin-form admin-ops__movement" onSubmit={submit}><h2>Registrar movimiento</h2><div className="admin-grid"><label className="field">Pieza<select required value={draft.productId} onChange={(event) => setDraft({ ...draft, productId: event.target.value })}><option value="">Selecciona una pieza</option>{(products.data || []).map((product) => <option key={product._id} value={product._id}>{product.name} · {product.inventory?.onHand || 0} unidades</option>)}</select></label><label className="field">Tipo<select value={draft.kind} onChange={(event) => setDraft({ ...draft, kind: event.target.value })}><option value="opening_balance">Existencia inicial</option><option value="correction">Corrección de conteo</option><option value="damage">Daño o merma</option><option value="return_received">Devolución recibida</option></select></label><label className="field">Dirección<select value={draft.direction} onChange={(event) => setDraft({ ...draft, direction: event.target.value })}><option value="in">Entrada</option><option value="out">Salida</option></select></label><label className="field">Unidades<input type="number" min="1" max="100000" step="1" required value={draft.quantity} onChange={(event) => setDraft({ ...draft, quantity: event.target.value })}/></label><label className="field">Motivo<input required maxLength="1000" value={draft.note} onChange={(event) => setDraft({ ...draft, note: event.target.value })}/></label></div><div className="form-foot"><button className="button" disabled={busy}>{busy ? "Guardando…" : "Guardar movimiento"}</button>{feedback ? <span className="status" role="status">{feedback}</span> : null}</div></form>
    <div className="admin-ops__section"><h2>Existencias actuales</h2><label><input type="checkbox" checked={low} onChange={e=>setLow(e.target.checked)}/>Solo piezas en nivel bajo</label><DataState state={inventory} emptyText={low?"No hay piezas en nivel bajo.":"No hay piezas registradas."} render={(items) => <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Pieza</th><th>SKU</th><th>En mano</th><th>Reservado</th><th>Disponible</th><th>Estado</th></tr></thead><tbody>{items.map((product) => <tr key={product._id}><td><strong>{product.name}</strong></td><td>{product.sku || "—"}</td><td>{product.inventory?.onHand || 0}</td><td>{product.inventory?.reserved || 0}</td><td>{product.availableUnits}</td><td>{product.status}</td></tr>)}</tbody></table></div>} /></div>
    <div className="admin-ops__section"><h2>Movimientos recientes</h2><DataState state={movements} emptyText="Todavía no hay movimientos." render={(items) => <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Fecha</th><th>Pieza</th><th>Tipo</th><th>Físico</th><th>Reserva</th><th>Motivo</th></tr></thead><tbody>{items.map((item) => <tr key={item._id}><td>{new Date(item.createdAt).toLocaleString("es-PA")}</td><td>{item.product?.name || "Pieza eliminada"}</td><td>{item.kind}</td><td>{item.onHandDelta > 0 ? "+" : ""}{item.onHandDelta}</td><td>{item.reservedDelta}</td><td>{item.note || "—"}</td></tr>)}</tbody></table></div>} /></div>
  </section>;
}

function Customers({onNavigate}) {
  const customers = useApi("/admin/customers");
  const [selected, setSelected] = useState(()=>new URLSearchParams(location.search).get("id") || "");
  const [detail, setDetail] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    let active = true;
    if (!selected) { setDetail(null); return () => { active = false; }; }
    setDetail({ status: "loading" });
    apiGet(`/admin/customers/${selected}`).then((data) => { if (active) setDetail({ status: "ready", data }); }).catch((error) => { if (active) setDetail({ status: "error", error: error.message }); });
    return () => { active = false; };
  }, [selected]);
  async function updateStatus(customer) {
    setBusy(true); setFeedback("");
    try { const updated = await apiPut(`/admin/customers/${customer._id}`, { status: customer.status === "active" ? "disabled" : "active" }); await customers.reload(); setDetail(prev=>prev?.data?.customer._id===updated._id ? {...prev,data:{...prev.data,customer:updated}} : prev); setFeedback("Estado de cuenta actualizado."); }
    catch (error) { setFeedback(error.message || "No pudimos actualizar la cuenta."); }
    finally { setBusy(false); }
  }
  return <section className="admin-panel admin-ops" aria-labelledby="admin-customers-title"><header className="admin-panel__head"><div><p className="micro">F.23 · Comunidad</p><h1 id="admin-customers-title">Cuentas de clientes</h1><p className="status">Consulta perfiles, actividad de compra y estado de acceso.</p></div><button className="btn-ghost" type="button" onClick={customers.reload}>Actualizar</button></header>
    <div className="admin-ops__orders-layout"><div className="admin-table-wrap"><DataState state={customers} emptyText="Aún no hay cuentas de clientes." render={(items) => <table className="admin-table"><thead><tr><th>Cliente</th><th>Cuenta</th><th>Pedidos</th><th>Total comprado</th></tr></thead><tbody>{items.map((customer) => <tr key={customer._id} className={selected === customer._id ? "is-selected" : ""}><td><button className="link-button" type="button" onClick={() => { setSelected(customer._id); setFeedback(""); }}>{customer.name}</button><small className="admin-table__sub">{customer.email}</small></td><td>{label(customer.status)}</td><td>{customer.orderCount || 0}</td><td>{money(customer.spendCents || 0)}</td></tr>)}</tbody></table>} /></div>
    <aside className="admin-ops__order-detail">{detail?.status === "loading" ? <p className="status">Cargando cuenta…</p> : detail?.status === "error" ? <p className="status status--error">{detail.error}</p> : detail?.data ? <><p className="micro">Perfil de cliente</p><h2>{detail.data.customer.name}</h2><p>{detail.data.customer.email}<br/>{detail.data.customer.phone || "Sin teléfono"}</p><p>Cuenta: <strong>{label(detail.data.customer.status)}</strong><br/>Registro: {new Date(detail.data.customer.createdAt).toLocaleDateString("es-PA")}</p><button className="btn-ghost" type="button" disabled={busy} onClick={() => updateStatus(detail.data.customer)}>{detail.data.customer.status === "active" ? "Desactivar acceso" : "Reactivar acceso"}</button>{feedback ? <p className="status" role="status">{feedback}</p> : null}<h3>Historial de pedidos</h3>{detail.data.orders.length ? <ul className="admin-ops__order-lines">{detail.data.orders.map((order) => <li key={order._id}><span><button className="link-button" onClick={()=>onNavigate("pedidos",{id:order._id})}>{order.code} ↗</button><small className="admin-table__sub">{label(order.status)}</small></span><strong>{money(order.totalCents, order.currency)}</strong></li>)}</ul> : <p className="status">Todavía no tiene pedidos.</p>}</> : <><p className="micro">Perfil de cliente</p><h2>Selecciona una cuenta</h2><p>Consulta sus datos y el historial de compra.</p></>}</aside></div>
  </section>;
}

const EMPTY_SUPPLIER = { name: "", legalName: "", contactName: "", email: "", phone: "", country: "PA", website: "", sourcingType: "local_wholesale", status: "active", notes: "" };
function Suppliers() {
  const [revision,refresh] = useState(0);
  const suppliers = useApi("/admin/suppliers");
  const [draft, setDraft] = useState(EMPTY_SUPPLIER);
  const [editing, setEditing] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const active = useMemo(() => suppliers.data || [], [suppliers.data]);
  async function save(event) {
    event.preventDefault(); setBusy(true); setFeedback("");
    try { if (editing) await apiPut(`/admin/suppliers/${editing}`, draft); else await apiPost("/admin/suppliers", draft); setDraft(EMPTY_SUPPLIER); setEditing(""); setFeedback("Proveedor guardado."); await suppliers.reload(); refresh(n=>n+1); }
    catch (error) { setFeedback(error.message || "No pudimos guardar el proveedor."); }
    finally { setBusy(false); }
  }
  async function deactivate(id) {
    if (!window.confirm("¿Marcar este proveedor como inactivo?")) return;
    try { await apiDelete(`/admin/suppliers/${id}`); await suppliers.reload(); refresh(n=>n+1); } catch (error) { setFeedback(error.message || "No pudimos actualizar el proveedor."); }
  }
  return <><section className="admin-panel admin-ops" aria-labelledby="admin-suppliers-title"><header className="admin-panel__head"><div><p className="micro">F.25 · Abastecimiento</p><h1 id="admin-suppliers-title">Proveedores</h1><p className="status">Registra contactos y condiciones para compras mayoristas y abastecimiento local.</p></div><button className="btn-ghost" type="button" onClick={suppliers.reload}>Actualizar</button></header>
    <form className="admin-form" onSubmit={save}><h2>{editing ? "Editar proveedor" : "Registrar proveedor"}</h2><div className="admin-grid">{[["name", "Nombre comercial"], ["legalName", "Razón social"], ["contactName", "Persona de contacto"], ["email", "Correo"], ["phone", "Teléfono"], ["country", "País (ISO)"], ["website", "Sitio web"]].map(([key, label]) => <label className="field" key={key}>{label}<input value={draft[key] || ""} required={key === "name"} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}/></label>)}<label className="field">Tipo de abastecimiento<select value={draft.sourcingType} onChange={(event) => setDraft({ ...draft, sourcingType: event.target.value })}><option value="local_wholesale">Mayorista local</option><option value="international_wholesale">Mayorista internacional</option><option value="manufacturer">Fabricante</option><option value="consignment">Consignación</option><option value="other">Otro</option></select></label><label className="field">Estado<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}><option value="active">Activo</option><option value="under_review">En revisión</option><option value="inactive">Inactivo</option></select></label><label className="field">Notas<textarea rows="2" value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })}/></label></div><div className="form-foot"><button className="button" disabled={busy}>{busy ? "Guardando…" : editing ? "Guardar cambios" : "Guardar proveedor"}</button>{editing ? <button className="btn-ghost" type="button" onClick={() => { setEditing(""); setDraft(EMPTY_SUPPLIER); }}>Cancelar</button> : null}{feedback ? <span className="status" role="status">{feedback}</span> : null}</div></form>
    <div className="admin-ops__section"><h2>Directorio · {active.length}</h2><DataState state={suppliers} emptyText="Aún no hay proveedores registrados." render={(items) => <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Proveedor</th><th>Contacto</th><th>Tipo</th><th>Estado</th><th><span className="sr-only">Acciones</span></th></tr></thead><tbody>{items.map((supplier) => <tr key={supplier._id}><td><strong>{supplier.name}</strong><small className="admin-table__sub">{supplier.country}</small></td><td>{supplier.contactName || "—"}<small className="admin-table__sub">{supplier.email || supplier.phone}</small></td><td>{label(supplier.sourcingType)}</td><td>{label(supplier.status)}</td><td><button className="link-button" type="button" onClick={() => { window.scrollTo(0,0); setEditing(supplier._id); setDraft({ ...EMPTY_SUPPLIER, ...supplier, terms: supplier.terms || {} }); }}>Editar</button>{supplier.status === "active" ? <button className="link-button link-button--danger" type="button" onClick={() => deactivate(supplier._id)}>Desactivar</button> : null}</td></tr>)}</tbody></table></div>} /></div>
  </section><SupplierPurchasing key={revision}/></>;
}

function SupplierPurchasing() {
  const suppliers = useApi("/admin/suppliers?status=active");
  const products = useApi("/admin/products");
  const purchases = useApi("/admin/purchases");
  const [supplierId, setSupplierId] = useState("");
  const supplierProducts = useApi(supplierId ? `/admin/suppliers/${supplierId}/products` : "/admin/suppliers");
  const [linkDraft, setLinkDraft] = useState({ productId: "", unitCost: "", currency: "USD", minimumQuantity: "1", leadTimeDays: "" });
  const [purchaseProduct, setPurchaseProduct] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [receiveDraft, setReceiveDraft] = useState({});
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const selectedSupplier = (suppliers.data || []).find((supplier) => supplier._id === supplierId);
  const linkedProducts = (supplierProducts.data || []).filter((item) => item.supplier === supplierId || item.supplier?._id === supplierId);

  async function addProduct(event) {
    event.preventDefault(); setBusy(true); setFeedback("");
    try {
      await apiPost(`/admin/suppliers/${supplierId}/products`, { productId: linkDraft.productId, unitCostCents: Math.round(Number(linkDraft.unitCost) * 100), currency: linkDraft.currency, minimumQuantity: Number(linkDraft.minimumQuantity), leadTimeDays: linkDraft.leadTimeDays === "" ? null : Number(linkDraft.leadTimeDays) });
      setFeedback("Producto asociado y precio de proveedor actualizado."); setLinkDraft({ productId: "", unitCost: "", currency: "USD", minimumQuantity: "1", leadTimeDays: "" }); await supplierProducts.reload();
    } catch (error) { setFeedback(error.message || "No pudimos asociar el producto."); }
    finally { setBusy(false); }
  }
  async function createPurchase(event) {
    event.preventDefault(); setBusy(true); setFeedback("");
    const relation = linkedProducts.find((item) => item.product?._id === purchaseProduct);
    if (relation && Number(quantity)<relation.minimumQuantity) { setFeedback("Mínimo de compra: "+relation.minimumQuantity); setBusy(false); return; }
    if (!relation || !selectedSupplier) { setFeedback("Asocia una pieza activa a este proveedor primero."); setBusy(false); return; }
    try {
      await apiPost("/admin/purchases", { supplierId, items: [{ productId: relation.product._id, quantity: Number(quantity), unitCostCents: relation.unitCostCents }], status: "ordered" });
      setFeedback("Orden de compra registrada. Recibe las unidades desde el historial cuando lleguen."); setQuantity("1"); await purchases.reload();
    } catch (error) { setFeedback(error.message || "No pudimos crear la orden de compra."); }
    finally { setBusy(false); }
  }
  async function receivePurchase(event, purchase) {
    event.preventDefault(); setBusy(true); setFeedback("");
    const receivedQuantities = Object.fromEntries(purchase.items.map((item) => [String(item.product), Number(receiveDraft[`${purchase._id}:${item.product}`] || 0)]));
    try { await apiPost(`/admin/purchases/${purchase._id}/receive`, { receivedQuantities }); setReceiveDraft({}); setFeedback(`Recepción de ${purchase.code} guardada en inventario.`); await Promise.all([purchases.reload(), products.reload()]); }
    catch (error) { setFeedback(error.message || "No pudimos registrar la recepción."); }
    finally { setBusy(false); }
  }

  return <section className="admin-panel admin-ops admin-ops__section" aria-labelledby="supplier-purchasing-title"><header><p className="micro">F.25 · Abastecimiento y recepción</p><h2 id="supplier-purchasing-title">Productos, costos y compras</h2></header>
    <label className="field">Proveedor activo<select value={supplierId} onChange={(event) => { setLinkDraft({...linkDraft,productId:"",unitCost:""}); setPurchaseProduct(""); setSupplierId(event.target.value); setFeedback(""); }}><option value="">Selecciona un proveedor</option>{(suppliers.data || []).map((supplier) => <option key={supplier._id} value={supplier._id}>{supplier.name}</option>)}</select></label>
    {supplierId ? <><form className="admin-form" onSubmit={addProduct}><h3>Producto suministrado</h3><div className="admin-grid"><label className="field">Pieza<select required value={linkDraft.productId} onChange={(event) => setLinkDraft({ ...linkDraft, productId: event.target.value })}><option value="">Selecciona una pieza</option>{(products.data || []).map((product) => <option key={product._id} value={product._id}>{product.name} {product.sku ? `· ${product.sku}` : ""}</option>)}</select></label><label className="field">Costo unitario<input required type="number" min="0" step="0.01" value={linkDraft.unitCost} onChange={(event) => setLinkDraft({ ...linkDraft, unitCost: event.target.value })}/></label><label className="field">Moneda<select value={linkDraft.currency} onChange={(event) => setLinkDraft({ ...linkDraft, currency: event.target.value })}><option value="USD">USD</option><option value="PAB">PAB</option></select></label><label className="field">Mínimo de compra<input type="number" min="1" step="1" value={linkDraft.minimumQuantity} onChange={(event) => setLinkDraft({ ...linkDraft, minimumQuantity: event.target.value })}/></label><label className="field">Días de entrega<input type="number" min="0" step="1" value={linkDraft.leadTimeDays} onChange={(event) => setLinkDraft({ ...linkDraft, leadTimeDays: event.target.value })}/></label></div><button className="button" disabled={busy}>Guardar producto y costo</button></form>
      <div className="admin-table-wrap"><DataState state={supplierProducts} emptyText="Todavía no hay productos asociados a este proveedor." render={(items) => <table className="admin-table"><thead><tr><th>Pieza</th><th>Costo</th><th>Mínimo</th><th>Entrega</th></tr></thead><tbody>{items.map((item) => <tr key={item._id}><td>{item.product?.name || "Producto no disponible"}</td><td>{money(item.unitCostCents, item.currency)}</td><td>{item.minimumQuantity}</td><td>{item.leadTimeDays ?? "—"} días</td></tr>)}</tbody></table>} /></div>
      <form className="admin-form" onSubmit={createPurchase}><h3>Nueva orden de compra</h3><div className="admin-grid"><label className="field">Pieza asociada<select required value={purchaseProduct} onChange={(event) => setPurchaseProduct(event.target.value)}><option value="">Selecciona una pieza</option>{linkedProducts.filter((item) => item.active && item.product?.status !== "archived").map((item) => <option key={item._id} value={item.product?._id}>{item.product?.name} · {money(item.unitCostCents, item.currency)}</option>)}</select></label><label className="field">Unidades solicitadas<input required type="number" min="1" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)}/></label></div><button className="button" disabled={busy || !selectedSupplier}>Registrar compra solicitada</button></form></> : null}
    <div className="admin-ops__section"><h3>Órdenes de compra</h3><DataState state={purchases} emptyText="Todavía no hay compras registradas." render={(items) => <div className="admin-ops__purchase-list">{items.filter(p=>!supplierId||p.supplier?._id===supplierId).map((purchase) => <form className="admin-ops__purchase" key={purchase._id} onSubmit={(event) => receivePurchase(event, purchase)}><div><strong>{purchase.code}</strong><span>{purchase.supplier?.name || "Proveedor"} · {label(purchase.status)}</span></div><ul>{purchase.items.map((item) => { const pending = item.quantityOrdered - item.quantityReceived; const productName = (products.data || []).find((product) => product._id === String(item.product))?.name || item.nameSnapshot; return <li key={`${purchase._id}-${item.product}`}><span>{productName} · {money(item.unitCostCents*item.quantityOrdered,purchase.currency)} · recibidas {item.quantityReceived}/{item.quantityOrdered}</span>{pending > 0 && ["ordered", "partially_received"].includes(purchase.status) ? <label className="field">Llegaron<input type="number" min="0" max={pending} step="1" value={receiveDraft[`${purchase._id}:${item.product}`] ?? "0"} onChange={(event) => setReceiveDraft({ ...receiveDraft, [`${purchase._id}:${item.product}`]: event.target.value })}/></label> : null}</li>; })}</ul>{["ordered", "partially_received"].includes(purchase.status) ? <button className="btn-ghost" type="submit" disabled={busy}>Registrar recepción de mercancía</button> : null}</form>)}</div>} /></div>
    {feedback ? <p className="status" role="status">{feedback}</p> : null}
  </section>;
}

const EMPTY_COLLECTION = { works: [], name: "", slug: "", summary: "", description: "", coverUrl: "", coverAlt: "", status: "draft", order: 0, showOnHome: true };
function Collections() {
  const works = useApi("/admin/obras");
  const collections = useApi("/admin/collections");
  const [draft, setDraft] = useState(EMPTY_COLLECTION);
  const [editing, setEditing] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault(); setBusy(true); setFeedback("");
    try { if (editing) await apiPut(`/admin/collections/${editing}`, draft); else await apiPost("/admin/collections", draft); window.dispatchEvent(new Event("yugen:catalog-updated")); setEditing(""); setDraft(EMPTY_COLLECTION); setFeedback("Colección guardada."); await collections.reload(); }
    catch (error) { setFeedback(error.message || "No pudimos guardar la colección."); }
    finally { setBusy(false); }
  }
  async function remove(id) {
    if (!window.confirm("¿Eliminar esta colección?")) return;
    try { await apiDelete(`/admin/collections/${id}`); if(editing===id){setEditing("");setDraft(EMPTY_COLLECTION);} window.dispatchEvent(new Event("yugen:catalog-updated")); setFeedback("Colección eliminada. Sus obras se conservan."); await collections.reload(); } catch (error) { setFeedback(error.message || "No pudimos eliminar la colección."); }
  }
  return <section className="admin-panel admin-ops" aria-labelledby="admin-collections-title"><header className="admin-panel__head"><div><p className="micro">F.24 · Curaduría</p><h1 id="admin-collections-title">Colecciones</h1><p className="status">Selecciona obras completas. Sus piezas publicadas aparecerán en la colección.</p></div><button className="btn-ghost" type="button" onClick={collections.reload}>Actualizar</button></header>
    <form className="admin-form" onSubmit={save}><h2>{editing ? "Editar colección" : "Crear colección"}</h2><GroupPreview draft={draft} works={works.data || []}/><div className="admin-grid"><label className="field">Nombre<input required maxLength="160" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })}/></label><label className="field">Slug<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={draft.slug} onChange={(event) => setDraft({ ...draft, slug: event.target.value.toLowerCase() })}/></label><label className="field">Resumen<input maxLength="1000" value={draft.summary} onChange={(event) => setDraft({ ...draft, summary: event.target.value })}/></label><label className="field">Imagen de portada<input placeholder="Automática · /assets/… o https://…" value={draft.coverUrl} onChange={(event) => setDraft({ ...draft, coverUrl: event.target.value })}/></label><ImageChoices value={draft.coverUrl} onChange={coverUrl=>setDraft({...draft,coverUrl})}/><label className="field">Descripción<textarea rows="3" maxLength="8000" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })}/></label><label className="field">Estado<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}><option value="draft">Borrador</option><option value="published">Publicada</option><option value="archived">Archivada</option></select></label><label className="field">Orden<input type="number" min="0" step="1" value={draft.order} onChange={(event) => setDraft({ ...draft, order: Number(event.target.value) })}/></label><label className="field field--check"><input type="checkbox" checked={draft.showOnHome} onChange={(event) => setDraft({ ...draft, showOnHome: event.target.checked })}/>Mostrar en portada</label></div><fieldset className="work-picker"><legend>Obras incluidas · {draft.works.length}</legend>
      <DataState state={works} emptyText="Primero crea una obra." render={rows => rows.map(w =>
        <label key={w._id}><input type="checkbox" checked={draft.works.includes(w._id)} onChange={e=>setDraft({...draft,works:e.target.checked ? [...draft.works,w._id] : draft.works.filter(id=>id!==w._id)})}/>{w.title}</label>)}/>
      </fieldset><div className="form-foot"><button className="button" disabled={busy || works.status !== "ready"}>{busy ? "Guardando…" : editing ? "Guardar cambios" : "Crear colección"}</button>{editing ? <button className="btn-ghost" type="button" onClick={() => { setEditing(""); setDraft(EMPTY_COLLECTION); }}>Cancelar</button> : null}{feedback ? <span className="status" role="status">{feedback}</span> : null}</div></form>
    <div className="admin-ops__section"><h2>Archivo de colecciones</h2><DataState state={collections} emptyText="Todavía no hay colecciones." render={(items) => <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Colección</th><th>Contenido</th><th>Estado</th><th>Portada</th><th>Orden</th><th><span className="sr-only">Acciones</span></th></tr></thead><tbody>{items.map((item) => <tr key={item._id}><td><strong>{item.name}</strong><small className="admin-table__sub">{item.summary}</small></td><td>{item.works.length} obras<br/>{item.status==="published" ? <a href={"/colecciones/"+item.slug} target="_blank" rel="noreferrer">Ver colección ↗</a> : item.slug}</td><td>{label(item.status)}</td><td>{item.showOnHome ? "Visible" : "Oculta"}</td><td>{item.order}</td><td><button className="link-button" type="button" onClick={() => { window.scrollTo(0,0); setEditing(item._id); setDraft({ ...EMPTY_COLLECTION, ...item, coverUrl: coverUrl(item.slug,item.coverImage?.url || item.cover), coverAlt: item.coverImage?.alt || "" }); }}>Editar</button><button className="link-button link-button--danger" type="button" onClick={() => remove(item._id)}>Eliminar</button></td></tr>)}</tbody></table></div>} /></div>
  </section>;
}

export default function AdminOperations({ section, onNavigate }) {
  if (section === "resumen") return <Dashboard onNavigate={onNavigate}/>;
  if (section === "inventario") return <Inventory/>;
  if (section === "pedidos") return <Orders onNavigate={onNavigate}/>;
  if (section === "clientes") return <Customers onNavigate={onNavigate}/>;
  if (section === "proveedores") return <Suppliers/>;
  if (section === "colecciones") return <Collections/>;
  if (section === "reportes") return <Reports onNavigate={onNavigate}/>;
  if (section === "contenido") return <ContentStudio/>;
  return null;
}
