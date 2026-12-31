import { Link, useParams, useSearchParams } from "react-router-dom";
import { Card, LoadState, groups, stock, useShop } from "../components/Shop.jsx";
import { Sort, sorted } from "./Catalog.jsx";

function useGroups(seriesMode) {
  const { products, collections, workState } = useShop();
  return (seriesMode ? workState.data || [] : collections).map((item,i) => ({
    ...item, art:i%3, series:seriesMode,
    pieces:products.filter(p => seriesMode ? p.work?._id === item._id : item.works?.includes(p.work?._id))
  }));
}
function Cover({ item }) {
  const url = item.coverImage?.url || item.cover;
  if (url && !url.startsWith("/assets/yugen-samples/works/")) return <img src={url} alt=""/>;
  const cover = {lain:"lain","perfect-blue":"mima",evangelion:"eva","violet-evergarden":"cartas","archivo-nocturno":"red","memoria-y-vinculos":"cartas","identidades-en-conflicto":"mima"}[item.slug];
  if (cover) return <img src={"/assets/archivo/"+cover+".webp"} alt=""/>;
  if (item.series && item.pieces[0]?.mainImage && !["lain","violet-evergarden"].includes(item.slug)) return <img src={item.pieces[0].mainImage?.url} alt=""/>;
  return <div className={"atlas art-" + (item.slug === "lain" ? 1 : item.slug === "violet-evergarden" ? 2 : item.art)}/>;
}
export function CollectionTiles({ compact, seriesMode = false }) {
  const items = useGroups(seriesMode).filter(item => !compact || item.showOnHome !== false);
  return <div className="tiles">{items.map(item =>
    <Link key={item.slug} className="panel tile" to={(seriesMode ? "/obras/" : "/colecciones/") + item.slug}>
      <Cover item={item}/><div><b>{item.name}</b><small>{item.pieces.length} {item.pieces.length === 1 ? "edición" : "ediciones"} · {item.series ? "Serie" : (item.works?.length || 0) + (item.works?.length===1 ? " obra" : " obras")}</small><span>Explorar {item.series ? "serie" : "colección"} →</span></div>
    </Link>)}</div>;
}
export default function Colecciones({ seriesMode = false }) {
  const { workState, collectionState } = useShop();
  const directory = seriesMode ? workState : collectionState;
  const base = seriesMode ? "/obras" : "/colecciones";
  const label = seriesMode ? "Obras" : "Colecciones";
  const { slug } = useParams();
  const items = useGroups(seriesMode);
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
  if (directory.status !== "ready") return <div className="wrap page">{directory.error || "Cargando…"}</div>;
  return <div className="wrap page">
    <div className="crumb"><Link to="/">Inicio</Link> / <Link to={base}>{label}</Link>{item && " / " + item.name}</div>
    <LoadState>{!slug ? <><h1>{label}</h1><p>{seriesMode ? "Explora las piezas de cada película o serie." : "Una misma idea conecta obras distintas."}</p><CollectionTiles seriesMode={seriesMode}/>{!items.length && <p>Aún no hay publicaciones.</p>}</> : !item ?
      <div className="empty">Esta página no está disponible.<Link className="btn" to={base}>Ver {label}</Link></div> :
      <>
        <div className="collection-cover panel"><Cover item={item}/><div><span className="micro">Yūgen // {item.series ? "Serie" : "Colección"}</span><h1>{item.name}</h1><p>{item.synopsis || item.summary || item.description || item.pieces.length + " ediciones en el archivo"}</p></div></div>
        {!seriesMode && <div className="chips">{workState.data?.filter(w=>item.works?.includes(w._id)).map(w=><Link key={w._id} className="btn" to={"/obras/"+w.slug}>{w.name} →</Link>)}</div>}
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
