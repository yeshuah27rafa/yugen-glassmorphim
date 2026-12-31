import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, SlidersHorizontal, X } from "lucide-react";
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
export default function Catalog({preview=false}) {
  const { products, categories, collections, workState, content } = useShop();
  const [params, set] = useSearchParams();
  const [expanded, toggle] = useState(false);
  const q = params.get("q") || "";
  const ceiling = Math.max(1, ...products.map(p => Math.ceil(p.price)));
  const price = params.has("max") ? Number(params.get("max")) : ceiling;
  const types = categories.map(c=>c.slug);
  const title = slug => categories.find(c => c.slug === slug)?.name || slug;
  const active = (key,value) => params.getAll(key).includes(value);
  const matches = (key,value) => !params.has(key) || active(key,value);
  function update(key, value, multi = false) {
    const next = new URLSearchParams(params);
    if(key==="pedido"){next.delete("stock");next.delete("ultimas");}
    if(key==="stock" || key==="ultimas") next.delete("pedido");
    if (multi && active(key,value)) next.delete(key,value);
    else if (multi) next.append(key,value);
    else if (value!=="" && value!=null) next.set(key, value);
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
        <fieldset><legend>Obra</legend>{workState.data?.map(w => filter("obra",w.slug,w.name))}</fieldset>
        <fieldset><legend>Colección</legend>{collections.map(c => filter("coleccion",c.slug,c.name))}</fieldset>
        <fieldset><legend>Formato</legend>{groups(products.map(kind)).map(f => filter("formato",f,f))}</fieldset>
        <fieldset><legend>Precio máx. (${price})</legend><input aria-label="Precio máximo" type="range" min="0" max={ceiling} value={price} onChange={e => update("max",+e.target.value === ceiling ? "" : e.target.value)}/></fieldset>
        <fieldset><legend>Disponibilidad</legend>{filter("stock","1","Solo en stock")}{filter("ultimas","1","Últimas unidades")}{products.some(p => p.availability === "pedido_exterior") && filter("pedido","1","Bajo pedido")}</fieldset>
        <Sort value={params.get("orden")} change={v => update("orden",v)}/>
        <button className="btn" onClick={() => set({})}>Restablecer filtros</button>
      </aside>;
  const extra = [...params].filter(([key])=>["obra","coleccion","formato","stock","ultimas","pedido","q","max"].includes(key));
  const names = {stock:"En stock",ultimas:"Últimas unidades",pedido:"Bajo pedido",max:"Hasta $"+price,q:"«"+q+"»"};
  const nameOf = (key,value) => names[key] || (key==="obra"?workState.data:key==="coleccion"?collections:[])?.find(c=>c.slug===value)?.name || value;
  const featured = products.find(p=>p._id===content.catalogProductId && p.mainImage?.url) || products.find(p=>p.slug==="violet-correspondencia" && p.mainImage?.url) || products.find(p=>p.featured && p.mainImage?.url);
  return <div className="wrap page catalog-page">
    <header className="catalog-intro">
      <div><div className="crumb"><Link to="/">Yūgen / Santuario</Link>　 /　 Archivo de piezas</div>
      <h1>Catálogo</h1>
      <p>{content.catalogIntro}</p></div>
      {featured && <Link className="catalog-story" to={"/producto/"+featured.slug}>
        <img src={featured.mainImage?.url} alt=""/>
        <span><small>Selección de Yūgen</small><b>{featured.name}</b><ArrowUpRight/></span>
      </Link>}
    </header>
    <div className="catalog-head">
      <div className="chips" role="group" aria-label="Categorías">
        <button className="btn" aria-pressed={!params.has("categoria")} onClick={()=>update("categoria","")}>Todo</button>
        {types.map(slug=><button className="btn" key={slug} aria-pressed={active("categoria",slug)} onClick={()=>update("categoria",slug,true)}>{title(slug)}</button>)}
      </div>
      <span role="status">{visible.length} de {products.length} {products.length===1?"pieza":"piezas"}</span>
    </div>
    {(extra.length>0 || params.has("categoria")) && <div className="chosen-filters">
      {extra.map(([key,value],i)=><button key={key+i} onClick={()=>update(key,value,true)}>{nameOf(key,value)} <X/></button>)}
      <button onClick={()=>set({})}>Limpiar todo</button></div>}
    <div className="catalog-layout">
      <button className="btn filters-toggle" aria-expanded={expanded} onClick={() => toggle(!expanded)}><SlidersHorizontal/>{expanded ? "Ver resultados" : "Filtros y orden"}</button>
      {expanded ? <Modal title="Filtrar catálogo" className="filter-sheet" close={()=>toggle(false)}>
        <h2>Filtros y orden</h2>{filters}
        <button className="btn gold" onClick={()=>toggle(false)}>Ver resultados ({visible.length})</button>
      </Modal> : filters}
      <LoadState>{visible.length ? <div className="products">{(preview ? visible.slice(0,4) : visible).map(p => <Card key={p._id} p={p} preview={preview}/>)}</div> :
        <div className="empty"><h2>No hay piezas con esta selección</h2><button className="btn" onClick={() => set({})}>Ver todo el catálogo</button></div>}</LoadState>
    </div>
  </div>;
}
