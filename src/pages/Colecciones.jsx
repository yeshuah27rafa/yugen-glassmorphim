import { Link, useParams, useSearchParams } from "react-router-dom";
import { Card, LoadState, groups, stock, useShop } from "../components/Shop.jsx";
import { Sort, sorted } from "./Catalog.jsx";

function useGroups() {
  const { products, collections } = useShop();
  const series = groups(products.map(p => p.work?.slug)).map(slug => {
    const work = products.find(p => p.work?.slug === slug).work;
    return { ...work, name: work.title || work.name, series: true };
  });
  return [...collections, ...series].map((item,i) => ({
    ...item, art: i % 3,
    pieces: products.filter(p => (item.series ? p.work : p.collection)?.slug === item.slug)
  })).filter(item => item.pieces.length);
}
function Cover({ item }) {
  const url = item.coverImage?.url || item.cover;
  if (url && !url.startsWith("/assets/yugen-samples/works/")) return <img src={url} alt=""/>;
  if (item.series && !["lain","violet-evergarden"].includes(item.slug)) return <img src={item.pieces[0].mainImage?.url} alt=""/>;
  return <div className={"atlas art-" + (item.slug === "lain" ? 1 : item.slug === "violet-evergarden" ? 2 : item.art)}/>;
}
export function CollectionTiles({ compact }) {
  const items = useGroups().filter(item => !compact || item.showOnHome !== false);
  return <div className="tiles">{items.slice(0,compact ? 3 : undefined).map(item =>
    <Link key={item.slug} className="panel tile" to={"/colecciones/" + item.slug}>
      <Cover item={item}/><div><b>{item.name}</b><small>{item.pieces.length} {item.pieces.length === 1 ? "edición" : "ediciones"} · {item.series ? "Serie" : "Colección"}</small><span>Explorar {item.series ? "serie" : "colección"} →</span></div>
    </Link>)}</div>;
}
export default function Colecciones() {
  const { slug } = useParams();
  const items = useGroups();
  const item = items.find(x => x.slug === slug);
  const [params,set] = useSearchParams();
  const by = params.get("orden");
  const only = params.has("stock");
  const grouped = params.has("series");
  function change(k,v) {
    const next = new URLSearchParams(params);
    if (v) next.set(k,v); else next.delete(k);
    set(next);
  }
  const pieces = sorted((item?.pieces || []).filter(p => !only || stock(p)), by);
  const series = grouped ? groups(pieces.map(p => p.work?.title || "Otras ediciones")) : [""];
  return <div className="wrap page">
    <div className="crumb"><Link to="/">Inicio</Link> / <Link to="/colecciones">Colecciones</Link>{item && " / " + item.name}</div>
    <LoadState>{!slug ? <><h1>Colecciones de autor // 幽玄</h1><CollectionTiles/></> : !item ?
      <div className="empty">No hay ediciones en esta colección.<Link className="btn" to="/colecciones">Ver colecciones</Link></div> :
      <>
        <div className="collection-cover panel"><Cover item={item}/><div><span className="micro">Yūgen // {item.series ? "Serie" : "Colección"}</span><h1>{item.name}</h1><p>{item.summary || item.description || item.pieces.length + " ediciones en el archivo"}</p></div></div>
        <div className="toolbar"><b>{pieces.length} ediciones</b>
          {!item.series && <label><input type="checkbox" checked={grouped} onChange={() => change("series",grouped ? "" : "1")}/>Agrupar por serie</label>}
          <label><input type="checkbox" checked={only} onChange={() => change("stock",only ? "" : "1")}/>Solo en stock</label>
          <Sort value={by} change={v => change("orden",v)}/></div>
        {series.map(title => <section key={title}>{title && <h2>{title}</h2>}<div className="products collection-items">
          {pieces.filter(p => !title || (p.work?.title || "Otras ediciones") === title).map(p => <Card key={p._id} p={p}/>)}
        </div></section>)}
        {!pieces.length && <p className="empty">No hay piezas disponibles con estos filtros.</p>}
      </>}
    </LoadState>
  </div>;
}
