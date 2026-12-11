import { Link } from "react-router-dom";
import ProductImage from "../art/ProductImage.jsx";
const FALLBACK = [
  { name: "Pieza de colección", category: "figura", work: { title: "Edición seleccionada" } },
  { name: "Objeto editorial", category: "manga", work: { title: "Archivo visual" } },
  { name: "Detalle de autor", category: "pin", work: { title: "Serie especial" } }
];
export default function Hero({ products }) {
  const list = (products && products.length ? products : FALLBACK).slice(0, 3);
  return <section id="hero" className="hero" aria-labelledby="hero-title">
    <div className="hero__bg" aria-hidden="true"><span className="hero__kanji" lang="ja">幽玄</span><span className="hero__dots" /><svg className="hero__ink" viewBox="0 0 600 160" preserveAspectRatio="none"><path d="M6 110 C70 20 160 150 250 70 S420 10 470 90 S560 60 594 30" fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="round" /></svg></div>
    <div className="hero__copy"><p className="micro">YUGEN · OBJETOS CON INTENCIÓN</p><h1 id="hero-title" className="hero__title">Hay piezas que merecen quedarse.</h1><p className="hero__lead">Una selección de objetos, ediciones y detalles que conectan con historias que siguen acompañándonos. Descubre cada pieza a tu propio ritmo.</p><div className="hero__actions"><Link className="button" to="/catalogo">Explorar piezas <span aria-hidden="true">↗</span></Link><Link className="text-link" to="/manifiesto">Conoce nuestra mirada</Link></div></div>
    <div className="hero__stage" aria-label="Selección destacada">{list.map((product,index)=>{const classes=["plate--a","plate--b","plate--c"];const content=<><span className="plate__paper"/><span className="plate__img"><ProductImage image={product.mainImage} product={product} eager/></span><span className="plate__tag">{product.work?.title||product.name}</span></>;return product._id?<Link key={product._id} className={`plate ${classes[index]}`} to={`/producto/${product.slug}`} aria-label={product.name}>{content}</Link>:<div key={product.name} className={`plate ${classes[index]}`} aria-hidden="true">{content}</div>;})}<p className="hero__vertical micro" aria-hidden="true">Objetos · historias · conexiones</p></div>
  </section>;
}
