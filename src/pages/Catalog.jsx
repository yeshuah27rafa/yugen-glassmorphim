import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useApi } from "../hooks/useApi.js";
import { useCatalogFilters } from "../hooks/useCatalogFilters.js";
import ProductImage from "../components/art/ProductImage.jsx";
import WishlistToggle from "../components/WishlistToggle.jsx";
import AddToCartButton from "../components/cart/AddToCartButton.jsx";
import { formatPrice, availabilityLabel } from "../utils/format.js";
import { SORT_OPTIONS } from "../utils/catalogOptions.js";

export default function Catalog() {
  const { filters, updateFilter, clearFilters, queryString, hasActiveFilters } = useCatalogFilters();
  const productsState = useApi("/products?" + queryString);
  const worksState = useApi("/works");
  const categoriesState = useApi("/catalog/categories");
  const [maxPrice, setMaxPrice] = useState(160);
  const [format, setFormat] = useState("");
  const [onlyStock, setOnlyStock] = useState(false);
  const products = productsState.data || [];
  const categories = (categoriesState.data || []).filter((item) => item.active !== false);
  const works = (worksState.data || []).filter((item) => item.active !== false);
  const formats = useMemo(() => [...new Set(products.map((item) => item.format || item.presentation || item.category).filter(Boolean))], [products]);
  const visible = useMemo(() => products.filter((item) => Number(item.price || 0) <= maxPrice && (!format || (item.format || item.presentation || item.category) === format) && (!onlyStock || item.availability === "en_stock")), [products, maxPrice, format, onlyStock]);
  const activeCount = [filters.category, filters.work, filters.availability, filters.q, format, onlyStock ? "stock" : "", maxPrice < 160 ? "price" : ""].filter(Boolean).length;

  function resetAll() {
    clearFilters();
    setMaxPrice(160);
    setFormat("");
    setOnlyStock(false);
  }

  return (
    <section className="s003-catalog">
      <div className="s003-catalog__banner">
        <div className="s003-catalog__crumb"><Link to="/">YUGEN</Link><span>/</span><span>CATÁLOGO</span><span>/</span><span>SELECCIÓN 003</span></div>
        <div className="s003-catalog__heading"><div><p>ARCHIVO DE ARTE Y COLECCIONISMO</p><h1>CATÁLOGO DE EDICIONES // 幽玄</h1><span>{visible.length} {visible.length === 1 ? "pieza disponible en la vista" : "piezas en la vista"}</span></div><button type="button" className="s003-reset" onClick={resetAll}>Limpiar filtros{activeCount ? ` · ${activeCount}` : ""}</button></div>
        <div className="s003-catalog__quick" aria-label="Categorías rápidas"><button type="button" className={!filters.category ? "is-active" : ""} onClick={() => updateFilter("category", "")}>Todo</button>{categories.map((item) => <button key={item._id || item.slug} type="button" className={filters.category === item.slug ? "is-active" : ""} onClick={() => updateFilter("category", item.slug)}>{item.name}</button>)}</div>
      </div>

      <div className="s003-catalog__layout">
        <aside className="s003-filters" aria-label="Filtros del catálogo">
          <div className="s003-filters__top"><strong>FILTROS DE ARCHIVO</strong><span>{activeCount.toString().padStart(2, "0")}</span></div>
          <div className="s003-filter-group"><h2>CATEGORÍA</h2><label><input type="radio" name="s003-category" checked={!filters.category} onChange={() => updateFilter("category", "")}/> Todas las piezas</label>{categories.map((item) => <label key={item._id || item.slug}><input type="radio" name="s003-category" checked={filters.category === item.slug} onChange={() => updateFilter("category", item.slug)}/>{item.name}</label>)}</div>
          <div className="s003-filter-group"><h2>COLECCIÓN / OBRA</h2><select value={filters.work} onChange={(event) => updateFilter("work", event.target.value)}><option value="">Todas las obras</option>{works.map((work) => <option key={work._id} value={work.slug}>{work.title}</option>)}</select></div>
          <div className="s003-filter-group"><h2>FORMATO</h2><select value={format} onChange={(event) => setFormat(event.target.value)}><option value="">Todos los formatos</option>{formats.map((item) => <option key={item} value={item}>{item}</option>)}</select></div>
          <div className="s003-filter-group"><h2>PRECIO MÁXIMO <strong>{formatPrice(maxPrice)}</strong></h2><input className="s003-range" type="range" min="15" max="160" step="5" value={maxPrice} onChange={(event) => setMaxPrice(Number(event.target.value))}/><div className="s003-range-labels"><span>$15</span><span>$160</span></div></div>
          <div className="s003-filter-group s003-filter-group--check"><label><input type="checkbox" checked={onlyStock} onChange={(event) => setOnlyStock(event.target.checked)}/> Solo en stock</label></div>
          <div className="s003-filter-group"><h2>ORDENAR POR</h2><select value={filters.sort} onChange={(event) => updateFilter("sort", event.target.value)}>{SORT_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
          <button className="s003-reset s003-reset--mobile" type="button" onClick={resetAll}>Limpiar todos los filtros</button>
        </aside>

        <div className="s003-catalog__results">
          <div className="s003-results-head"><span>{productsState.status === "loading" ? "CONSULTANDO EL ARCHIVO…" : `MOSTRANDO ${visible.length} DE ${products.length} PIEZAS`}</span><label>Buscar <input type="search" value={filters.q} onChange={(event) => updateFilter("q", event.target.value)} placeholder="Obra, pieza o formato"/></label></div>
          {productsState.status === "loading" ? <div className="s003-catalog__grid s003-catalog__grid--skeleton" aria-label="Cargando catálogo">{Array.from({ length: 8 }, (_, index) => <span key={index}/>)}</div> : productsState.status === "error" ? <p className="s003-catalog__empty" role="alert">No pudimos cargar el catálogo. Intenta nuevamente en un momento.</p> : visible.length ? <div className="s003-catalog__grid">{visible.map((product, index) => <article className="s003-catalog-card" key={product._id}>
            <Link className="s003-catalog-card__mat" to={product.slug ? `/producto/${product.slug}` : "/catalogo"}><ProductImage image={product.mainImage} product={product} eager={index < 4}/><span className="s003-catalog-card__tag">{product.work?.title || product.category || "YUGEN"}</span><span className="s003-catalog-card__code">YG-{String(index + 1).padStart(2, "0")}</span></Link>
            <div className="s003-catalog-card__body"><div className="s003-catalog-card__title"><Link to={product.slug ? `/producto/${product.slug}` : "/catalogo"}><strong>{product.name}</strong></Link><b>{formatPrice(product.price)}</b></div><ul><li>{product.work?.title || "Selección Yugen"} · {product.category || "Edición"}</li><li>{product.format || product.presentation || "Formato seleccionado"}</li></ul><span className={`s003-stock ${product.availability === "en_stock" ? "is-available" : ""}`}>{availabilityLabel(product.availability)}</span><div className="s003-catalog-card__actions"><AddToCartButton productId={product._id} availability={product.availability} openDrawerOnAdd={false}/><WishlistToggle product={product} variant="floating"/></div></div>
          </article>)}</div> : <div className="s003-catalog__empty"><p>No encontramos piezas con estos criterios.</p><button type="button" onClick={resetAll}>Limpiar filtros</button><Link to="/manifiesto">Conoce la selección Yugen</Link></div>}
        </div>
      </div>
    </section>
  );
}
