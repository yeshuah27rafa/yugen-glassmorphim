import CategoryArtwork from "../components/home/CategoryArtwork.jsx";
import { Link, useNavigate } from "react-router-dom";
import { Box, Layers, Maximize, Palette } from "lucide-react";
import { Art, Card, LoadState, Stock, dimensions, kind, money, useShop } from "../components/Shop.jsx";
import { CollectionTiles } from "./Colecciones.jsx";
import { preview } from "../api/client.js";

function Feature({ p }) {
  return <Link to={p.work ? "/obras/"+p.work.slug : "/producto/"+p.slug} className="panel feature">
    <Art p={p}/><div><b>{p.work?.title || p.name}</b>
      <div className="tags"><span>{p.collection?.name || p.category}</span></div>
      <small><Layers/>{p.name}</small><small><Palette/>{kind(p)}</small>
      <small><Maximize/>{dimensions(p) || p.name}</small>
      <small><Box/><Stock p={p}/></small>
      <div className="spread"><b>{money(p.price)}</b><small>{p.sku?.replace("DEMO-","")}</small></div>
    </div>
  </Link>;
}

export default function Home() {
  const { products, content, workState, categories, collections } = useShop();
  const navigate = useNavigate();
  const featured = products.filter(p => p.featured);
  const top = (featured.length ? featured : products).slice(0, 4);
  const works = (workState.data || []).filter(w=>w.showOnHome).map(w=>products.find(p=>p.work?._id===w._id)).filter(Boolean);
  const homeCategories = categories.filter(c=>c.showOnHome);
  return <>
    <section className="cover">
      <div className="hero">
        <img className="scene" fetchPriority="high" alt="" src={content.heroImageUrl || "/assets/yugen-samples/atardecer.webp"}/>
        <div><h1>{content.heroTitle || "YŪGEN SANTUARIO / 幽玄"}</h1>
          <p>{content.heroDescription || "Edición de coleccionista — Piezas de culto, arte y santuario."}</p>
          <div className="tags"><Link to="/obras">Series de culto</Link>·<Link to="/catalogo">Ediciones limitadas</Link></div>
          <div className="actions"><Link className="btn ivory" to="/catalogo">Explorar Catálogo</Link><Link className="btn" to="/manifiesto">Ver Manifiesto</Link></div>
        </div>
      </div>
      <div className="trio"><LoadState>{top.slice(0,3).map(p => <Card hero key={p._id} p={p}/>)}</LoadState></div>
    </section>
    <div className="wrap home-content">
      <section id="obras"><h2 className="micro">{content.featuredEyebrow || "Obras destacadas // Featured works"}</h2>
        <LoadState><div className="features">{works.map(p => <Feature p={p} key={p._id}/>)}</div></LoadState>
      </section>
      {collections.some(c=>c.showOnHome) && <section><h2>Colecciones de Autor</h2><CollectionTiles compact/><Link className="btn" to="/colecciones">Todas las colecciones →</Link></section>}
      {homeCategories.length>0 && <section><h2>Formas de llevarse una obra</h2><div className="category-links">{homeCategories.map(c=><Link key={c._id} className="panel" to={"/catalogo?categoria="+c.slug}><CategoryArtwork category={c}/><span><b>{c.name}</b><small>{c.description}</small></span></Link>)}</div></section>}
      <section><h2 className="micro">Proceso de archivo y artesanía // Craftsmanship</h2>
        <div className="craft">{["Papel de archivo", "Serigrafía", "Numeración", "Conservación"].map((name,i) =>
          <Link key={name} className="panel" to={"/manifiesto#paso-" + i}><div className={"atlas art-" + (i+4)}/><b>{name}</b></Link>)}</div>
      </section>
      <section className="invitation panel"><div><h2>El archivo de Yūgen</h2><p>{content.manifestoBody}</p><Link className="text-link" to="/manifiesto">Leer el manifiesto →</Link></div>
        {preview ? <Link className="btn ivory" to="/favoritos">Ver mi lista de deseos</Link> :
          <form onSubmit={e => {e.preventDefault(); navigate("/cuenta/registro",{state:{email:new FormData(e.currentTarget).get("email")}});}}>
            <input aria-label="Correo para el registro" type="email" name="email" placeholder="Tu correo electrónico" required/><button className="btn ivory">Crear cuenta</button>
          </form>}
      </section>
    </div>
  </>;
}
