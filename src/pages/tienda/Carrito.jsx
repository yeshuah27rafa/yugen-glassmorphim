import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, X } from "lucide-react";
import { apiPost, preview } from "../../api/client.js";
import { removeFromCart, setCartQuantity } from "../../utils/cartStorage.js";
import RequestSteps from "../../components/ui/RequestSteps.jsx";
import { Art, ProductLink, Save, Stepper, Stock, money, useShop } from "../../components/Shop.jsx";

export default function Carrito() {
  const { lines, products, count } = useShop();
  const [review, setReview] = useState({});
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!lines.length) return;
    let active = true;
    apiPost("/carrito/resumen", {items:lines})
      .then(data => {if (active) setReview({lines, data:data.lines});})
      .catch(e => {if (active) setReview({lines,error:e.message});});
    return () => {active = false;};
  },[lines,retry]);
  const loading = lines !== review.lines;
  const invalid = loading || !review.data || review.data.some(p => p.missing || p.price == null);
  const subtotal = review.data?.reduce((sum,p) => sum + Math.round(p.price * 100) * p.quantity,0) / 100;
  return <>
    <RequestSteps active="carrito"/>
    <div className="wrap page bag">
      <div className="crumb">Carrito / Revisión de bolsa ({count})</div>
      <Link className="text-link" to="/catalogo"><ArrowLeft/> Continuar explorando el catálogo</Link>
      {!count ? <div className="panel empty"><h1>Tu bolsa está vacía</h1><Link className="btn ivory" to="/catalogo">Ver catálogo</Link></div> :
        <div className="bag-grid">
          <section><h1>Mi bolsa de compras // 買い物かご</h1><p>{count} {count === 1 ? "artículo seleccionado" : "artículos seleccionados"}</p>
            {lines.map(({productId,quantity}) => {
              const item = review.data?.find(l => l.productId === productId);
              const p = {...products.find(x => x._id === productId), ...item};
              return <article className="bag-row panel" key={productId}>
                {p.slug ? <ProductLink p={p} className="line-title"><span className="miniature"><Art p={p}/></span>
                  <span><b>{p.name}</b><small>{p.collection?.name}</small><small>{p.format}</small><Stock p={p}/></span></ProductLink> : <b>{loading ? "Verificando pieza…" : "Edición no disponible"}</b>}
                <Stepper name={p.name || "pieza"} value={quantity} max={Math.min(10,p.availableUnits || 0)} change={q => setCartQuantity(productId,q)}/>
                <b>{p.price != null ? money(p.price * quantity) + " USD" : "—"}</b>
                <div className="actions">{p.slug && <Save p={p} full/>}<button className="btn" onClick={() => removeFromCart(productId)}><X/> Eliminar</button></div>
                {!loading && item?.missing && <p role="alert">{item.unavailableReason}</p>}
              </article>;
            })}
          </section>
          <aside>
            <section className="panel summary"><h2>Resumen de compra // 要約</h2>
              {review.error && <div role="alert">{review.error} <button className="btn" onClick={() => {setReview({});setRetry(r => r+1);}}>Reintentar</button></div>}
              <p className="spread">Subtotal <b>{invalid ? "—" : money(subtotal) + " USD"}</b></p>
              <p className="spread">Entrega <span>Según el método elegido</span></p>
              <p className="spread" aria-live="polite">Total parcial <b>{loading ? "Verificando…" : invalid ? "Revisa tu bolsa" : money(subtotal) + " USD"}</b></p>
              {!invalid && (preview ? <Link className="btn gold" to="/solicitud">Revisar entrega de prueba →</Link> : <Link className="btn gold" to="/solicitud">Proceder al envío — {money(subtotal)} →</Link>)}
            </section>
            <section className="panel note">{preview ? "Catálogo de prueba. La bolsa se guarda en este navegador. No se generan pedidos ni cobros." : "Catálogo de prueba. Puedes revisar la entrega con tu cuenta. Los pedidos y cobros están desactivados."}<Link className="text-link" to="/contacto#entregas">Envíos y retiro →</Link></section>
          </aside>
        </div>}
    </div>
  </>;
}
