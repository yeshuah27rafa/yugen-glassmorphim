import { editorialContent } from "../utils/editorial.js";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Check, Eye, Heart, Minus, Plus, ShoppingCart, X } from "lucide-react";
import { useApi } from "../hooks/useApi.js";
import { useCart } from "../hooks/useCart.js";
import { addToCart, readCart } from "../utils/cartStorage.js";
import { useWishlist } from "./WishlistContext.jsx";
import ProductImage from "./art/ProductImage.jsx";

const ShopContext = createContext(null);
export const useShop = () => useContext(ShopContext);
export const money = value => value == null ? "Consultar" : "$" + Number(value).toFixed(2);
export const stock = p => p?.availability === "en_stock" && p.price != null ? Number(p.availableUnits) || 0 : 0;
export const productPath = p => "/producto/" + encodeURIComponent(p.slug);
export const kind = p => p.format?.split(" · ")[0] || p.category;
export const dimensions = p => p.format?.split(" · ")[1] || p.presentation || "";
export const groups = values => [...new Set(values.filter(Boolean))];

export function ShopProvider({ children, previewContent }) {
  const catalog = useApi("/products");
  const { data: content } = useApi("/content/home");
  const collectionState = useApi("/collections");
  const workState = useApi("/works");
  const collections = collectionState.data || [];
  const { data: categories } = useApi("/categories");
  const products = useMemo(() => (catalog.data || []).map(p => {
    const memberships = collections.filter(c => c.works?.includes(p.work?._id));
    return { ...p, collections: memberships, collection: memberships[0] };
  }).sort((a,b) =>
    Number(b.featured) - Number(a.featured) || a.featuredOrder - b.featuredOrder), [catalog.data, collectionState.data]);
  const lines = useCart();
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const total = lines.reduce((n, l) => n + (products.find(p => p._id === l.productId)?.price || 0) * l.quantity, 0);
  const [notice, notify] = useState(null);
  const [quick, show] = useState(null);
  const { pathname } = useLocation();
  useEffect(() => { show(null); notify(null); }, [pathname]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(null), 4800);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    window.addEventListener("yugen:catalog-updated", catalog.reload);
    return () => window.removeEventListener("yugen:catalog-updated", catalog.reload);
  }, [catalog.reload]);
  function add(p, qty = 1) {
    const result = addToCart(p._id, qty, stock(p));
    if (result.ok) show(null);
    notify(result.ok ? { text: p.name + " × " + qty, cart: true } : { text: result.message });
  }
  function addSelection(selection) {
    const inBag = new Set(readCart().map(l => l.productId));
    const eligible = selection.filter(p => stock(p) && !inBag.has(p._id));
    const added = eligible.filter(p => addToCart(p._id, 1, stock(p)).ok).length;
    notify({ text: added + " de " + eligible.length + " piezas nuevas añadidas." + (added < eligible.length ? " La bolsa está llena." : ""), cart: true });
  }
  return <ShopContext.Provider value={{ products, lines, count, total, add, addSelection, notify, show, catalog, content: previewContent || editorialContent(content || {}), categories: categories || [], collectionState, workState, collections }}>
    {children}
    {quick && <QuickView p={quick} close={() => show(null)} />}
    {notice && <aside className="toast panel" role="status">
      <button className="icon dismiss" aria-label="Cerrar aviso" onClick={() => notify(null)}><X/></button>
      {notice.cart && <b><Check/> Añadido a la bolsa</b>}<span>{notice.text}</span>
      {notice.cart && <Link className="btn" to="/carrito">Ver bolsa ({count}) · {money(total)}</Link>}
    </aside>}
  </ShopContext.Provider>;
}

export function LoadState({ children }) {
  const { catalog } = useShop();
  if (catalog.status === "loading") return <div className="loading-editions" role="status" aria-label="Cargando las ediciones"><i/><i/><i/></div>;
  if (catalog.status === "error") return <div className="empty" role="alert">{catalog.error}<button className="btn" onClick={catalog.reload}>Reintentar</button></div>;
  return children;
}

export function Art({ p, image = p.mainImage, eager = false }) {
  return <ProductImage product={p} image={image} eager={eager}/>;
}
export function Stock({ p }) {
  const n = stock(p);
  return <span className={n > 4 ? "available" : "amber"}>{n ? "Stock: " + n + (n === 1 ? " · Última" : "") : p.availability === "pedido_exterior" ? "Bajo pedido" : "Agotado"}</span>;
}
export function Stepper({ value, max, change, name }) {
  return <div className="stepper" role="group" aria-label={"Cantidad de " + name}>
    <button aria-label={"Restar una unidad de " + name} disabled={value <= 1} onClick={() => change(value - 1)}><Minus/></button>
    <output>{value}</output>
    <button aria-label={"Sumar una unidad de " + name} disabled={value >= max} onClick={() => change(value + 1)}><Plus/></button>
  </div>;
}
export function Save({ p, full = false }) {
  const { toggle, isSaved } = useWishlist();
  const { notify } = useShop();
  const saved = isSaved(p._id);
  return <button className="btn save" aria-pressed={saved} aria-label={(saved ? "Quitar de favoritos " : "Guardar en favoritos ") + p.name}
    onClick={async () => {
      const result = await toggle(p);
      notify({text: result.ok ? (saved ? "Quitada de tu lista de deseos" : "Guardada en tu lista de deseos") : result.message || "No se pudo guardar."});
    }}><Heart fill={saved ? "currentColor" : "none"}/>{saved ? "Guardada" : full ? "Guardar en favoritos" : "Guardar"}</button>;
}
export function Buy({ p, qty = 1, full = false, label }) {
  const { add, lines } = useShop();
  const inCart = lines.find(l => l.productId === p._id)?.quantity || 0;
  const limit = Math.min(10, stock(p));
  if (!limit) return <Link className="btn" to={"/contacto?pieza=" + encodeURIComponent(p.name)}>Consultar</Link>;
  if (inCart >= limit) return <Link className="btn" to="/carrito"><Check/> Ver bolsa</Link>;
  return <button className={"btn buy" + (full ? " gold" : "")} disabled={qty + inCart > limit} onClick={() => add(p, qty)}>
    <ShoppingCart/>{label || "Añadir a la bolsa"}{full && !label && " — " + money(qty * p.price) + " USD"}
  </button>;
}
export function ProductLink({ p, children, ...props }) {
  const { pathname, search } = useLocation();
  return <Link to={productPath(p)} state={{ origin: pathname + search }} {...props}>{children}</Link>;
}
export function Card({ p, hero = false, preview = false }) {
  const { show } = useShop();
  return <article className={"card panel" + (hero ? " hero-card" : "")}>
    <div className="mat">
      <ProductLink p={p} aria-label={"Ver " + p.name}><Art p={p} eager={hero}/>{p.images?.find(i => i.url !== p.mainImage?.url) && <span className="other-shot"><Art p={p} image={p.images.find(i => i.url !== p.mainImage?.url)}/></span>}</ProductLink>
      <button className="btn quick" aria-label={"Vista rápida de " + p.name} onClick={() => show(p)}><Eye/><span>Vista rápida</span></button>
    </div>
    <div className="card-body">
      <ProductLink p={p} className="card-name" title={p.name}>{p.name.replace("Mima Illusion Poster","Mima Illusion").replace("Violet Evergarden: Jardín","Violet: Jardín")}</ProductLink>
      <small>{hero ? p.work?.title : p.collection?.name || p.work?.title}</small>
      <b>{money(p.price)}{!hero && p.price != null && " USD"}</b>
      {hero ? <div className="tags"><span>{kind(p)}</span><span>{p.collection?.name || p.category}</span></div> :
        <small className="spread"><span>{kind(p)} · {dimensions(p).split(" × ")[0]}{dimensions(p).includes(" × ") && " mm"}</span><Stock p={p}/></small>}
      {!preview && <div className="actions"><Buy p={p}/><Save p={p}/></div>}
    </div>
  </article>;
}
export function Modal({ close, children, title, className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return <dialog className={"sheet panel " + className} ref={ref} aria-label={title} onCancel={close} onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div><button className="icon dismiss" aria-label="Cerrar" onClick={close}><X/></button>{children}</div>
  </dialog>;
}
function QuickView({ p, close }) {
  const { lines } = useShop();
  const [qty, setQty] = useState(1);
  const max = Math.min(stock(p), 10) - (lines.find(l => l.productId === p._id)?.quantity || 0);
  return <Modal close={close} title={"Vista rápida de " + p.name} className="peek">
    <div className="peek-art"><Art p={p} eager/></div>
    <div className="peek-info"><span className="micro">{p.work?.title || p.collection?.name}</span><h2>{p.name}</h2>
      <p>{p.format}</p><Stock p={p}/><b className="price">{money(p.price)}</b>
      {max > 0 && <Stepper name={p.name} value={qty} max={max} change={setQty}/>}
      <div className="actions"><Buy p={p} qty={qty}/><Save p={p}/></div>
      <ProductLink p={p} className="text-link">Ver ficha completa →</ProductLink>
    </div>
  </Modal>;
}
