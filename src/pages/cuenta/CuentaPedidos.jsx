import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { clienteGet, clientePost, setCustomerCsrfToken } from "../../api/client.js";
import { formatPrice } from "../../utils/format.js";
import BackLink from "../../components/layout/BackLink.jsx";
import ProductImage from "../../components/art/ProductImage.jsx";

const ORDER_LABELS = { awaiting_payment: "Esperando pago", payment_review: "Pago en revisión", confirmed: "Confirmado", preparing: "En preparación", ready_for_pickup: "Listo para retiro", in_transit: "En tránsito", delivered: "Entregado", payment_rejected: "Pago no verificado", canceled: "Cancelado", refunded: "Reembolsado" };
const PAYMENT_LABELS = { pending: "Pendiente", proof_submitted: "Comprobante recibido", verified: "Verificado", rejected: "No verificado", refunded: "Reembolsado" };

export default function CuentaPedidos() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [state, setState] = useState({ status: "loading", orders: [], order: null, error: "" });
  const [retry, setRetry] = useState(0);
  const [actionError, setActionError] = useState("");
  const [cancelBusy, setCancelBusy] = useState(false);
  useEffect(() => {
    let active = true;
    async function load() {
      setState((current) => ({ ...current, status: "loading", error: "" }));
      try {
        const session = await clienteGet("/cuenta/me");
        setCustomerCsrfToken(session.csrfToken);
        if (id) {
          const order = await clienteGet(`/cuenta/pedidos/${encodeURIComponent(id)}`);
          if (active) setState({ status: "ready", orders: [], order, error: "" });
        } else {
          const data = await clienteGet("/cuenta/pedidos");
          if (active) setState({ status: "ready", orders: Array.isArray(data) ? data : [], order: null, error: "" });
        }
      } catch (error) {
        if (!active) return;
        if (error.status === 401) { setCustomerCsrfToken(""); navigate("/cuenta/entrar", { replace: true, state: { from: { pathname: location.pathname, search: location.search }, message: "Inicia sesión para consultar tus pedidos." } }); }
        else setState({ status: "error", orders: [], order: null, error: error.message || "No pudimos cargar tus pedidos." });
      }
    }
    load();
    return () => { active = false; };
  }, [id, location.pathname, location.search, navigate, retry]);

  async function cancelOrder() {
    if (!state.order || !window.confirm("¿Cancelar este pedido y liberar las unidades reservadas?")) return;
    setCancelBusy(true); setActionError("");
    try {
      const updated = await clientePost(`/cuenta/pedidos/${state.order._id}/cancelar`, {});
      setState((current) => ({ ...current, order: updated }));
    } catch (error) { setActionError(error.message || "No pudimos cancelar el pedido."); }
    finally { setCancelBusy(false); }
  }

  return <section className="account-page yugen-orders"><BackLink to="/cuenta">Mi cuenta</BackLink><p className="micro">YŪGEN / COLECCIONISTA</p><h1>{id ? "Detalle del pedido" : "Mis pedidos"}</h1>
    {state.status === "loading" ? <p className="status status--loading" role="status">Cargando…</p> : null}
    {state.status === "error" ? <div><p className="status status--error" role="alert">{state.error}</p><button className="btn-ghost" type="button" onClick={() => setRetry((value) => value + 1)}>Reintentar</button></div> : null}
    {state.status === "ready" && !id ? state.orders.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Pedido</th><th>Fecha</th><th>Estado</th><th>Pago</th><th>Total</th><th/></tr></thead><tbody>{state.orders.map((order) => <tr key={order._id}><td><Link className="link-button" to={`/cuenta/pedidos/${order._id}`}>{order.code}</Link></td><td>{new Date(order.createdAt).toLocaleDateString("es-PA")}</td><td>{ORDER_LABELS[order.status] || order.status}</td><td>{PAYMENT_LABELS[order.payment?.status] || order.payment?.status}</td><td>{formatPrice((order.totalCents || 0) / 100)}</td><td>{["pending", "rejected"].includes(order.payment?.status) ? <Link className="link-button" to="/solicitud" state={{ orderId: order._id }}>Completar pago</Link> : null}</td></tr>)}</tbody></table></div> : <div className="status"><p>Aún no tienes pedidos.</p><Link className="button" to="/catalogo">Explorar el catálogo</Link></div> : null}
    {state.status === "ready" && state.order ? <article className="yugen-orders__detail"><header><div><p className="micro">{ORDER_LABELS[state.order.status] || state.order.status}</p><h2>{state.order.code}</h2></div><p>Total <strong>{formatPrice((state.order.totalCents || 0) / 100)}</strong></p></header><p>Pago: <strong>{PAYMENT_LABELS[state.order.payment?.status] || state.order.payment?.status}</strong></p>{state.order.payment?.rejectionReason ? <p className="status status--error">{state.order.payment.rejectionReason}</p> : null}<ul className="yugen-orders__items">{state.order.items?.map((item, index) => <li key={`${item.product}-${index}`}><div><ProductImage image={item.imageSnapshot} product={{ name: item.nameSnapshot }}/></div><span><strong>{item.nameSnapshot}</strong><small>{item.quantity} × {formatPrice(item.unitPriceCents / 100)}</small></span><strong>{formatPrice(item.lineTotalCents / 100)}</strong></li>)}</ul><p>Entrega: {state.order.delivery?.method === "pickup" ? "Retiro coordinado" : state.order.delivery?.method === "local_delivery" ? "Entrega local" : "Envío nacional"}</p>{["pending", "rejected"].includes(state.order.payment?.status) ? <Link className="button" to="/solicitud" state={{ orderId: state.order._id }}>Continuar con Yappy</Link> : null}{["awaiting_payment", "payment_rejected"].includes(state.order.status) ? <button className="btn-ghost" type="button" disabled={cancelBusy} onClick={cancelOrder}>{cancelBusy ? "Cancelando…" : "Cancelar pedido"}</button> : null}{actionError ? <p className="status status--error" role="alert">{actionError}</p> : null}<div className="admin-ops__timeline"><h3>Historial del pedido</h3>{state.order.events?.map((event, index) => <p key={`${event.type}-${index}`}><strong>{event.type}</strong><span>{new Date(event.at).toLocaleString("es-PA")}</span></p>)}</div></article> : null}
  </section>;
}
