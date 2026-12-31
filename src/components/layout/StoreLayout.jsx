import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, Heart, Menu, Search, UserRound } from "lucide-react";
import { WishlistProvider, useWishlist } from "../WishlistContext.jsx";
import { Modal, ShopProvider, useShop } from "../Shop.jsx";

const sections = [["Catálogo","/catalogo"], ["Colecciones","/colecciones"], ["Obras","/obras"], ["Manifiesto","/manifiesto"]];
function Brand() {
  return <Link to="/" className="wordmark" aria-label="Yūgen Santuario · Inicio">YŪGEN <span lang="ja">/ 幽玄</span></Link>;
}
function Header() {
  const { count, workState } = useShop();
  const { count: saved, account } = useWishlist();
  const { pathname, hash, search } = useLocation();
  const [panel, open] = useState("");
  const [compact, setCompact] = useState(false);
  const navigate = useNavigate();
  const profile = account ? "/cuenta" : "/cuenta/entrar";
  useEffect(() => {
    const scroll = () => setCompact(window.scrollY > 100);
    scroll();
    window.addEventListener("scroll",scroll,{passive:true});
    return () => window.removeEventListener("scroll",scroll);
  },[]);
  useEffect(() => {
    open("");
    document.getElementById("main")?.focus({preventScroll:true});
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  function searchCatalog(e) {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get("q").trim();
    if (q) { navigate("/catalogo?q=" + encodeURIComponent(q)); open(""); window.scrollTo(0,0); }
  }
  const links = sections.map(([title, path],i) => <NavLink key={path} to={path} onClick={() => open("")}><sup>0{i+1}</sup>{title}</NavLink>);
  return <header className={"index-bar"+(compact?" condensed":"")}>
    <Brand/><span className="place">{compact ? "幽玄  /  ARCHIVO" : "SANTUARIO  —  PANAMÁ"}</span>
    <nav aria-label="Principal">{links}</nav>
    <div className="index-tools">
      <button aria-label="Buscar" onClick={() => open("search")}><Search/></button>
      <Link aria-label="Mi cuenta" to={profile}><UserRound/></Link>
      <Link aria-label={"Lista de deseos, " + saved} to="/favoritos"><Heart fill={saved ? "currentColor" : "none"}/></Link>
      <Link className="bag-link" aria-label={"Bolsa de compra, " + count} to="/carrito">Bolsa ({count})</Link>
      <button aria-label="Menú" onClick={() => open("menu")}><Menu/></button>
    </div>
    {panel && <Modal className="index-drawer" close={() => open("")} title={panel==="menu" ? "Menú" : "Buscar"}>
      <Brand/>
      <form role="search" onSubmit={searchCatalog}>
        <input name="q" type="search" autoFocus={panel==="search"} aria-label="Buscar piezas o colecciones" defaultValue={new URLSearchParams(search).get("q") || ""} required placeholder="Buscar piezas, obras, colecciones…"/>
        <button aria-label="Enviar búsqueda"><ArrowUpRight/></button>
      </form>
      {panel==="menu" ? <><nav>{links}<Link to="/contacto"><sup>05</sup>Contacto</Link></nav>
        <Link to={profile}>Mi cuenta ↗</Link><Link to="/favoritos">Favoritos ({saved}) ↗</Link><Link to="/carrito">Bolsa ({count}) ↗</Link></> :
        <><p className="micro">Explorar por obra</p>{workState.data?.map(w=><Link key={w._id} to={"/obras/"+w.slug}>{w.name} ↗</Link>)}</>}
    </Modal>}
  </header>;
}
function Store() {
  const {pathname} = useLocation();
  return <>
    <a className="skip-link" href="#main">Saltar al contenido</a>
    <Header/>
    <main id="main" tabIndex={-1}><div className="chapter" key={pathname}><Outlet/></div></main>
    <footer className="archive-foot"><Brand/>
      <div><b>Archivo</b>{sections.map(([label,to])=><Link key={to} to={to}>{label}</Link>)}</div>
      <div><b>Coleccionista</b><Link to="/favoritos">Favoritos</Link><Link to="/carrito">Bolsa</Link><Link to="/cuenta">Mi cuenta</Link></div>
      <div><b>Panamá</b><Link to="/contacto">Contacto</Link><Link to="/contacto#entregas">Envíos y retiros</Link><Link to="/manifiesto#proceso">Conservación</Link></div>
      <small>© YŪGEN SANTUARIO · 幽玄　 /　 Catálogo de prueba · Sin cobros</small>
    </footer>
  </>;
}
export default function StoreLayout() {
  return <WishlistProvider><ShopProvider><Store/></ShopProvider></WishlistProvider>;
}
