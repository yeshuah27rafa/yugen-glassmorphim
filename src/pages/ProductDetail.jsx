import { useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, Award, Package, Truck, ZoomIn } from "lucide-react";
import { Art, Buy, LoadState, Modal, Save, Stepper, money, stock, useShop } from "../components/Shop.jsx";

const mounts = ["Sin marco", "Negro archivo", "Madera natural"];
function Detail({ p }) {
  const { lines } = useShop();
  const { state } = useLocation();
  const [frame, setFrame] = useState(0);
  const [qty, setQty] = useState(1);
  const [view, setView] = useState(0);
  const [zoom, setZoom] = useState(false);
  const max = Math.min(stock(p),10) - (lines.find(l => l.productId === p._id)?.quantity || 0);
  const back = state?.origin?.startsWith("/obras/") || state?.origin?.startsWith("/colecciones") || state?.origin?.startsWith("/catalogo") ? state.origin : "/catalogo";
  const images = [p.mainImage,...(p.images || []).filter(i => i.url !== p.mainImage?.url)];
  const swipe = useRef(null);
  const framed = p.category === "obra";
  const modes = ["Plano general","Detalle",...(framed ? ["Enmarcado"] : []),...images.slice(1).map((_,i) => "Imagen " + (i+2))];
  const shot = i => images[Math.max(0,i - (framed ? 2 : 1))];
  const image = shot(view);
  function select(i) {
    setView(i);
    setFrame(framed && i === 2 ? frame || 1 : 0);
  }
  const contact = "/contacto?pieza=" + encodeURIComponent(p.name);
  return <>
    <div className="crumb"><Link to="/catalogo">Catálogo</Link> / {p.work && <><Link to={"/obras/" + p.work.slug}>{p.work.title}</Link> / </>}{p.name}</div>
    <Link className="btn back" to={back}><ArrowLeft/> Volver {back.startsWith("/colecciones") ? "a la colección" : back.startsWith("/obras") ? "a la obra" : "al catálogo"}</Link>
    <div className="detail">
      <div>
        <button className={"gallery panel mount-" + frame + (view === 1 ? " closeup" : "")} aria-label="Ampliar imagen" onClick={() => setZoom(true)}
          onTouchStart={e=>{ swipe.current=e.touches[0]; }}
          onTouchEnd={e=>{
            if (!swipe.current) return;
            const dx=e.changedTouches[0].clientX-swipe.current.clientX;
            const dy=e.changedTouches[0].clientY-swipe.current.clientY;
            if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)) select((view+(dx<0?1:-1)+modes.length)%modes.length);
            swipe.current=null;
          }}>
          <Art p={p} image={image} eager/><span className="btn"><ZoomIn/> Ampliar detalle</span>
        </button>
        <div className="thumbs">{modes.map((name,i) =>
          <button key={name} aria-pressed={view === i} onClick={() => select(i)}>
            <div className={"panel" + (i === 1 ? " closeup" : framed && i === 2 ? " mount-1" : "")}><Art p={p} image={shot(i)}/></div>
            <small>0{i+1} {name}</small>
          </button>)}</div>
      </div>
      <article className="panel specs">
        <div className="micro amber">{p.collection?.name || p.category} // {p.work?.title}</div>
        <h1>{p.name}</h1><p>{p.description && p.description !== "Ficha y existencias de demostración. Datos de prueba de la renovación Yūgen." ? p.description : p.format}</p>
        <div className="cost"><b className="price">{money(p.price)}{p.price != null && " USD"}</b> · {stock(p)} unidades disponibles</div>
        <div className="physical"><p><b>Formato</b> · {p.format || p.presentation || p.category}</p>
          {p.sku && <p><b>Referencia</b> · {p.sku}</p>}
          {(p.specs || []).map((s,i) => <p key={i}><b>{s.label || s.name}</b> · {s.value}</p>)}
          {p.contexto && p.contexto !== "Contenido de demostración para revisar el catálogo y la ficha de producto." && <p>{p.contexto}</p>}
        </div>
        {p.category === "obra" && <fieldset><legend>Vista previa del marco · Se vende sin marco</legend>
          <div className="chips">{mounts.map((m,i) => <button className="btn" key={m} aria-pressed={frame === i} onClick={() => {setFrame(i);setView(i ? 2 : 0);}}>{m}</button>)}</div>
        </fieldset>}
        {max > 0 && <fieldset><legend>Cantidad</legend><Stepper name={p.name} value={Math.min(qty,max)} max={max} change={setQty}/></fieldset>}
        <div className="actions"><Buy full p={p} qty={Math.max(1,Math.min(qty,max))}/><Save full p={p}/></div>
        {p.curatorNote?.trim() && <section className="curator-note" aria-labelledby="why-here">
          <small className="micro">Yūgen　/　Nota de curaduría</small>
          <h2 id="why-here">Por qué está aquí</h2>
          <p>{p.curatorNote.trim()}</p>
        </section>}
        <div className="panel guarantees">
          <Link to={contact}><Award/><span>Edición y autenticidad<small>Consultar la tirada y el certificado de esta pieza.</small></span></Link>
          <Link to="/manifiesto#paso-3"><Package/><span>Conservación<small>Cómo cuidar y guardar tu pieza.</small></span></Link>
          <Link to="/contacto#entregas"><Truck/><span>Entrega en Panamá<small>Consultar opciones de envío y retiro.</small></span></Link>
        </div>
      </article>
    </div>
    {zoom && <Modal title={p.name} close={() => setZoom(false)} className="zoom"><Art p={p} image={image} eager/></Modal>}
  </>;
}
export default function ProductDetail() {
  const { slug } = useParams();
  const { products } = useShop();
  const p = products.find(item => item.slug === slug);
  return <div className="wrap wide page"><LoadState>{p ? <Detail p={p} key={slug}/> : <div className="empty"><h1>Edición no disponible</h1><Link to="/catalogo" className="btn">Ver catálogo</Link></div>}</LoadState></div>;
}
