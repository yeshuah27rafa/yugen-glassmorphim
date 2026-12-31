import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { Art, LoadState, ProductLink, money, useShop } from "../components/Shop.jsx";
import { CollectionTiles } from "./Colecciones.jsx";

const file = name => "/assets/archivo/" + name + ".webp";
const number = i => String(i + 1).padStart(2,"0");
const bySlug = ["pin-unidad-01","mima-en-escena","perfect-blue-secuencias","violet-correspondencia","lain-linea-abierta"];
function Controls({move, label}) {
  return <div className="rail-controls">
    <button aria-label={label+" anterior"} onClick={()=>move(-1)}><ArrowLeft/></button>
    <button aria-label={label+" siguiente"} onClick={()=>move(1)}><ArrowRight/></button>
  </div>;
}
function Opening({selection, works}) {
  const { content, show } = useShop();
  const [index, choose] = useState(0);
  const p = selection[index] || selection[0];
  const path = slug => works.some(w=>w.slug===slug) ? "/obras/"+slug : "/obras";
  const custom = content.heroTitle.length > 22;
  return <section className="opening" aria-label="Portada">
    <Link className="still terminal" to={path("lain")}>
      <picture>{!content.heroImageUrl && <source media="(min-width:701px) and (max-aspect-ratio: 1/1)" srcSet={file("lain")}/>}
        <img fetchPriority="high" src={content.heroImageUrl || file("red")} alt="Serial Experiments Lain"/></picture>
      <span>01 / Serial Experiments Lain <ArrowUpRight/></span>
    </Link>
    <Link className="still portrait" to={path("perfect-blue")}>
      <img src={content.portraitUrl || file("mima")} alt="Perfect Blue · Mima"/>
      <span>02 / Perfect Blue <ArrowUpRight/></span>
    </Link>
    <div className={"opening-copy"+(custom?" custom-copy":"")}>
      <div className="issue"><span className="signal"/> {content.heroKicker}</div>
      <h1 className={custom?"custom-title":""}>{content.heroTitle==="Objetos de culto." ? <>Objetos<br/>de culto.</> : content.heroTitle}</h1>
      <div className="opening-note">
        <p>{content.heroDescription}</p>
        <Link to="/catalogo">Ver catálogo <ArrowUpRight/></Link>
      </div>
    </div>
    <div className="lead-object">
      {p ? <><button className={"object-image"+(p.mainImage?.url===file("eva")?" enamel":"")} key={p.slug} aria-label={"Vista rápida de "+p.name} onClick={()=>show(p)}>
        <Art p={p} eager/><span><Plus/></span>
      </button>
      <div className="object-label"><ProductLink p={p}><b>{p.name}</b> {money(p.price)}</ProductLink>
        {selection.length>1 && <Controls label="Pieza" move={d=>choose((index+d+selection.length)%selection.length)}/>}
      </div></> : <Link to="/catalogo"><img src={file("eva")} alt="Explorar el catálogo"/></Link>}
    </div>
  </section>;
}

function Shelf({items}) {
  const {show,content} = useShop();
  const rail = useRef(null);
  function move(d) {
    const el = rail.current;
    if (!el?.children.length) return;
    const positions = Array.from(el.children,x=>x.offsetLeft-el.firstElementChild.offsetLeft);
    const last = el.scrollWidth-el.clientWidth;
    const left = d>0 ? (el.scrollLeft>=last-2 ? 0 : positions.find(x=>x>el.scrollLeft+2) ?? last)
      : el.scrollLeft<2 ? last : positions.reverse().find(x=>x<el.scrollLeft-2) ?? 0;
    el.scrollTo({left,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }
  return <section id="seleccion" className="archive-block">
    <div className="block-title"><h2><sup>01</sup>{content.featuredTitle}</h2>
      <Link to="/catalogo">Ver catálogo <ArrowUpRight/></Link>
      {items.length>1 && <Controls move={move} label="Ficha"/>}</div>
    {content.featuredEyebrow && <p>{content.featuredEyebrow}</p>}
    <LoadState><div className="object-rail" ref={rail}>{items.map((p,i)=>
      <article key={p._id} className={"entry "+(i%3===0?"paper":"ink")}>
        <ProductLink p={p} className="entry-image"><Art p={p}/></ProductLink>
        <div className="entry-caption">
          <small>{number(i)} / {p.work?.title || p.category}</small>
          <ProductLink p={p}>{p.name}</ProductLink>
          <p>{p.sku?.startsWith("DEMO-ART-") ? p.description : p.format}</p>
          <div><b>{money(p.price)}</b><button onClick={()=>show(p)} aria-label={"Vista rápida de "+p.name}><Plus/></button></div>
        </div>
      </article>)}</div></LoadState>
  </section>;
}

export default function Home() {
  const {products,workState,categories,collections,content} = useShop();
  const home = useRef(null);
  const works = (workState.data || []).filter(w=>w.showOnHome!==false);
  const featured = products.filter(p=>p.featured);
  const items = featured.length ? featured : products;
  const picked = bySlug.map(slug=>items.find(p=>p.slug===slug)).filter(Boolean);
  const lead = items.find(p=>p._id===content.leadProductId);
  const ordered = [...picked,...items.filter(p=>!picked.includes(p))];
  const selection = lead ? [lead,...ordered.filter(p=>p!==lead)] : ordered;
  const shelf = selection.length > 1 ? [selection[1],selection[0],...selection.slice(2)] : selection;
  useEffect(()=>{
    const node = home.current;
    if (node.ownerDocument !== document) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    function scroll() {
      const y = reduce.matches ? 0 : Math.min(Math.max(0,window.scrollY),innerHeight*1.5);
      node.style.setProperty("--travel",y+"px");
    }
    scroll();
    window.addEventListener("scroll",scroll,{passive:true});
    reduce.addEventListener("change",scroll);
    return ()=>{ window.removeEventListener("scroll",scroll); reduce.removeEventListener("change",scroll); };
  },[]);
  return <div className="archive" ref={home}>
    <aside className="spine" aria-label="Yūgen"><b lang="ja">幽玄</b><span>Archivo de cultura visual　 /　 Panamá</span>
      <a href="#seleccion" aria-label="Ir a piezas seleccionadas"><ArrowDown/></a>
    </aside>
    <div>
      <Opening selection={selection} works={works}/>
      {!!works.length && <div className="series-tape"><div>{[0,1,2].map(n=><div key={n} aria-hidden={n>0}>
        {works.map(w=><Link tabIndex={n?-1:0} key={w._id} to={"/obras/"+w.slug}>{w.name}</Link>)}
      </div>)}</div></div>}
      <Shelf items={shelf}/>
      <div className="archive-types">{categories.filter(c=>c.showOnHome).map(c=><Link key={c.slug} to={"/catalogo?categoria="+c.slug}>{c.name} ↗</Link>)}</div>
      {collections.some(c=>c.showOnHome) && <section className="archive-block">
        <div className="block-title"><h2><sup>02</sup>Colecciones</h2><Link to="/colecciones">Ver todas <ArrowUpRight/></Link></div>
        <CollectionTiles compact/>
      </section>}
      <Link className="archive-letter" to="/manifiesto"><img src={file("lamina")} alt="" loading="lazy"/>
        <div><small>03 / Manifiesto</small><h2>Lo que queda al apagar la pantalla.</h2><span>Leer el manifiesto <ArrowUpRight/></span></div></Link>
    </div>
  </div>;
}
