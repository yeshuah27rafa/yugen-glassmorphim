// Filtros del catálogo: barra de escritorio y panel inferior en móvil.
import { useEffect, useRef, useState } from "react";
import { AVAILABILITY_OPTIONS, categoryOptionsFromState, SORT_OPTIONS } from "../../utils/catalogOptions.js";

// Tiempo de espera para confirmar búsquedas escritas.
const SEARCH_DELAY_MS = 350;

export default function CatalogFilters({ filters, works, categories, onChange }) {
  const [draft, setDraft] = useState(filters.q);
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheetRef = useRef(null);
  const closeButtonRef = useRef(null);

  // Sincroniza la búsqueda cuando cambia la URL.
  useEffect(() => { setDraft(filters.q); }, [filters.q]);

  // Confirma la búsqueda tras una pausa al escribir.
  useEffect(() => {
    if (draft === filters.q) return undefined;
    const timer = setTimeout(() => onChange("q", draft.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft, filters.q, onChange]);

  // Cierra el panel con Escape y bloquea el desplazamiento del fondo.
  useEffect(() => {
    if (sheetOpen === false) return undefined;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    function handleSheetKeys(event) {
      if (event.key === "Escape") { setSheetOpen(false); return; }
      if (event.key !== "Tab" || sheetRef.current === null) return;
      const focusable = [...sheetRef.current.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]')];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (event.shiftKey === false && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", handleSheetKeys);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleSheetKeys);
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, [sheetOpen]);

  // Envía la búsqueda y cierra el panel móvil.
  function handleSearchSubmit(event) {
    event.preventDefault();
    onChange("q", draft.trim());
    setSheetOpen(false);
  }

  // Actualiza filtros sin cerrar el panel para combinar criterios.
  function updateMobile(key, value) { onChange(key, value); }

  const workOptions = works.status === "ready" ? works.data : [];
  const categoryOptions = categoryOptionsFromState(categories, true);

  // Controles compartidos entre escritorio y móvil.
  function FilterControls({ mobile = false }) {
    return <>
      <div className="chips" role="group" aria-label="Categorías">
        {categoryOptions.map((option) => (
          <button key={option.value || "todo"} type="button" className="chip"
            aria-pressed={filters.category === option.value}
            onClick={() => mobile ? updateMobile("category", option.value) : onChange("category", option.value)}>
            {option.label}
          </button>
        ))}
      </div>
      <div className="filter-row">
        <form className="field" role="search" onSubmit={handleSearchSubmit}>
          <label htmlFor={mobile ? "catalog-search-mobile" : "catalog-search"}>Buscar por nombre</label>
          <input id={mobile ? "catalog-search-mobile" : "catalog-search"} type="search" value={draft}
            placeholder="Por ejemplo, Lain" onChange={(event) => setDraft(event.target.value)}/>
        </form>
        <div className="field">
          <label htmlFor={mobile ? "catalog-work-mobile" : "catalog-work"}>Obra</label>
          <select id={mobile ? "catalog-work-mobile" : "catalog-work"} value={filters.work}
            onChange={(event) => mobile ? updateMobile("work", event.target.value) : onChange("work", event.target.value)}>
            <option value="">Todas las obras</option>
            {workOptions.map((work) => <option key={work._id} value={work.slug}>{work.title}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor={mobile ? "catalog-availability-mobile" : "catalog-availability"}>Disponibilidad</label>
          <select id={mobile ? "catalog-availability-mobile" : "catalog-availability"} value={filters.availability}
            onChange={(event) => mobile ? updateMobile("availability", event.target.value) : onChange("availability", event.target.value)}>
            {AVAILABILITY_OPTIONS.map((option) => <option key={option.value || "todas"} value={option.value}>{option.label}</option>)}
          </select>
        </div>
        {mobile ? <div className="field catalog-filter-sort">
          <label htmlFor="catalog-sort-mobile">Ordenar</label>
          <select id="catalog-sort-mobile" value={filters.sort} onChange={(event) => updateMobile("sort", event.target.value)}>
            {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div> : null}
      </div>
    </>;
  }

  return (
    <div className="filter-bar">
      <button className="catalog-filter-trigger" type="button" onClick={() => setSheetOpen(true)} aria-haspopup="dialog" aria-expanded={sheetOpen}>
        Filtrar y ordenar
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4"/></svg>
      </button>
      <div className="catalog-filter-desktop"><FilterControls/></div>
      {works.status === "error" ? <p className="status status--error" role="alert">No pudimos cargar la lista de obras. Los demás filtros siguen funcionando.</p> : null}
      {sheetOpen ? (
        <div className="catalog-filter-layer" onMouseDown={(event) => { if (event.target === event.currentTarget) setSheetOpen(false); }}>
          <section ref={sheetRef} className="catalog-filter-sheet" role="dialog" aria-modal="true" aria-labelledby="catalog-filter-title">
            <header className="catalog-filter-sheet__head">
              <h2 id="catalog-filter-title">Filtrar y ordenar</h2>
              <button ref={closeButtonRef} type="button" onClick={() => setSheetOpen(false)} aria-label="Cerrar filtros">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
              </button>
            </header>
            <FilterControls mobile/>
            <footer className="catalog-filter-sheet__foot">
              <button type="button" className="catalog-filter-sheet__clear" onClick={() => { setDraft(""); onChange("q", ""); onChange("category", ""); onChange("work", ""); onChange("availability", ""); onChange("sort", "newest"); }}>Limpiar filtros</button>
              <button type="button" className="button" onClick={() => setSheetOpen(false)}>Ver piezas</button>
            </footer>
          </section>
        </div>
      ) : null}
    </div>
  );
}
