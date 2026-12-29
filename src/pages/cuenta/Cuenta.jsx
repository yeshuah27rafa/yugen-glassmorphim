// pages/cuenta/Cuenta.jsx
// Panel del cliente: datos, seguridad, privacidad y seguimiento de pedidos.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { clienteDelete, clienteGet, clientePost, clientePut, setCustomerCsrfToken } from "../../api/client.js";
import { writeCart } from "../../utils/cartStorage.js";
import BackLink from "../../components/layout/BackLink.jsx";
import { useWishlist } from "../../components/WishlistContext.jsx";
import ProductImage from "../../components/art/ProductImage.jsx";
import PasswordField from "../../components/cuenta/PasswordField.jsx";
import RequestPreviewDrawer from "../../components/cuenta/RequestPreviewDrawer.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { Tabs } from "../../components/ui/primitives.jsx";

// Traduce cada estado de solicitud sin agrupar etapas distintas del seguimiento.
const REQUEST_STATUS = {
  nueva: { label: "Pago pendiente", tone: "process" },
  contactado: { label: "Contactado", tone: "process" },
  aprobada: { label: "Aprobada", tone: "success" },
  en_proceso: { label: "En proceso", tone: "process" },
  completada: { label: "Completada", tone: "success" },
  rechazada: { label: "Rechazada", tone: "danger" },
  cancelada: { label: "Cancelada", tone: "danger" }
};

function getRequestStatus(status) {
  return REQUEST_STATUS[status] || { label: status || "Sin estado", tone: "process" };
}

export default function Cuenta() {
  const navigate = useNavigate();
  const wishlist = useWishlist();
  const [requests, setRequests] = useState([]);
  const [previewRequest, setPreviewRequest] = useState(null);
  const [previewExport, setPreviewExport] = useState("");
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [session, setSession] = useState({ status: "loading", name: "", email: "" });
  const [notice, setNotice] = useState({ kind: "", text: "" });
  const [sessionRetry, setSessionRetry] = useState(0);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [activeTab, setActiveTab] = useState("pedidos");

  useEffect(() => {
    let active = true;
    clienteGet("/cuenta/me")
      .then((data) => {
        if (active === false) return;
        setCustomerCsrfToken(data.csrfToken);
        setSession({ status: "in", name: data.name, email: data.email, error: "" });
        clienteGet("/cuenta/pedidos").then((result) => { if (active) setRequests((result || []).map((order) => ({ ...order, status: ({ awaiting_payment: "nueva", payment_review: "en_proceso", confirmed: "aprobada", preparing: "en_proceso", ready_for_pickup: "en_proceso", in_transit: "en_proceso", delivered: "completada", payment_rejected: "rechazada", canceled: "cancelada" }[order.status] || order.status), items: (order.items || []).map((item) => ({ ...item, name: item.nameSnapshot, image: item.imageSnapshot })) }))); }).catch(() => { if (active) setRequests([]); }).finally(() => { if (active) setRequestsLoading(false); });
      })
      .catch((failure) => {
        if (active === false) return;
        setCustomerCsrfToken("");
        if (failure.status === 401) { setSession({ status: "out", name: "", email: "", error: "" }); setRequestsLoading(false); }
        else setSession({ status: "error", name: "", email: "", error: failure.message || "No pudimos comprobar tu cuenta." });
      });
    return () => { active = false; };
  }, [sessionRetry]);

  function show(kind, text) {
    setNotice({ kind, text });
  }

  async function handleName(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      const response = await clientePut("/cuenta/perfil", { name: data.get("name") });
      setSession((current) => Object.assign({}, current, { name: response.name }));
      show("ok", "Tus datos se guardaron.");
    } catch (failure) {
      show("error", failure.message);
    }
  }

  async function handleEmail(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      const response = await clientePost("/cuenta/correo", { password: data.get("password"), newEmail: data.get("newEmail") });
      form.reset();
      show("ok", response.message);
    } catch (failure) {
      show("error", failure.message);
    }
  }

  async function handlePassword(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      const response = await clientePost("/cuenta/clave", { currentPassword: data.get("currentPassword"), newPassword: data.get("newPassword") });
      setCustomerCsrfToken(response.csrfToken);
      form.reset();
      show("ok", "Tu contraseña fue actualizada.");
    } catch (failure) {
      show("error", failure.message);
    }
  }

  function handleDeleteAccount(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setDeletePassword(String(data.get("password") || ""));
    setDeleteConfirmOpen(true);
  }

  async function confirmDeleteAccount() {
    setDeleteBusy(true);
    try {
      await clienteDelete("/cuenta/eliminar", { password: deletePassword });
      writeCart([]);
      setCustomerCsrfToken("");
      setDeleteConfirmOpen(false);
      setDeletePassword("");
      navigate("/");
    } catch (failure) {
      show("error", failure.message);
    } finally {
      setDeleteBusy(false);
    }
  }

  function downloadExport(content, type, filename) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function escapeExport(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function buildReadableExport(data) {
    const date = (value) => value ? new Date(value).toLocaleString("es-PA", { dateStyle: "medium", timeStyle: "short" }) : "No disponible";
    const status = (value) => ({
      nueva: "En revisión", contactado: "Contactado", aprobada: "Aprobada",
      rechazada: "Rechazada", cancelada: "Cancelada", completada: "Completada"
    }[value] || value || "Sin estado");
    const delivery = (value) => ({
      retiro: "Retiro", entrega_personal: "Entrega personal", envio_nacional: "Envío nacional"
    }[value] || value || "No especificado");
    const requestsHtml = (data.requests || []).length
      ? data.requests.map((request) => `
        <article class="request">
          <div class="request-head"><strong>${escapeExport(request.code)}</strong><span>${escapeExport(status(request.status))}</span></div>
          <p class="muted">${escapeExport(date(request.createdAt))} · ${escapeExport(delivery(request.deliveryMethod))}</p>
          <ul>${(request.items || []).map((item) => `<li>${escapeExport(item.name)} <span>× ${escapeExport(item.quantity)}</span></li>`).join("")}</ul>
        </article>`).join("")
      : '<p class="empty">Todavía no hay solicitudes registradas.</p>';
    const wishlistHtml = (data.wishlist || []).length
      ? `<ul class="wishlist">${data.wishlist.map((item) => `<li><strong>${escapeExport(item.name)}</strong><span>${escapeExport(item.category || "Pieza")}</span></li>`).join("")}</ul>`
      : '<p class="empty">Todavía no tienes Favoritos guardados.</p>';

    return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mi archivo personal · Yugen</title>
<style>
:root{color-scheme:dark;--bg:#100c13;--panel:#1a1420;--line:#39303d;--text:#eee5d5;--muted:#b5a9b5;--gold:#d9a441}
*{box-sizing:border-box}body{margin:0;padding:40px 20px;background:var(--bg);color:var(--text);font:15px/1.6 system-ui,sans-serif}
main{max-width:820px;margin:auto}.eyebrow{color:var(--gold);font:700 11px monospace;letter-spacing:.16em;text-transform:uppercase}
h1{font:600 clamp(34px,7vw,58px)/1.05 Georgia,serif;margin:12px 0}h2{font:600 25px Georgia,serif;margin:0 0 16px}
.intro{color:var(--muted);max-width:60ch;margin-bottom:34px}.panel{padding:24px;margin:18px 0;border:1px solid var(--line);background:var(--panel)}
dl{display:grid;grid-template-columns:150px 1fr;gap:9px;margin:0}dt{color:var(--muted)}dd{margin:0;overflow-wrap:anywhere}
.request{padding:16px 0;border-top:1px solid var(--line)}.request-head{display:flex;justify-content:space-between;gap:12px}.request-head span{color:var(--gold)}
.muted,.empty{color:var(--muted);font-size:13px}.request ul,.wishlist{padding-left:20px}.request li,.wishlist li{padding:4px 0}.request li span,.wishlist li span{color:var(--muted);margin-left:8px}
footer{margin-top:30px;color:var(--muted);font-size:12px}
@media(max-width:520px){body{padding:26px 14px}.panel{padding:17px}dl{grid-template-columns:1fr;gap:3px}dd{margin-bottom:9px}.request-head{align-items:flex-start;flex-direction:column;gap:2px}}
@media print{body{background:#fff;color:#171217;padding:0}.panel{background:#fff;border-color:#ddd}.muted,dt,.empty,footer{color:#555}.request-head span,.eyebrow{color:#7b5410}}
</style>
</head>
<body><main>
<p class="eyebrow">Yugen · Archivo personal</p><h1>Tu información, reunida.</h1>
<p class="intro">Esta copia contiene los datos disponibles de tu cuenta, tus solicitudes y tus Favoritos. Se generó en este dispositivo y puedes conservarla o imprimirla.</p>
<section class="panel"><p class="eyebrow">01 · Perfil</p><h2>Datos de cuenta</h2>
<dl><dt>Nombre</dt><dd>${escapeExport(data.profile?.name)}</dd><dt>Correo</dt><dd>${escapeExport(data.profile?.email)}</dd><dt>Cuenta creada</dt><dd>${escapeExport(date(data.profile?.createdAt))}</dd></dl></section>
<section class="panel"><p class="eyebrow">02 · Actividad</p><h2>Tus solicitudes</h2>${requestsHtml}</section>
<section class="panel"><p class="eyebrow">03 · Colección personal</p><h2>Favoritos</h2>${wishlistHtml}</section>
<footer>Yugen · Copia privada para uso personal. No incluye contraseñas ni tokens de sesión.</footer>
</main></body></html>`;
  }

  async function handleExport() {
    try {
      const response = await clienteGet("/cuenta/datos");
      setPreviewExport(buildReadableExport(response));
      show("ok", "Revisa tu informe antes de descargarlo.");
    } catch (failure) {
      show("error", failure.message);
    }
  }

  async function handleLogout() {
    try {
      await clientePost("/cuenta/salir");
    } catch (failure) {
      // Si la sesión ya no es válida en el servidor, se cierra igualmente en la interfaz.
    }
    // El carrito es del navegador: al cerrar sesión se vacía para no mostrarlo a la siguiente cuenta.
    writeCart([]);
    setCustomerCsrfToken("");
    navigate("/cuenta/entrar");
  }

  if (session.status === "loading") return <section className="cuenta-page"><p className="status status--loading" role="status">Comprobando tu cuenta…</p></section>;

  if (session.status === "error") {
    return <section className="cuenta-page"><BackLink to="/">Volver a la tienda</BackLink><h1>No pudimos conectar con tu cuenta</h1><p className="status status--error" role="alert">{session.error}</p><button className="button" type="button" onClick={() => { setSession({ status: "loading", name: "", email: "", error: "" }); setSessionRetry((value) => value + 1); }}>Reintentar</button></section>;
  }

  if (session.status === "out") {
    return (
      <section className="cuenta-page">
        <BackLink to="/">Volver a la tienda</BackLink>
        <h1>Tu cuenta</h1>
        <p className="status">Inicia sesión para ver tu cuenta.</p>
        <Link className="button" to="/cuenta/entrar">Entrar</Link>
      </section>
    );
  }

  return (
    <section className="cuenta-page cuenta-page--dashboard">
      <BackLink to="/">Volver a la tienda</BackLink>
      <header className="account-dashboard__head">
        <div className="account-dashboard__welcome">
          <p className="micro">Tu archivo personal · YUGEN / MEMBER</p>
          <h1>Hola, {session.name}.</h1>
          <p>{session.email}</p>
        </div>
        <div className="account-dashboard__head-mark" aria-hidden="true"><span>幽玄</span><small>ESPACIO<br/>PERSONAL</small></div>
      </header>
      {notice.text !== "" ? <p className={notice.kind === "error" ? "status status--error account-notice" : "status account-notice"} role={notice.kind === "error" ? "alert" : "status"}>{notice.text}</p> : null}

      <Tabs
        label="Secciones de tu cuenta"
        value={activeTab}
        onChange={setActiveTab}
        items={[
          { value: "pedidos", label: "Pedidos" },
          { value: "datos", label: "Datos" },
          { value: "seguridad", label: "Seguridad" },
          { value: "privacidad", label: "Privacidad" }
        ]}
      />
      {activeTab === "pedidos" ? <>
      <section className="account-overview" aria-label="Resumen de actividad">
        <div className="account-overview__intro"><p className="micro">Una vista de tu actividad</p><h2>Lo que has reunido<br/>y lo que sigue.</h2><p>Este espacio mantiene a mano tus pedidos, tus piezas guardadas y la información de tu cuenta.</p></div>
        <div className="account-overview__stats">
          <div><span>Pedidos registrados</span><strong>{requestsLoading ? "—" : String(requests.length).padStart(2, "0")}</strong></div>
          <div><span>Pagos pendientes</span><strong>{requestsLoading ? "—" : String(requests.filter((item) => ["nueva", "en_proceso"].includes(item.status)).length).padStart(2, "0")}</strong></div>
          <div><span>En Favoritos</span><strong>{String(wishlist.count).padStart(2, "0")}</strong></div>
        </div>
      </section>

      <section className="account-recent" aria-labelledby="account-recent-title">
        <div className="account-recent__head"><div><p className="micro">Actividad reciente</p><h2 id="account-recent-title">Tus últimos pedidos.</h2></div><Link className="text-link" to="/cuenta/pedidos">Ver historial</Link></div>
        {requestsLoading ? <p className="status status--loading">Cargando tu actividad…</p> : requests.length === 0 ? <div className="account-recent__empty"><div><strong>Aquí comenzará tu historial.</strong><p>Cuando envíes una solicitud, podrás consultar su evolución desde este espacio.</p></div><Link className="link-button" to="/catalogo">Explorar catálogo</Link></div> : (
          <div className="account-recent__list">{requests.slice(0, 3).map((request) => { const first = request.items?.[0]; return <article className="account-recent__item" key={request.code}>
            <Link className="account-recent__item-main" to={`/cuenta/pedidos/${encodeURIComponent(request._id)}`} aria-label={`Abrir seguimiento del pedido ${request.code}`}>
              <div className="account-recent__image">{first?.image?.url ? <ProductImage image={first.image} product={{ name: first.name }} /> : <span aria-hidden="true">幽玄</span>}</div>
              <div className="account-recent__copy"><small>{request.code} · {new Date(request.createdAt).toLocaleDateString("es-PA")}</small><strong>{first?.name || "Pedido"}{request.items?.length > 1 ? ` y ${request.items.length - 1} más` : ""}</strong><span>{request.items?.reduce((sum, item) => sum + Number(item.quantity || 1), 0) || 0} piezas</span></div>
              <span className={`request-status request-status--${getRequestStatus(request.status).tone}`}>{getRequestStatus(request.status).label}</span>
              <span className="account-recent__arrow" aria-hidden="true"></span>
            </Link>
            <button className="btn-ghost account-recent__preview" type="button" onClick={() => setPreviewRequest(request)} aria-label={`Previsualizar solicitud ${request.code}`}>Vista previa</button>
          </article>; })}</div>
        )}
      </section>
      {previewRequest ? <RequestPreviewDrawer request={previewRequest} onClose={() => setPreviewRequest(null)} returnLabel="Volver a Cuenta" /> : null}

      </> : null}
      <div className="account-dashboard__section-title" id="datos-cuenta">
        <p className="micro">{activeTab === "datos" ? "Tu información" : activeTab === "seguridad" ? "Protección de cuenta" : "Tus derechos"}</p>
        <h2>{activeTab === "datos" ? "Datos de cuenta." : activeTab === "seguridad" ? "Seguridad." : "Privacidad y control."}</h2>
        <p>{activeTab === "datos" ? "Mantén actualizados tus datos de contacto." : activeTab === "seguridad" ? "Gestiona el acceso a tu cuenta." : "Consulta y administra la información que conservamos."}</p>
      </div>
      <div className="account-dashboard__grid">
        {activeTab === "datos" ? <>{profile}        <section className="account-card account-card--email">
          <p className="micro">Correo</p>
          <h2>Cambiar correo</h2>
          <p className="status">Te enviaremos un enlace al correo nuevo. El cambio se aplica al confirmarlo.</p>
          <form className="cuenta-form" onSubmit={handleEmail}>
            <label className="field">Contraseña actual<PasswordField name="password" required autoComplete="current-password" /></label>
            <label className="field">Correo nuevo<input name="newEmail" type="email" required autoComplete="email" /></label>
            <div className="form-foot"><button className="button" type="submit">Enviar enlace</button></div>
          </form>
        </section>

</> : null}
        {activeTab === "seguridad" ?         <section className="account-card account-card--security">
          <p className="micro">Seguridad</p>
          <h2>Cambiar contraseña</h2>
          <form className="cuenta-form" onSubmit={handlePassword}>
            <label className="field">Contraseña actual<PasswordField name="currentPassword" required autoComplete="current-password" /></label>
            <label className="field">Contraseña nueva (mínimo 10 caracteres)<PasswordField name="newPassword" required minLength="10" maxLength="128" autoComplete="new-password" /></label>
            <div className="form-foot"><button className="button" type="submit">Actualizar contraseña</button></div>
          </form>
        </section>

 : null}
        {activeTab === "privacidad" ? <>{exportCard}        <section className="account-card account-card--danger">
          <p className="micro">Decisión irreversible</p>
          <h2>Eliminar mi cuenta</h2>
          <p className="status">Tu cuenta se borra y tus solicitudes quedan anonimizadas. Esta acción no se puede deshacer.</p>
          <form className="cuenta-form" onSubmit={handleDeleteAccount}>
            <label className="field">Contraseña actual<PasswordField name="password" required autoComplete="current-password" /></label>
            <div className="form-foot"><button className="btn-ghost link-button--danger" type="submit">Eliminar cuenta</button></div>
          </form>
        </section>
</> : null}
      </div>
      <ConfirmDialog
        open={deleteConfirmOpen}
        title="Eliminar tu cuenta"
        description="Tu cuenta se eliminará y tus solicitudes quedarán anonimizadas. Esta acción no se puede deshacer."
        confirmLabel="Eliminar cuenta"
        danger
        busy={deleteBusy}
        onConfirm={confirmDeleteAccount}
        onClose={() => { setDeleteConfirmOpen(false); setDeletePassword(""); }}
      />
      {previewExport !== "" ? (
        <div className="account-export-preview" role="dialog" aria-modal="true" aria-labelledby="account-export-preview-title">
          <section className="account-export-preview__panel">
            <header className="account-export-preview__head">
              <div><p className="micro">Tu archivo personal</p><h2 id="account-export-preview-title">Vista previa del informe</h2></div>
              <button className="btn-ghost" type="button" onClick={() => setPreviewExport("")} aria-label="Cerrar vista previa">Cerrar</button>
            </header>
            <iframe className="account-export-preview__frame" title="Vista previa de tu informe personal" srcDoc={previewExport} sandbox="" />
            <footer className="account-export-preview__actions">
              <button className="button" type="button" onClick={() => downloadExport(previewExport, "text/html;charset=utf-8", "mi-archivo-personal-yugen.html")}>Descargar informe</button>
              <button className="btn-ghost" type="button" onClick={() => setPreviewExport("")}>Volver a mi cuenta</button>
            </footer>
          </section>
        </div>
      ) : null}
      <div className="account-dashboard__logout"><button className="btn-ghost" type="button" onClick={handleLogout}>Cerrar sesión</button></div>
    </section>
  );
}
