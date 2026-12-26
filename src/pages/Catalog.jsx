// pages/Catalog.jsx
// Catálogo: estanterías por obra en «Todos» y cuadrícula cuando hay filtros activos.
import { Link } from "react-router-dom";
import { useMemo, useState } from "react";
import { useApi } from "../hooks/useApi.js";
import { useCatalogFilters } from "../hooks/useCatalogFilters.js";
import CatalogFilters from "../components/catalog/CatalogFilters.jsx";
import ProductCard from "../components/ProductCard.jsx";
import DataState from "../components/DataState.jsx";
import { SORT_OPTIONS } from "../utils/catalogOptions.js";

export default function Catalog() {
  const { filters, updateFilter, clearFilters, queryString, hasActiveFilters } = useCatalogFilters();
  const [view, setView] = useState("work");
  const products = useApi("/products?" + queryString);
  const works = useApi("/works");
  const categories = useApi("/catalog/categories");
  const showShelves = view === "work";
  const shelves = useMemo(() => {
    if (products.status !== "ready") return [];
    const byWork = new Map(), withoutWork = [];
    products.data.forEach((product) => {
      if (product.work?._id === undefined || product.work?._id === null) { withoutWork.push(product); return; }
      const key = String(product.work._id);
      if (byWork.has(key) === false) byWork.set(key, { work: product.work, products: [], latest: 0 });
      const shelf = byWork.get(key), created = new Date(product.createdAt || 0).getTime();
      shelf.products.push(product); shelf.latest = Math.max(shelf.latest, Number.isFinite(created) ? created : 0);
    });
    const workOrder = new Map((works.status === "ready" ? works.data : []).map((work) => [String(work._id), work]));
    const ordered = [...byWork.values()].sort((a,b) => {
      const ao = workOrder.get(String(a.work._id))?.catalogOrder, bo = workOrder.get(String(b.work._id))?.catalogOrder;
      const am = Number.isInteger(ao), bm = Number.isInteger(bo);
      if (am && bm) return ao - bo || b.latest - a.latest;
      if (am !== bm) return am ? -1 : 1;
      return b.latest - a.latest || a.work.title.localeCompare(b.work.title, "es");
    });
    return ordered.concat(withoutWork.length ? [{ work: { _id: "general", title: "Selección general", slug: "" }, products: withoutWork, general: true }] : []);
  }, [products.status, products.data, works.status, works.data]);

  return (
    <section className="catalog-page">
      <header className="section__head catalog-heading"><div><p className="micro">Todo lo que hay</p><h1>Catálogo</h1></div><div className="catalog-heading__controls"><div className="catalog-view-toggle" role="group" aria-label="Vista del catálogo"><button type="button" aria-pressed={view === "work"} onClick={() => setView("work")}>Por obra</button><button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>Lista</button></div><label className="catalog-sort"><span>Ordenar</span><select id="catalog-sort" value={filters.sort} onChange={(event) => updateFilter("sort", event.target.value)}>{SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label></div><p>Consulta disponibilidad y precio. Coordinamos la compra directamente contigo.</p></header>
      <CatalogFilters filters={filters} works={works} categories={categories} onChange={updateFilter} />
      {products.status === "ready" ? <p className="catalog-count" aria-live="polite">{products.data.length === 1 ? "1 pieza" : `${products.data.length} piezas`}</p> : null}
      {products.status === "loading" ? (
        <div className="grid catalog-skeleton" aria-label="Cargando piezas" aria-busy="true" role="status">{Array.from({ length: 8 }, (_, i) => <span className="catalog-skeleton__card" key={i}><span /><span /><span /></span>)}</div>
      ) : (
        <DataState state={products} emptyText={<EmptyResults hasActiveFilters={hasActiveFilters} onClear={clearFilters} />}
          render={(items) => showShelves ? (
            <div className="catalog-shelves">{shelves.map((shelf) => (
              <section className="catalog-shelf" key={shelf.work._id} aria-labelledby={`catalog-shelf-${shelf.work._id}`}>
                <header className="catalog-shelf__head">
                  <div><p className="micro">{shelf.general ? "Fuera de una obra" : "Explorar por obra"}</p><h2 id={`catalog-shelf-${shelf.work._id}`}>{shelf.work.title}</h2></div>
                  {shelf.general === false ? <button className="link-button" type="button" onClick={() => updateFilter("work", shelf.work.slug)}>Ver colección</button> : null}
                </header>
                <div className="catalog-shelf__track" role="region" aria-label={`Piezas de ${shelf.work.title}`} tabIndex="0">{shelf.products.map((product) => <ProductCard key={product._id} product={product} />)}</div>
              </section>
            ))}</div>
          ) : <div className={view === "list" ? "catalog-product-list" : "grid catalog-product-grid"}>{items.map((product) => <ProductCard key={product._id} product={product} />)}</div>} />
      )}
    </section>
  );
}

function EmptyResults({ hasActiveFilters, onClear }) {
  return <div className="empty">
    {hasActiveFilters ? <><p>No encontramos piezas con esos criterios.</p><button type="button" className="link-button" onClick={onClear}>Limpiar filtros</button></> : <p>Todavía no hay piezas en el catálogo.</p>}
    <Link className="link-button" to="/#contacto">¿Buscas algo en específico? Escríbenos.</Link>
  </div>;
}
