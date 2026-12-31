import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SlidersHorizontal, X } from "lucide-react";
import { Card, LoadState, Modal, groups, kind, stock, useShop } from "../components/Shop.jsx";

const normalize = text => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export function sorted(items, order) {
  const compare = {
    menor: (a,b) => a.price - b.price, mayor: (a,b) => b.price - a.price,
    nombre: (a,b) => a.name.localeCompare(b.name, "es"), stock: (a,b) => stock(b) - stock(a)
  };
  return compare[order] ? [...items].sort(compare[order]) : items;
}
export function Sort({ value, change }) {
  return <label className="spread">Ordenar por
    <select value={value || ""} onChange={e => change(e.target.value)}>
      <option value="">Curaduría</option><option value="menor">Precio ↑</option><option value="mayor">Precio ↓</option><option value="nombre">Nombre</option><option value="stock">Stock</option>
    </select>
  </label>;
}
export default function Catalog() {
  const { products, categories, collections, workState } = useShop();
  const [params, set] = useSearchParams();
  const [expanded, toggle] = useState(false);
  const q = params.get("q") || "";
  const ceiling = Math.max(1, ...products.map(p => Math.ceil(p.price)));
  const price = params.has("max") ? Number(params.get("max")) : ceiling;
  const types = groups([...categories.map(c => c.slug), ]);
  const title = slug => categories.find(c => c.slug === slug)?.name || slug;
  const active = (key,value) => params.getAll(key).includes(value);
  const matches = (key,value) => !params.has(key) || active(key,value);
  function update(key, value, multi = false) {
    const next = new URLSearchParams(params);
    if (multi && active(key,value)) next.delete(key,value);
    else if (multi) next.append(key,value);
    else if (value) next.set(key, value);
    else next.delete(key);
    set(next, { replace: key === "max" });
  }
  const visible = sorted(products.filter(p =>
    matches("categoria",p.category) && matches("obra",p.work?.slug) && (!params.has("coleccion") || p.collections.some(c => active("coleccion",c.slug))) && matches("formato",kind(p)) &&
    (!params.has("max") || (p.price != null && p.price <= price)) &&
    (!params.has("stock") || stock(p) > 0) &&
    (!params.has("ultimas") || (stock(p) > 0 && stock(p) <= 4)) &&
    (!params.has("pedido") || p.availability === "pedido_exterior") &&
    normalize([p.name,p.work?.title,p.format,...p.collections.map(c=>c.name),p.category,p.sku].join(" ")).includes(normalize(q))
  ), params.get("orden"));
  function filter(key,value,label,n) {
    return <label key={value}><input type="checkbox" checked={active(key,value)} onChange={() => update(key,value,true)}/>{label}{n != null && <span>({n})</span>}</label>;
  }
  const filters = <aside className={"panel filters" + (expanded ? " expanded" : "")}>
        <fieldset><legend>Filtros / Categoría</legend>{types.map(t => filter("categoria",t,title(t),products.filter(p => p.category === t).length))}</fieldset>
        <fieldset><legend>Obra</legend>{workState.data?.map(w => filter("obra",w.slug,w.name))}</fieldset>
        <fieldset><legend>Colección</legend>{collections.map(c => filter("coleccion",c.slug,c.name))}</fieldset>
        <fieldset><legend>Formato</legend>{groups(products.map(kind)).map(f => filter("formato",f,f))}</fieldset>
        <fieldset><legend>Precio máx. (${price})</legend><input aria-label="Precio máximo" type="range" min="0" max={ceiling} value={price} onChange={e => update("max",+e.target.value === ceiling ? "" : e.target.value)}/></fieldset>
        <fieldset>{filter("stock","1","Solo en stock")}{filter("ultimas","1","Últimas unidades")}{products.some(p => p.availability === "pedido_exterior") && filter("pedido","1","Bajo pedido")}</fieldset>
        <Sort value={params.get("orden")} change={v => update("orden",v)}/>
        <button className="btn" onClick={() => set({})}>Restablecer filtros</button>
      </aside>;
  return <div className="wrap page">
    <div className="catalog-head">
      <div><div className="crumb"><Link to="/">Yūgen / Santuario</Link> / Catálogo</div>
        <h1>Catálogo</h1>
        <p role="status">{visible.length} {visible.length === 1 ? "pieza mostrada" : "piezas mostradas"} · {q ? <button className="clear" onClick={() => update("q","")}>Búsqueda «{q}» <X/></button> : "Colecciones de culto y ediciones limitadas"}</p>
      </div>
      <div className="chips">{["",...types].map(slug =>
        <button className="btn" key={slug} aria-pressed={slug ? active("categoria",slug) : !params.has("categoria")} onClick={() => update("categoria",slug)}>{slug ? title(slug) : "Todo"}</button>)}</div>
    </div>
    <div className="catalog-layout">
      <button className="btn filters-toggle" aria-expanded={expanded} onClick={() => toggle(!expanded)}><SlidersHorizontal/>{expanded ? "Ver resultados" : "Filtros y orden"}</button>
      {expanded ? <Modal title="Filtrar catálogo" className="filter-sheet" close={()=>toggle(false)}>
        <h2>Filtros y orden</h2>{filters}
        <button className="btn gold" onClick={()=>toggle(false)}>Ver resultados ({visible.length})</button>
      </Modal> : filters}
      <LoadState>{visible.length ? <div className="products">{visible.map(p => <Card key={p._id} p={p}/>)}</div> :
        <div className="empty"><h2>No hay piezas con esta selección</h2><button className="btn" onClick={() => set({})}>Ver todo el catálogo</button></div>}</LoadState>
    </div>
  </div>;
}
