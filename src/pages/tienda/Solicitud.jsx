// pages/tienda/Solicitud.jsx
// Formulario de solicitud. Requiere sesión de cliente. WhatsApp obligatorio, o correo si no hay WhatsApp.
import { useEffect, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { apiPost, clientePost, clienteGet, setCustomerCsrfToken } from "../../api/client.js";
import { useCart } from "../../hooks/useCart.js";
import { writeCart } from "../../utils/cartStorage.js";
import BackLink from "../../components/layout/BackLink.jsx";
import ProductImage from "../../components/art/ProductImage.jsx";
import { formatPrice } from "../../utils/format.js";
import styles from "./Solicitud.module.css";
import RequestSteps from "../../components/ui/RequestSteps.jsx";

const DRAFT_KEY = "yugen_solicitud_borrador";

export default function Solicitud() {
  const lines = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [checking, setChecking] = useState(true);
  const [draft, setDraft] = useState(() => {
    try {
      const stored = window.sessionStorage.getItem(DRAFT_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch (failure) {
      return {};
    }
  });
  const [useEmail, setUseEmail] = useState(() => draft.useEmail === true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sessionError, setSessionError] = useState("");
  const [sessionRetry, setSessionRetry] = useState(0);
  const [result, setResult] = useState(null);
  const [review, setReview] = useState({ status: "loading", lines: [], error: "" });
  const [reviewRetry, setReviewRetry] = useState(0);
  const linesKey = JSON.stringify(lines);

  // Previsualiza las piezas con los datos actuales que se revalidarán al enviar.
  useEffect(() => {
    let active = true;
    if (lines.length === 0) {
      setReview({ status: "ready", lines: [], error: "" });
      return undefined;
    }
    setReview((current) => ({ status: "loading", lines: current.lines, error: "" }));
    apiPost("/carrito/resumen", { items: lines })
      .then((data) => {
        if (active) setReview({ status: "ready", lines: data.lines || [], error: "" });
      })
      .catch((failure) => {
        if (active) setReview({ status: "error", lines: [], error: failure.message || "No pudimos revisar las piezas." });
      });
    return () => { active = false; };
  }, [linesKey, reviewRetry]);

  useEffect(() => {
    let active = true;
    clienteGet("/cuenta/me")
      .then((data) => { if (active === false) return; setCustomerCsrfToken(data.csrfToken); setSessionError(""); setChecking(false); })
      .catch((failure) => {
        if (active === false) return;
        if (failure.status === 401) {
          setCustomerCsrfToken("");
          navigate("/cuenta/entrar", {
            replace: true,
            state: { from: { pathname: location.pathname, search: location.search, hash: location.hash }, message: "Inicia sesión para enviar tu solicitud." }
          });
        } else {
          setSessionError(failure.message || "No pudimos comprobar tu sesión.");
          setChecking(false);
        }
      });
    return () => { active = false; };
  }, [navigate, location.pathname, location.search, location.hash, sessionRetry]);

  // Conserva los datos no sensibles del formulario durante esta sesión del navegador.
  function handleDraftChange(event) {
    const data = new FormData(event.currentTarget);
    const next = {
      whatsapp: String(data.get("whatsapp") || draft.whatsapp || ""),
      useEmail: data.get("useEmail") === "on",
      contactEmail: String(data.get("contactEmail") || draft.contactEmail || ""),
      deliveryMethod: String(data.get("deliveryMethod") || draft.deliveryMethod || "retiro"),
      comment: String(data.get("comment") || "")
    };
    setDraft(next);
    try {
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    } catch (failure) {
      // El formulario continúa funcionando aunque el almacenamiento temporal no esté disponible.
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSending(true);
    setError("");
    try {
      const latestCart = await apiPost("/carrito/resumen", { items: lines });
      const currentLines = latestCart.lines || [];
      setReview({ status: "ready", lines: currentLines, error: "" });
      const availableLines = currentLines.filter((line) => line.missing === false);
      if (availableLines.length === 0) {
        setError("No hay piezas disponibles para incluir en la solicitud. Vuelve al carrito para revisar el catálogo.");
        return;
      }
      const response = await clientePost("/solicitudes", {
        items: availableLines.map((line) => ({ productId: line.productId, quantity: line.quantity })),
        deliveryMethod: data.get("deliveryMethod"),
        whatsapp: String(data.get("whatsapp") || ""),
        useEmailOnly: useEmail,
        contactEmail: String(data.get("contactEmail") || ""),
        comment: String(data.get("comment") || "")
      });
      writeCart([]);
      window.sessionStorage.removeItem(DRAFT_KEY);
      let requestDetail = null;
      try { requestDetail = await clienteGet(`/cuenta/solicitudes/${encodeURIComponent(response.code)}`); } catch { /* La confirmación conserva el código aunque el detalle tarde en estar disponible. */ }
      setResult({ ...response, request: requestDetail });
    } catch (failure) {
      if (failure.status === 401) {
        setCustomerCsrfToken("");
        navigate("/cuenta/entrar", {
          replace: true,
          state: { from: { pathname: location.pathname, search: location.search, hash: location.hash }, message: "Tu sesión ya no está activa. Inicia sesión para enviar la solicitud." }
        });
      } else setError(failure.message || "No pudimos enviar tu solicitud.");
    } finally {
      setSending(false);
    }
  }

  if (checking) return <section className="cart-page"><p className="status status--loading" role="status">Comprobando tu sesión…</p></section>;

  if (sessionError) return <section className="cart-page"><BackLink to="/carrito">Volver al carrito</BackLink><h1>No pudimos comprobar tu sesión</h1><p className="status status--error" role="alert">{sessionError}</p><button className="button" type="button" onClick={() => { setChecking(true); setSessionError(""); setSessionRetry((value) => value + 1); }}>Reintentar</button></section>;

  if (result !== null) {
    const request = result.request;
    const total = request?.items?.reduce((sum, item) => sum + (item.price === null ? 0 : item.price * item.quantity), 0) || 0;
    const delivery = { retiro: "Retiro personal", entrega_personal: "Entrega personal", envio_nacional: "Envío nacional en Panamá" };
    return (
      <section className="cart-page request-confirmation">
        <RequestSteps active="confirmacion" />
        <div className="request-confirmation__intro"><p className="micro">YUGEN / CONFIRMACIÓN DE RECEPCIÓN</p><span className="request-confirmation__seal" aria-hidden="true">幽玄</span><p className="request-confirmation__eyebrow" role="status">Solicitud recibida correctamente</p><h1>Tu solicitud<br/><em>ya está con nosotros.</em></h1><p>Recibimos tu solicitud y quedó registrada para revisión. Aún no representa un pago ni una confirmación de entrega; nos pondremos en contacto contigo para coordinar los siguientes pasos.</p></div>
        <div className="request-confirmation__code"><div><small>Código de seguimiento</small><strong>{result.code}</strong></div><span>Conserva este código para consultar tu solicitud.</span></div>
        {request ? <section className="request-confirmation__summary"><header><div><p className="micro">Piezas incluidas</p><h2>Lo que nos compartiste.</h2></div><span>{request.items.length} {request.items.length === 1 ? "pieza" : "piezas"}</span></header><ul>{request.items.map((item, index) => <li key={`${item.name}-${index}`}><div className="request-confirmation__image">{item.image?.url ? <ProductImage image={item.image} product={{ name: item.name }} /> : <span aria-hidden="true">幽玄</span>}</div><div><strong>{item.name}</strong><small>{item.quantity} {item.quantity === 1 ? "unidad" : "unidades"}</small></div><b>{item.price === null ? "A consultar" : formatPrice(item.price * item.quantity)}</b></li>)}</ul><div className="request-confirmation__total"><span>Total de piezas con precio</span><strong>{formatPrice(total)}</strong></div><div className="request-confirmation__delivery"><span>Forma de entrega indicada</span><strong>{delivery[request.deliveryMethod] || request.deliveryMethod}</strong></div></section> : <p className="status">Tu resumen estará disponible desde el seguimiento de la cuenta.</p>}
        <section className="request-confirmation__next"><p className="micro">Qué sigue</p><ol><li><span>01</span><div><strong>Revisaremos tu solicitud.</strong><p>Comprobaremos las piezas y la disponibilidad.</p></div></li><li><span>02</span><div><strong>Te contactaremos.</strong><p>Coordinaremos contigo el pago y la entrega.</p></div></li><li><span>03</span><div><strong>Podrás seguir el estado.</strong><p>Tu cuenta conserva el código y los cambios de la solicitud.</p></div></li></ol></section>
        <div className="request-confirmation__actions"><Link className="button" to={`/cuenta/solicitudes/${result.code}`}>Ver seguimiento</Link><Link className="text-link" to="/catalogo">Seguir explorando</Link></div>
      </section>
    );
  }

  if (lines.length === 0) {
    return (
      <section className="cart-page">
        <RequestSteps active="carrito" />
        <h1>Solicitud</h1>
        <p className="status">Tu carrito está vacío.</p>
        <Link className="button" to="/catalogo">Ver catálogo</Link>
      </section>
    );
  }

  return (
    <section className="cart-page">
      <RequestSteps active="datos" />
      <BackLink to="/carrito">Volver al carrito</BackLink>
      <p className="micro">Carrito / Datos</p>
      <h1>Solicitud</h1>
      <div className={styles.layout}>
      <section className={styles.review} aria-labelledby="request-review-title">
        <header><p className="micro">Antes de continuar</p><h2 id="request-review-title">Piezas incluidas</h2></header>
        {review.status === "loading" ? <p className="status status--loading" role="status">Comprobando piezas y precios…</p> : null}
        {review.status === "error" ? <div role="alert"><p className="status status--error">{review.error}</p><button className="btn-ghost" type="button" onClick={() => setReviewRetry((current) => current + 1)}>Reintentar revisión</button></div> : null}
        {review.status === "ready" && review.lines.length > 0 ? (
          <>
            <ul className={styles.items}>
              {review.lines.map((line) => (
                <li key={line.productId}>
                  <div className={styles.image}><ProductImage image={line.mainImage} product={{ name: line.name, category: line.category, work: line.work ? { title: line.work } : null }}/></div>
                  <div><strong>{line.name || "Pieza del carrito"}</strong><small>{line.missing ? "No disponible; no se enviará" : `${line.quantity} ${line.quantity === 1 ? "unidad" : "unidades"} · ${line.price === null ? "A consultar" : formatPrice(line.price)}`}</small></div>
                  <b>{line.missing ? "No disponible" : line.price === null ? "A consultar" : formatPrice(line.price * line.quantity)}</b>
                </li>
              ))}
            </ul>
            <p>Total de piezas disponibles con precio: <strong>{formatPrice(review.lines.reduce((sum, line) => sum + (line.missing === false && line.price !== null ? line.price * line.quantity : 0), 0))}</strong></p>
          </>
        ) : null}
        {review.status === "ready" && review.lines.length === 0 ? <p className="status">No hay piezas en el carrito.</p> : null}
        <p>No pagas nada ahora. Yugen vuelve a comprobar la disponibilidad al recibir la solicitud.</p>
      </section>
      <form className="cuenta-form" onSubmit={handleSubmit} onChange={handleDraftChange}>
        <label className="field">
          Número de WhatsApp (8 dígitos, con o sin 507)
          <input name="whatsapp" inputMode="tel" disabled={useEmail} required={useEmail === false} autoComplete="tel" defaultValue={draft.whatsapp || ""} />
        </label>
        <label className="field field--check">
          <input name="useEmail" type="checkbox" checked={useEmail} onChange={(event) => setUseEmail(event.target.checked)} />
          No tengo WhatsApp: usaré otro correo para coordinar.
        </label>
        {useEmail ? (
          <label className="field">
            Correo de contacto
            <input name="contactEmail" type="email" required autoComplete="email" maxLength="254" defaultValue={draft.contactEmail || ""} />
          </label>
        ) : null}
        <fieldset className={styles.deliveryOptions}>
          <legend>Forma de entrega</legend>
          <label><input type="radio" name="deliveryMethod" value="retiro" required defaultChecked={draft.deliveryMethod === "retiro" || draft.deliveryMethod === undefined || draft.deliveryMethod === ""}/><span><strong>Retiro personal</strong><small>Coordinamos el punto contigo.</small></span></label>
          <label><input type="radio" name="deliveryMethod" value="entrega_personal" required defaultChecked={draft.deliveryMethod === "entrega_personal"}/><span><strong>Entrega personal</strong><small>Confirmamos lugar y horario.</small></span></label>
          <label><input type="radio" name="deliveryMethod" value="envio_nacional" required defaultChecked={draft.deliveryMethod === "envio_nacional"}/><span><strong>Envío nacional</strong><small>Coordinamos cobertura y costo.</small></span></label>
        </fieldset>
        <label className="field">
          Comentario (opcional, máximo 500 caracteres)
          <textarea name="comment" rows="3" maxLength="500" defaultValue={draft.comment || ""} />
        </label>
        <div className="form-foot">
          <button className="button" type="submit" disabled={sending || review.status !== "ready" || review.lines.every((line) => line.missing !== false)}>{sending ? "Enviando…" : "Enviar solicitud"}</button>
        </div>
        <p className="status status--error" role="alert">{error}</p>
      </form>
      </div>
    </section>
  );
}
