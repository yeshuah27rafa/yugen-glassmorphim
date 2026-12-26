// Menú lateral accesible con categorías y obras cargadas desde la API existente.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import CategoryArtwork from "../home/CategoryArtwork.jsx";

export default function MenuDrawer({ open, onClose, categories, works, isAdmin }) {
  const drawerRef = useRef(null);
  const closeRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open === false) return undefined;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => closeRef.current?.focus(), 20);
    function handleKey(event) {
      if (event.key === "Escape") { onClose(); return; }
      if (event.key !== "Tab" || drawerRef.current === null) return;
      const focusable = [...drawerRef.current.querySelectorAll('a[href], button:not([disabled]), input:not([disabled])')];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (event.shiftKey === false && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
      document.removeEventListener("keydown", handleKey);
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, [open]);


  if (open === false) return null;
  const categoryItems = categories.status === "ready" ? categories.data.filter((item) => item.active !== false) : [];
  function submitSearch(event) {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? "/catalogo?q=" + encodeURIComponent(value) : "/catalogo");
    onClose();
  }
  const workItems = works.status === "ready" ? works.data.filter((item) => item.showOnHome !== false).slice(0, 4) : [];

  return <div className="menu-drawer-layer">
    <button className="menu-drawer-backdrop" type="button" aria-label="Cerrar menú" onClick={onClose}/>
    <aside className="menu-drawer" ref={drawerRef} role="dialog" aria-modal="true" aria-labelledby="menu-drawer-title">
      <header className="menu-drawer__head">
        <div className="menu-drawer__topline"><h2 id="menu-drawer-title">Menú</h2><button ref={closeRef} type="button" className="menu-drawer__close" onClick={onClose}>Cerrar</button></div>
        <Link to="/cuenta" onClick={onClose} className="menu-drawer__account"><span className="menu-drawer__account-mark">Y</span><span><small>Tu espacio</small><strong>Cuenta y solicitudes</strong></span></Link>
      </header>
      <form className="menu-drawer__search" role="search" onSubmit={submitSearch}><label className="sr-only" htmlFor="menu-drawer-search">Buscar piezas y obras</label><input id="menu-drawer-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar piezas y obras"/><button type="submit">Buscar</button></form>
      <nav className="menu-drawer__primary" aria-label="Navegación de la tienda"><Link to="/" aria-current={location.pathname === "/" ? "page" : undefined} onClick={onClose}>Inicio</Link><Link to="/catalogo?sort=newest" aria-current={location.pathname === "/catalogo" && new URLSearchParams(location.search).get("sort") === "newest" ? "page" : undefined} onClick={onClose}>Recién llegadas</Link><Link to="/catalogo" aria-current={location.pathname === "/catalogo" && location.search === "" ? "page" : undefined} onClick={onClose}>Todo el catálogo</Link></nav>
      <section className="menu-drawer__section" aria-labelledby="menu-categories-title">
        <div className="menu-drawer__section-head"><h2 id="menu-categories-title">Categorías</h2><Link to="/catalogo" onClick={onClose}>Ver todas</Link></div>
        {categories.status === "loading" ? <div className="menu-drawer__skeleton" aria-label="Cargando categorías"><span/><span/><span/></div> : null}
        {categories.status === "error" ? <div className="menu-drawer__retry"><p>No pudimos cargar las categorías.</p><button type="button" onClick={categories.reload}>Reintentar</button></div> : null}
        {categories.status === "ready" && categoryItems.length > 0 ? <div className="menu-drawer__categories">{categoryItems.map((item) => <Link key={item.slug} to={`/catalogo?category=${encodeURIComponent(item.slug)}`} aria-current={new URLSearchParams(location.search).get("category") === item.slug ? "page" : undefined} onClick={onClose}><span className="menu-drawer__category-art"><CategoryArtwork category={item}/></span><span>{item.name}</span></Link>)}</div> : null}
        {categories.status === "ready" && categoryItems.length === 0 ? <p className="menu-drawer__empty">Las categorías aparecerán aquí cuando haya piezas publicadas.</p> : null}
      </section>
      <section className="menu-drawer__section" aria-labelledby="menu-works-title">
        <div className="menu-drawer__section-head"><h2 id="menu-works-title">Obras destacadas</h2><Link to="/colecciones" onClick={onClose}>Ver todas</Link></div>
        {works.status === "loading" ? <div className="menu-drawer__skeleton menu-drawer__skeleton--works" aria-label="Cargando obras"><span/><span/><span/></div> : null}
        {works.status === "error" ? <div className="menu-drawer__retry"><p>No pudimos cargar las obras.</p><button type="button" onClick={works.reload}>Reintentar</button></div> : null}
        {works.status === "ready" && workItems.length > 0 ? <div className="menu-drawer__works">{workItems.map((item) => <Link key={item._id} to={`/colecciones/${item.slug}`} aria-current={location.pathname === `/colecciones/${item.slug}` ? "page" : undefined} onClick={onClose}>{item.cover ? <img src={item.cover} alt="" loading="lazy"/> : <span className="menu-drawer__work-placeholder"/>}<span>{item.title}</span></Link>)}</div> : null}
        {works.status === "ready" && workItems.length === 0 ? <p className="menu-drawer__empty">Estamos preparando el índice de obras.</p> : null}
      </section>
      <nav className="menu-drawer__secondary" aria-label="Cuenta y ayuda"><Link to="/cuenta/solicitudes" onClick={onClose}>Mis solicitudes</Link><Link to="/#contacto" onClick={onClose}>Ayuda y contacto</Link><Link to="/manifiesto" onClick={onClose}>Nuestra mirada</Link>{isAdmin ? <><Link to="/admin" onClick={onClose}>Panel de administración</Link><Link to="/admin" onClick={onClose}>Modo edición</Link></> : null}</nav>
      <footer className="menu-drawer__foot"><span>YUGEN · PANAMÁ</span><span>Una pieza, una historia.</span></footer>
    </aside>
  </div>;
}
