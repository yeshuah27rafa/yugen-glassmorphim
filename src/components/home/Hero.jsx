import { Link } from "react-router-dom";
import ProductImage from "../art/ProductImage.jsx";
const FALLBACK=[{name:"Objetos que permanecen",category:"FIGURE"},{name:"Ediciones para observar",category:"MANGA"},{name:"Detalles con intención",category:"OBJECT"}];
export default function Hero({products}){
 const pieces=(products?.length?products:FALLBACK).slice(0,3);
 return <section className="portal" aria-labelledby="portal-title">
  <div className="portal__backdrop" aria-hidden="true"><i className="portal__orb portal__orb--one"/><i className="portal__orb portal__orb--two"/><i className="portal__beam"/><i className="portal__grain"/></div>
  <header className="portal__masthead"><span>YUGEN / OBJECTS & CULTURE</span><span>INDEPENDENT CURATED STORE</span><span>PTY · 2026</span></header>
  <div className="portal__intro"><p className="portal__eyebrow"><i/> PIEZAS SELECCIONADAS · SIN PRISA</p>
   <h1 id="portal-title"><span>THE ART OF</span><span className="portal__outline">KEEPING</span><span>WHAT <em>REMAINS.</em></span></h1>
   <div className="portal__under"><p>Objetos nacidos de historias que dejan huella. Una selección de anime, manga y cultura visual para quienes encuentran significado en los detalles.</p><Link to="/catalogo" className="portal__enter">EXPLORAR LA SELECCIÓN <b>↗</b></Link></div>
  </div>
  <div className="portal__specimen"><div className="portal__specimen-label"><span>01—03</span><span>SELECTED OBJECTS</span></div>
   {pieces.map((p,i)=>{const body=<><div className="portal__image">{p.mainImage?<ProductImage image={p.mainImage} product={p} eager/>:<span className="portal__placeholder">0{i+1}</span>}</div><div className="portal__caption"><span>0{i+1} / {p.category||"OBJECT"}</span><strong>{p.name}</strong><small>{p.work?.title||"YUGEN SELECTION"}</small></div></>;return p._id?<Link key={p._id} className={`specimen specimen--${i+1}`} to={`/producto/${p.slug}`}>{body}</Link>:<div key={p.name} className={`specimen specimen--${i+1}`}>{body}</div>})}
   <span className="portal__vertical">A COLLECTION OF THINGS THAT MEAN SOMETHING</span>
  </div><footer className="portal__foot"><span>幽玄 — LO QUE NO SE EXPLICA DEL TODO</span><a href="#seleccion">SCROLL TO DISCOVER ↓</a><span>EST. WITH INTENTION</span></footer>
 </section>
}
