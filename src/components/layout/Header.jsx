// Encabezado de Selección 003. Conserva navegación, sesión, carrito y favoritos reales.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useIsAdmin } from "../AdminContext.jsx";
import MenuDrawer from "./MenuDrawer.jsx";
import Icon from "../ui/Icon.jsx";
import { Dialog } from "../ui/primitives.jsx";

export default function Header({ works, categories, cartCount, onOpenCart, wishlistCount = 0, onOpenWishlist }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = useIsAdmin();
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => { setSearchOpen(false); closeMenu(); }, [location.pathname, location.search, closeMenu]);
  useEffect(() => { if (searchOpen) searchRef.current?.focus(); }, [searchOpen]);

  useEffect(() => {
    function onKey(event) {
      const target = event.target;
      const typing = target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if (event.key === "/" && !typing) { event.preventDefault(); setSearchOpen(true); }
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
    <div className="s003-topline">EDICIÓN II · SANTUARIO DE ARTE Y COLECCIONISMO</div>
    <header className="s003-header">
      <Link to="/" className="s003-brand" aria-label="Yugen, inicio"><span className="s003-brand__kanji">幽玄</span><span><strong>YUGEN</strong><small>ARCHIVO</small></span></Link>
      <nav className="s003-header__links" aria-label="Navegación principal">
        <Link to="/catalogo" aria-current={location.pathname.startsWith("/catalogo") ? "page" : undefined}>CATÁLOGO</Link>
        <Link to="/colecciones" aria-current={location.pathname.startsWith("/colecciones") ? "page" : undefined}>COLECCIONES</Link>
        <Link to="/obras" aria-current={location.pathname.startsWith("/obras") ? "page" : undefined}>OBRAS</Link><Link to="/manifiesto">MANIFIESTO</Link><Link to="/catalogo">TIENDA</Link>
      </nav>
      <div className="s003-header__actions">
        <button type="button" aria-label="Buscar" onClick={() => setSearchOpen(true)}><Icon name="search" size={17}/></button>
        <button type="button" aria-label={`Favoritos, ${wishlistCount}`} onClick={onOpenWishlist}><Icon name="heart" size={17}/><b>{wishlistCount}</b></button>
        <button type="button" aria-label={`Bolsa, ${cartCount}`} onClick={onOpenCart}><Icon name="bag" size={17}/><b>{cartCount}</b></button>
        <Link to="/cuenta"><Icon name="user" size={17}/><span>MI CUENTA</span></Link>
        {isAdmin ? <Link to="/admin" className="s003-admin-link">ADMIN</Link> : null}
      </div>
      <button className="s003-mobile-menu" type="button" onClick={() => setMenuOpen(true)} aria-label="Abrir menú"><Icon name="menu" size={20}/></button>
    </header>
    <nav className="s003-mobile-nav" aria-label="Navegación móvil"><Link to="/">INICIO</Link><Link to="/catalogo">CATÁLOGO</Link><Link to="/obras">OBRAS</Link><Link to="/favoritos">FAVORITOS ({wishlistCount})</Link><button type="button" onClick={onOpenCart}>BOLSA ({cartCount})</button></nav>
    <MenuDrawer open={menuOpen} onClose={closeMenu} categories={categories} works={works} isAdmin={isAdmin}/>
    <Dialog open={searchOpen} title="Buscar en el archivo" description="Encuentra una obra o pieza dentro de Yugen." className="s003-search-dialog" onClose={() => setSearchOpen(false)}>
      <form className="s003-search-form" onSubmit={submitSearch}><label htmlFor="s003-search">¿Qué estás buscando?</label><input id="s003-search" ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nombre de una obra o pieza…"/><button type="submit">Buscar</button></form>
    </Dialog>
  </>;
}
