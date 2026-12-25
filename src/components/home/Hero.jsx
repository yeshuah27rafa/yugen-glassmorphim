import { Link } from "react-router-dom";
import ProductImage from "../art/ProductImage.jsx";
const FALLBACK=[{name:"Pin esmaltado",category:"pin",work:{title:"Archivo 01"}},{name:"Manga edición especial",category:"manga",work:{title:"Archivo 02"}},{name:"Mousepad de colección",category:"mousepad",work:{title:"Archivo 03"}}];
export default function Hero({products}){
 const list=(products?.length?products:FALLBACK).slice(0,3);
 return <section id="hero" className="hero80" data-parallax-section aria-labelledby="hero-title">
  <div className="hero80__scene" aria-hidden="true"><div className="hero80__sun" data-parallax="0.16"/><div className="hero80__moon" data-parallax="0.28"/><div className="hero80__grid" data-parallax="0.42"/><div className="hero80__mountains" data-parallax="0.58"><i/><i/><i/></div><div className="hero80__city" data-parallax="0.78"><i/><i/><i/><i/><i/><i/><i/></div><div className="hero80__speedlines"/><div className="hero80__scan"/></div>
  <div className="hero80__topline"><span>YUGEN / PANAMÁ</span><span>SELECTED OBJECTS · 198X SIGNAL</span><span>EST. 2024</span></div>
  <div className="hero80__copy"><p className="hero80__eyebrow"><b/> CULTURA VISUAL / OBJETOS DE COLECCIÓN</p><h1 id="hero-title" className="hero80__title" data-text="OTRA FORMA DE SENTIR">OTRA FORMA<br/><em>DE SENTIR</em></h1><div className="hero80__bottom"><p>Una selección de objetos conectados con historias, atmósferas y mundos que permanecen contigo.</p><Link className="hero80__cta" to="/catalogo"><span>EXPLORAR COLECCIÓN</span><b>↗</b></Link></div></div>
  <div className="hero80__objects"><span className="hero80__objects-label">SEÑAL / 001—003</span>{list.map((product,index)=>{const cls="hero80__object hero80__object--"+(index+1);const content=<><span className="hero80__object-art"><ProductImage image={product.mainImage} product={product} eager/></span><span className="hero80__object-meta"><small>OBJETO 0{index+1}</small><strong>{product.name}</strong><small>{product.work?.title||product.category||"YUGEN ARCHIVE"}</small></span></>;return product._id?<Link key={product._id} className={cls} to={"/producto/"+product.slug}>{content}</Link>:<div key={product.name} className={cls}>{content}</div>})}</div>
  <div className="hero80__footer"><span>FIG. 01 — THE COLLECTION</span><span>SCROLL TO EXPLORE ↓</span><span>09°00' N / 79°30' W</span></div><span className="hero80__vertical" aria-hidden="true">NEON DREAMS · ANALOG HEART</span>
 </section>;
}
