import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Heart, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";

import { WishlistProvider, useWishlist } from "../WishlistContext.jsx";
import { ShopProvider, money, useShop } from "../Shop.jsx";

function Brand({ home }) {
  return <Link to="/" className="brand" aria-label="Yūgen Santuario · Inicio">
    <span lang="ja">幽玄</span><span>YŪGEN<small>SANTUARIO{!home && " / ARCHIVO"}</small></span>
  </Link>;
}
const sections = [["Catálogo","/catalogo"], ["Colecciones","/colecciones"], ["Obras","/#obras"], ["Manifiesto","/manifiesto"], ["Tienda","/contacto"]];
function Header() {
  const { count, total, content } = useShop();
  const { count: saved, account } = useWishlist();
  const { pathname, hash, search } = useLocation();
  const home = pathname === "/";
  const [panel, open] = useState("");
  const navigate = useNavigate();
  useEffect(() => {
    open("");
    document.getElementById("main")?.focus({preventScroll:true});
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  function searchCatalog(e) {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get("q").trim();
    if (q) { navigate("/catalogo?q=" + encodeURIComponent(q)); open(""); }
  }
  return <header className={"mast" + (home ? " home-bar" : "")} onKeyDown={e => { if (e.key === "Escape") open(""); }}>
    {home && <div className="edition">{content.heroKicker || "EDICIÓN II · SANTUARIO DE ARTE Y COLECCIONISMO"}</div>}
    <div className="bar wrap">
      <button className="icon hamburger" aria-label="Menú" aria-expanded={panel === "menu"} onClick={() => open(panel === "menu" ? "" : "menu")}>{panel === "menu" ? <X/> : <Menu/>}</button>
      <Brand home={home}/>
      <nav aria-label="Principal" className={panel === "menu" ? "expanded" : ""}>
        {sections.map(([title, path]) => <Link key={path} to={path} onClick={() => open("")} aria-current={pathname + hash === path || pathname.startsWith(path + "/") || (pathname.startsWith("/producto/") && path === "/catalogo") ? "page" : undefined}>{title}</Link>)}
      </nav>
      <div className="utilities">
        <button className="icon" aria-label="Buscar" aria-expanded={panel === "search"} onClick={() => open(panel === "search" ? "" : "search")}>{panel === "search" ? <X/> : <Search/>}</button>
        <Link aria-label={"Lista de deseos, " + saved} to="/favoritos"><Heart/><span>({saved})</span></Link>
        <Link aria-label={"Bolsa de compra, " + count} to="/carrito"><ShoppingBag/><span>({count}<i> · {money(total)}</i>)</span></Link>
        <Link aria-label="Mi cuenta" to={account ? "/cuenta" : "/cuenta/entrar"}><UserRound/><em>Mi cuenta</em></Link>
      </div>
    </div>
    {panel === "search" && <form role="search" className="find wrap" onSubmit={searchCatalog}>
      <input name="q" type="search" autoFocus aria-label="Buscar piezas o colecciones" defaultValue={new URLSearchParams(search).get("q") || ""} required placeholder="Buscar por pieza, serie o colección…"/>
      <button className="btn gold">Buscar</button></form>}
  </header>;
}
function Store() {
  return <>
    <a className="skip-link" href="#main">Saltar al contenido</a>
    <Header/>
    <main id="main" tabIndex={-1}><Outlet/></main>
    <footer className="site-foot"><div className="wrap"><Brand home/>
      <div><b>Archivo</b><Link to="/catalogo">Catálogo</Link><Link to="/colecciones">Colecciones</Link><Link to="/manifiesto">Manifiesto</Link></div>
      <div><b>Coleccionista</b><Link to="/favoritos">Lista de deseos</Link><Link to="/carrito">Bolsa de compra</Link><Link to="/cuenta/entrar">Mi cuenta</Link></div>
      <div><b>Yūgen Panamá</b><Link to="/contacto">Contacto</Link><Link to="/contacto#entregas">Envíos y retiros</Link><Link to="/manifiesto#proceso">Proceso de archivo</Link></div>
      <small>© YŪGEN SANTUARIO · 幽玄  · Catálogo de prueba · Sin cobros</small>
    </div></footer>
  </>;
}
export default function StoreLayout() {
  return <WishlistProvider><ShopProvider><Store/></ShopProvider></WishlistProvider>;
}
