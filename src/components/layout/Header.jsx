// Encabezado global: navegación editorial, acceso a compra y búsqueda.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useIsAdmin } from "../AdminContext.jsx";
import MenuDrawer from "./MenuDrawer.jsx";
import Icon from "../ui/Icon.jsx";
import { Dialog } from "../ui/primitives.jsx";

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
    <Dialog open={searchOpen} title="Buscar en el archivo" description="Encuentra una obra o pieza dentro de Yugen." className="edition-search" onClose={() => setSearchOpen(false)}>
      <div className="edition-search__panel">
        <form onSubmit={submitSearch}><label htmlFor="edition-search-input">¿Qué estás buscando?</label><input id="edition-search-input" ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nombre de una obra o pieza…"/><button type="submit">Buscar</button></form>
        <div className="edition-search__suggestions"><Link to="/colecciones" onClick={() => setSearchOpen(false)}>Explorar obras</Link><Link to="/catalogo" onClick={() => setSearchOpen(false)}>Ver catálogo</Link></div>
        <button className="edition-search__close" type="button" onClick={() => setSearchOpen(false)}>Cerrar búsqueda <Icon name="close" size={16}/></button>
      </div>
    </Dialog>
  </>;
}
