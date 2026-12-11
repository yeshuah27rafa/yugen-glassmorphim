// components/catalog/CatalogFilters.jsx
// Barra de filtros: categorÃ­as, bÃºsqueda por nombre, obra, disponibilidad y orden.
import { useEffect, useState } from "react";
import { AVAILABILITY_OPTIONS, SORT_OPTIONS, categoryOptionsFromState } from "../../utils/catalogOptions.js";

// Espera a que el usuario deje de escribir antes de consultar la API.
const SEARCH_DELAY_MS = 350;

export default function CatalogFilters({ filters, works, categories, onChange }) {
  const [draft, setDraft] = useState(filters.q);

  // Si la URL cambia desde fuera (por ejemplo, al limpiar filtros), el texto se actualiza.
  useEffect(() => {
    setDraft(filters.q);
  }, [filters.q]);

  // Confirma la bÃºsqueda cuando el texto cambia y se detiene la escritura.
  useEffect(() => {
    if (draft === filters.q) return undefined;
    const timer = setTimeout(() => onChange("q", draft.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    onChange("q", draft.trim());
  }

  const workOptions = works.status === "ready" ? works.data : [];
  const categoryOptions = categoryOptionsFromState(categories, true);

  return (
    <div className="filter-bar">
      <div className="chips" role="group" aria-label="CategorÃ­as">
        {categoryOptions.map((option) => (
          <button
            key={option.value || "todo"}
            type="button"
            className="chip"
            aria-pressed={filters.c¶»§q«^