// Encabezado global: navegación editorial, acceso a compra y búsqueda.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useIsAdmin } from "../AdminContext.jsx";
import MenuDrawer from "./MenuDrawer.jsx";

function Icon({ name, size = 18 }) {
  const props = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false" };
  if (name === "bag") return <svg {...props}><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>;
  if (name === "heart") return <svg {...props}><path d="M20.8 8.8c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.8 4.8 0 0 1 12 6.2a4.8 4.8 0 0 1 8.8 2.6Z"/></svg>;
  if (name === "search") return <svg {...props}><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>;
  if (name === "user") return <svg {...props}><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/></svg>;
  if (name === "home") return <svg {...props}><path d="m3 10 9-7 9 7"/><path d="M5 9v12h14V9M9 21v-7h6v7"/></svg>;
  if (name === "catalog") return <svg {...props}><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>;
  return <svg {...props}><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>;
}

export default function Header({ works, categories, cartCount, onOpenCart, wishlistCount = 0 }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = useIsAdmin();
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => { setSearchOpen(false); closeMenu(); }, [location.pathname, location.search, closeMenu]);
  useEffect(() => { if (searchOpen && searchRef.current) searchRef.current.focus(); }, [searchOpen]);

  useEffect(() => {
    function onKey(event) {
      const target = event.target;
      const typing = target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if (event.key === "/" && typing === false) { event.preventDefault(); setSearchOpen(true); }
      if (event.key === "Escape") setSearchOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function submitSearch(event) {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/catalogo?q=${encodeURIComponent(value)}` : "/catalogo");
    setSearchOpen(false);
  }

  return <>
    <header className="edition-header">
      <div className="edition-header__left">
        <button className="edition-menu-trigger" type="button" onClick={() => setMenuOpen(true)} aria-label="Abrir menú"><Icon name="menu"/><span>Menú</span></button>
        <nav className="edition-header__primary" aria-label="Navegación principal"><Link to="/catalogo">Catálogo</Link><Link to="/colecciones">Obras</Link></nav>
      </div>
      <Link to="/" className="edition-wordmark" aria-label="Yugen, inicio">YUGEN<span>ARCHIVO / PANAMÁ</span></Link>
      <nav className="edition-header__right" aria-label="Tu espacio">
        <button type="button" onClick={() => setSearchOpen(true)} aria-label="Buscar"><Icon name="search"/><span>Buscar</span><kbd>/</kbd></button>
        <Link to="/favoritos" aria-label={`Favoritos, ${wishlistCount} piezas`}><Icon name="heart"/><span>Favoritos</span><b>{wishlistCount}</b></Link>
        <button type="button" onClick={onOpenCart} aria-label={`Carrito, ${cartCount} piezas`}><Icon name="bag"/><span>Carrito</span><b>{cartCount}</b></button>
        <Link to="/cuenta"><Icon name="user"/><span>Cuenta</span></Link>
        {isAdmin ? <Link className="edition-header__admin" to="/admin">Panel</Link> : null}
      </nav>
    </header>
    <div className="edition-mobile-head">
      <button type="button" onClick={() => setMenuOpen(true)} aria-label="Abrir menú"><Icon name="menu"/><span>Menú</span></button>
      <Link to="/" className="edition-wordmark" aria-label="Yugen, inicio">YUGEN<span>ARCHIVO / PANAMÁ</span></Link>
      <button type="button" onClick={() => setSearchOpen(true)} aria-label="Buscar"><Icon name="search"/><span>Buscar</span></button>
    </div>
    <nav className="edition-mobile-nav" aria-label="Navegación móvil">
      <Link to="/" aria-current={location.pathname === "/" ? "page" : undefined}><Icon name="home" size={17}/>Inicio</Link>
      <Link to="/catalogo" aria-current={location.pathname.startsWith("/catalogo") ? "page" : undefined}><Icon name="catalog" size={17}/>Catálogo</Link>
      <Link to="/favoritos" aria-current={location.pathname === "/favoritos" ? "page" : undefined}><Icon name="heart" size={17}/>Favoritos{wishlistCount > 0 ? <b>{wishlistCount}</b> : null}</Link>
      <button type="button" onClick={onOpenCart}><Icon name="bag" size={17}/>Carrito{cartCount > 0 ? <b>{cartCount}</b> : null}</button>
      <Link to="/cuenta" aria-current={location.pathname.startsWith("/cuenta") ? "page" : undefined}><Icon name="user" size={17}/>Cuenta</Link>
    </nav>
    <MenuDrawer open={menuOpen} onClose={closeMenu} categories={categories} works={works} isAdmin={isAdmin}/>
    {searchOpen ? <div className="edition-search" role="dialog" aria-modal="true" aria-label="Buscar en Yugen" onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
      <div className="edition-search__panel">
        <div className="edition-search__top"><span>BUSCAR EN EL ARCHIVO</span><button type="button" onClick={() => setSearchOpen(false)} aria-label="Cerrar búsqueda">Cerrar</button></div>
        <form onSubmit={submitSearch}><label htmlFor="edition-search-input">¿Qué estás buscando?</label><input id="edition-search-input" ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nombre de una obra o pieza…"/><button type="submit">Buscar</button></form>
        <div className="edition-search__suggestions"><Link to="/colecciones" onClick={() => setSearchOpen(false)}>Explorar obras</Link><Link to="/catalogo" onClick={() => setSearchOpen(false)}>Ver catálogo</Link></div>
        <p>Presiona / para abrir · Esc para cerrar</p>
      </div>
    </div> : null}
  </>;
}
