// Checkout Yūgen: datos de entrega, pedido y pago manual por Yappy.
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { preview, apiGet, apiPost, clienteGet, clientePost, clienteUpload, setCustomerCsrfToken } from "../../api/client.js";
import { useCart } from "../../hooks/useCart.js";
import { writeCart } from "../../utils/cartStorage.js";
import BackLink from "../../components/layout/BackLink.jsx";
import ProductImage from "../../components/art/ProductImage.jsx";
import { formatPrice } from "../../utils/format.js";
import styles from "./Solicitud.module.css";
import RequestSteps from "../../components/ui/RequestSteps.jsx";

const ORDER_KEY = "yugen_checkout_order";
const EMPTY_DRAFT = { method: "pickup", recipient: "", phone: "", line1: "", city: "", province: "", postalCode: "", instructions: "" };

function readSavedOrder() {
  try { const value = window.sessionStorage.getItem(ORDER_KEY); return value ? JSON.parse(value) : null; } catch { return null; }
}

function mapDelivery(method) {
  return { pickup: "pickup", local_delivery: "local_delivery", national_shipping: "national_shipping" }[method];
}

export default function Solicitud() {
  const lines = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [checking, setChecking] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [sessionRetry, setSessionRetry] = useState(0);
  const [config, setConfig] = useState(null);
  const [review, setReview] = useState({ status: "loading", lines: [], error: "" });
  const [reviewRetry, setReviewRetry] = useState(0);
  const [draft, setDraft] = useState(() => {
    try { return { ...EMPTY_DRAFT, ...(JSON.parse(window.sessionStorage.getItem("yugen_checkout_draft") || "{}")) }; } catch { return EMPTY_DRAFT; }
  });
  const [order, setOrder] = useState(null);
  const [reference, setReference] = useState("");
  const [proof, setProof] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const linesKey = JSON.stringify(lines);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        const data = await clienteGet("/cuenta/me");
        if (!active) return;
        setCustomerCsrfToken(data.csrfToken);
        setDraft((current) => ({ ...current, recipient: current.recipient || data.name || "", phone: current.phone || data.phone || "" }));
        const orderId = location.state?.orderId || (!lines.length && readSavedOrder()?._id);
        if (orderId) {
          try {
            const recovered = await clienteGet(`/cuenta/pedidos/${encodeURIComponent(orderId)}`);
            if (active) { setOrder(recovered); window.sessionStorage.setItem(ORDER_KEY, JSON.stringify({ _id: recovered._id })); }
          } catch (failure) {
            if (active) setError(failure.message || "No pudimos recuperar ese pedido.");
          }
        }
        if (active) setChecking(false);
      } catch (failure) {
        if (!active) return;
        if (failure.status === 401) {
          setCustomerCsrfToken("");
          navigate("/cuenta/entrar", { replace: true, state: { from: { pathname: location.pathname, search: location.search, hash: location.hash }, message: "Inicia sesión para continuar con tu pedido." } });
        } else { setSessionError(failure.message || "No pudimos comprobar tu sesión."); setChecking(false); }
      }
    }
    if (preview) {
      setConfig({deliveryFees:{pickup:0},yappy:{configured:false}});
      setChecking(false);
      return;
    }
    loadSession();
    apiGet("/checkout/config").then((data) => { if (active) setConfig(data); }).catch(() => { if (active) setConfig({ deliveryFees: { pickup: 0 }, yappy: { configured: false } }); });
    return () => { active = false; };
  }, [navigate, location.pathname, location.search, location.hash, location.state?.orderId, sessionRetry]);

  useEffect(() => {
    let active = true;
    if (order || lines.length === 0) { setReview({ status: "ready", lines: [], error: "" }); return () => { active = false; }; }
    setReview({ status: "loading", lines: [], error: "" });
    apiPost("/carrito/resumen", { items: lines }).then((data) => { if (active) setReview({ status: "ready", lines: data.lines || [], error: "" }); }).catch((failure) => { if (active) setReview({ status: "error", lines: [], error: failure.message || "No pudimos revisar las piezas." }); });
    return () => { active = false; };
  }, [linesKey, reviewRetry, Boolean(order)]);

  function update(key, value) {
    setDraft((current) => {
      const next = { ...current, [key]: value };
      try { if (!preview) window.sessionStorage.setItem("yugen_checkout_draft", JSON.stringify(next)); } catch { /* El checkout conserva estado en memoria. */ }
      return next;
    });
  }

  async function createOrder(event) {
    event.preventDefault();
    if (preview) return;
    setSending(true); setError(""); setNotice("");
    try {
      const latest = await apiPost("/carrito/resumen", { items: lines });
      const available = (latest.lines || []).filter((line) => line.missing === false && line.price !== null);
      if (available.length !== lines.length) throw new Error("Revisa el carrito: todas las piezas deben tener precio y existencias antes de pagar.");
      const addressSnapshot = draft.method === "pickup" ? null : {
        recipient: draft.recipient.trim(), phone: draft.phone.trim(), line1: draft.line1.trim(), city: draft.city.trim(), province: draft.province.trim(), postalCode: draft.postalCode.trim(), country: "PA"
      };
      const created = await clientePost("/cuenta/pedidos", {
        items: available.map((line) => ({ productId: line.productId, quantity: line.quantity })),
        delivery: { method: mapDelivery(draft.method), addressSnapshot, instructions: draft.instructions.trim() }
      });
      setOrder(created);
      window.sessionStorage.setItem(ORDER_KEY, JSON.stringify({ _id: created._id }));
      writeCart([]);
      setNotice("Pedido creado. Revisa el nombre del destinatario antes de enviar el pago.");
    } catch (failure) {
      if (failure.status === 401) {
        setCustomerCsrfToken("");
        navigate("/cuenta/entrar", { replace: true, state: { from: { pathname: location.pathname, search: location.search, hash: location.hash }, message: "Tu sesión expiró. Vuelve a entrar para crear el pedido." } });
      } else setError(failure.message || "No pudimos crear el pedido.");
    } finally { setSending(false); }
  }

  async function submitPayment(event) {
    event.preventDefault();
    if (!proof && reference.trim().length < 2) { setError("Adjunta el comprobante o escribe la referencia de Yappy."); return; }
    if (!config?.yappy?.configured) { setError("Yūgen aún no configuró el destinatario de Yappy. No envíes el pago hasta que aparezcan los datos aquí."); return; }
    setSending(true); setError(""); setNotice("");
    try {
      const updated = await clienteUpload(`/cuenta/pedidos/${order._id}/pago`, { reference: reference.trim(), proof });
      setOrder(updated);
      window.sessionStorage.setItem(ORDER_KEY, JSON.stringify({ _id: updated._id }));
      setNotice("Recibimos tus datos de pago. El pedido queda en revisión hasta que Yūgen confirme el movimiento en su banco.");
    } catch (failure) {
      if (failure.status === 401) {
        setCustomerCsrfToken("");
        navigate("/cuenta/entrar", { replace: true, state: { from: { pathname: location.pathname, search: location.search, hash: location.hash }, message: "Tu sesión expiró. Vuelve a entrar para enviar el comprobante." } });
      } else setError(failure.message || "No pudimos enviar el comprobante.");
    } finally { setSending(false); }
  }

  if (checking) return <section className="cart-page"><p className="status status--loading" role="status">Comprobando tu cuenta…</p></section>;
  if (sessionError) return <section className="cart-page"><BackLink to="/carrito">Volver al carrito</BackLink><h1>No pudimos comprobar tu sesión</h1><p className="status status--error" role="alert">{sessionError}</p><button className="button" type="button" onClick={() => { setChecking(true); setSessionError(""); setSessionRetry((value) => value + 1); }}>Reintentar</button></section>;

  if (order) {
    const submitted = order.payment?.status === "proof_submitted" || order.payment?.status === "verified";
    return <section className="cart-page request-confirmation yugen-checkout">
      <RequestSteps active={submitted ? "confirmacion" : "pago"}/>
      <BackLink to="/cuenta">Mi cuenta</BackLink>
      <div className="request-confirmation__intro"><p className="micro">YŪGEN / PEDIDO</p><span className="request-confirmation__seal" aria-hidden="true">幽玄</span><p className="request-confirmation__eyebrow" role="status">{submitted ? "Comprobante recibido" : "Pedido creado · pago pendiente"}</p><h1>{submitted ? <>Tu pago está<br/><em>en revisión.</em></> : <>Completa el<br/><em>pago por Yappy.</em></>}</h1><p>{submitted ? "Verificaremos el movimiento directamente con el banco antes de confirmar el pedido." : "Envía el pago solo al destinatario que aparece aquí. La referencia o el comprobante no se consideran confirmación hasta la revisión manual."}</p></div>
      <div className="request-confirmation__code"><div><small>Número de pedido</small><strong>{order.code}</strong></div><span>Total del pedido · <strong>{formatPrice((order.totalCents || 0) / 100)}</strong></span></div>
      {!submitted ? <section className="request-confirmation__summary"><p className="micro">Destinatario Yappy</p>{config?.yappy?.configured ? <p><strong>{config.yappy.receiverName || ""}</strong>{config.yappy.receiverPhone ? <><br/>{config.yappy.receiverPhone}</> : null}</p> : <p className="status status--error">El destinatario de Yappy todavía no está configurado. No hagas el pago. Vuelve a esta página cuando Yūgen comparta los datos oficiales.</p>}<form className="cuenta-form" onSubmit={submitPayment}><label className="field">Referencia de Yappy (opcional si adjuntas comprobante)<input value={reference} maxLength="120" onChange={(event) => setReference(event.target.value)}/></label><label className="field">Comprobante (PDF, JPG, PNG o WebP · máximo 5 MB)<input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(event) => setProof(event.target.files?.[0] || null)}/></label><button className="button" type="submit" disabled={sending || !config?.yappy?.configured}>{sending ? "Enviando…" : "Enviar para verificación"}</button></form></section> : <section className="request-confirmation__next"><p className="micro">Siguiente paso</p><p>Yūgen revisará el comprobante y comprobará el ingreso en su banco. El estado se actualizará en tu cuenta.</p></section>}
      {notice ? <p className="status" role="status">{notice}</p> : null}{error ? <p className="status status--error" role="alert">{error}</p> : null}
      <div className="request-confirmation__actions"><Link className="button" to="/cuenta/pedidos">Ver mis pedidos</Link><Link className="text-link" to="/catalogo">Seguir explorando</Link></div>
    </section>;
  }

  if (lines.length === 0) return <section className="cart-page"><RequestSteps active="carrito"/><h1>Tu carrito está vacío</h1><Link className="button" to="/catalogo">Ver catálogo</Link></section>;
  const availableLines = review.lines.filter((line) => line.missing === false);
  const hasUnknownPrice = availableLines.some((line) => line.price === null);
  const itemTotal = availableLines.reduce((sum, line) => sum + (line.price || 0) * line.quantity, 0);
  const fee = config?.deliveryFees?.[draft.method];

  return <section className="cart-page yugen-checkout">
    <RequestSteps active="datos"/><BackLink to="/carrito">Volver al carrito</BackLink><p className="micro">Envío y datos</p><h1>¿Cómo recibes tu pedido?</h1>
    <div className={styles.layout}><section className={styles.review} aria-labelledby="checkout-summary-title"><header><p className="micro">Resumen</p><h2 id="checkout-summary-title">Piezas seleccionadas</h2></header>{review.status === "loading" ? <p className="status">Revisando precios y existencias…</p> : null}{review.status === "error" ? <p className="status status--error">{review.error}<button className="link-button" type="button" onClick={() => setReviewRetry((value) => value + 1)}>Reintentar</button></p> : null}<ul className={styles.items}>{review.lines.map((line) => <li key={line.productId}><div className={styles.image}><ProductImage image={line.mainImage} product={{ name: line.name, category: line.category, work: line.work ? { title: line.work } : null }}/></div><div><strong>{line.name || "Pieza del carrito"}</strong><small>{line.missing ? line.unavailableReason || "No disponible" : `${line.quantity} ${line.quantity === 1 ? "unidad" : "unidades"}`}</small></div><b>{line.price === null || line.missing ? "No disponible" : formatPrice(line.price * line.quantity)}</b></li>)}</ul><p>Subtotal de piezas: <strong>{formatPrice(itemTotal)}</strong></p><p>Entrega: <strong>{fee === undefined ? "Se requiere configuración" : formatPrice(fee / 100)}</strong></p><p>Total: <strong>{fee === undefined ? "Pendiente" : formatPrice(itemTotal + fee / 100)}</strong></p></section>
      <form className="cuenta-form" onSubmit={createOrder}><fieldset className={styles.deliveryOptions}><legend>Entrega</legend><label><input type="radio" name="delivery" value="pickup" checked={draft.method === "pickup"} onChange={() => update("method", "pickup")}/><span><strong>Retiro coordinado</strong><small>Sin costo. Yūgen te confirma el punto y horario.</small></span></label><label><input type="radio" name="delivery" value="local_delivery" disabled={config?.deliveryFees?.local_delivery === undefined} checked={draft.method === "local_delivery"} onChange={() => update("method", "local_delivery")}/><span><strong>Entrega local</strong><small>{config?.deliveryFees?.local_delivery === undefined ? "La tarifa se configurará antes de habilitarla." : formatPrice(config.deliveryFees.local_delivery / 100)}</small></span></label><label><input type="radio" name="delivery" value="national_shipping" disabled={config?.deliveryFees?.national_shipping === undefined} checked={draft.method === "national_shipping"} onChange={() => update("method", "national_shipping")}/><span><strong>Envío nacional</strong><small>{config?.deliveryFees?.national_shipping === undefined ? "La tarifa se configurará antes de habilitarla." : formatPrice(config.deliveryFees.national_shipping / 100)}</small></span></label></fieldset>
        {draft.method !== "pickup" ? <div className="admin-grid"><label className="field">Recibe<input required maxLength="160" value={draft.recipient} onChange={(event) => update("recipient", event.target.value)}/></label><label className="field">Teléfono<input required maxLength="40" value={draft.phone} onChange={(event) => update("phone", event.target.value)}/></label><label className="field">Dirección<input required maxLength="240" value={draft.line1} onChange={(event) => update("line1", event.target.value)}/></label><label className="field">Distrito / ciudad<input required maxLength="120" value={draft.city} onChange={(event) => update("city", event.target.value)}/></label><label className="field">Provincia<input required maxLength="120" value={draft.province} onChange={(event) => update("province", event.target.value)}/></label><label className="field">Código postal<input maxLength="30" value={draft.postalCode} onChange={(event) => update("postalCode", event.target.value)}/></label></div> : null}
        <label className="field">Indicaciones para la entrega<textarea rows="3" maxLength="1000" value={draft.instructions} onChange={(event) => update("instructions", event.target.value)}/></label>
        {preview ? <div className="panel note"><b>Fin del recorrido de prueba</b>El retiro es la única opción con tarifa definida. La vista pública no envía datos ni genera pedidos o cobros.<Link className="text-link" to="/carrito">Editar mi bolsa →</Link></div> : <><div className="request-confirmation__next"><p className="micro">Pago</p><p>Yūgen verificará cada transferencia por Yappy antes de preparar el envío.</p></div>
        {!config?.yappy?.configured ? <p className="status status--error">Entorno de prueba. El registro de pedidos y el pago por Yappy están desactivados.</p> : null}
        {error ? <p className="status status--error" role="alert">{error}</p> : null}<button className="button" type="submit" disabled={sending || !config?.yappy?.configured || review.status !== "ready" || availableLines.length !== lines.length || hasUnknownPrice || fee === undefined}>{sending ? "Creando pedido…" : "Continuar a pago"}</button></>}
      </form></div>
  </section>;
}
