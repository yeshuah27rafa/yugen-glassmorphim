// pages/Catalog.jsx
// Cat√°logo: combina los filtros de la URL con la lista de productos que devuelve la API.
import { Link } from "react-router-dom";
import { useApi } from "../hooks/useApi.js";
import { useCatalogFilters } from "../hooks/useCatalogFilters.js";
import CatalogFilters from "../components/catalog/CatalogFilters.jsx";
import ProductCard from "../components/ProductCard.jsx";
import DataState from "../components/DataState.jsx";

export default function Catalog() {
  const { filters, updateFilter, clearFilters, queryString, hasActiveFilters } = useCatalogFilters();
  const products = useApi("/products?" + queryString);
  const works = useApi("/works");
  const categories = useApi("/catalog/categories");

  return (
    <section className="catalog-page">
      <header className="section__head">
        <div>
          <p className="micro">Todo lo que hay</p>
          <h1>Cat√°logo</h1>
        </div>
        <p>Consulta disponibilidad y precio. Coordinamos la compra directamente contigo.</p>
      </header>

      <CatalogFilters filters={filters} works={works} categories={categories} onChange={updateFilter} />

      {products.status === "ready" ? (
        <p className="catalog-count" aria-live="polite">
          {products.data.length === 1 ? "1 pieza" : `${products.data.length} piezas`}
        </p>
      ) : null}

      {products.status === "loading" ? (
        <div className="grid catalog-skeleton" aria-label="Cargando piezas" aria-busy="true" role="statu∂ªßq´^