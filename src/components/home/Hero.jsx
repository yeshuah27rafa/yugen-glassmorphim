import { Link } from "react-router-dom";
import ProductImage from "../art/ProductImage.jsx";

export default function Hero({ products }) {
  const product = products?.[0] || null;
  return (
    <section id="hero" className="hero80 hero80--editorial" aria-labelledby="hero-title">
      <div className="hero80__ambient" aria-hidden="true"><span/><span/><span/></div>
      <div className="hero80__masthead"><span>YUGEN / ARCHIVE STORE</span><span>OBJECTS WITH AN AFTERIMAGE</span><span>PTY · 09°00'N</span></div>
      <div className="hero80__editorial-copy">
        <p className="hero80__eyebrow"><b/> CURATED OBJECTS / ANIME CULTURE</p>
        <h1 id="hero-title">AFTER<br/><em>IMAGE</em><sup>001</sup></h1>
        <p className="hero80__intro">No todo termina cuando la pantalla se apaga. Algunas historias encuentran otra forma de quedarse.</p>
        <div className="hero80__actions"><Link className="hero80__cta" to="/catalogo">ENTRAR AL ARCHIVO <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg></Link><span className="hero80__edition">A CURATED UNIVERSE<br/>VOL. 01 — 198X / NOW</span></div>
      </div>
      <div className="hero80__feature" aria-label="Pieza seleccionada">
        <div className="hero80__feature-frame">
          {product ? <Link to={product.slug ? `/producto/${product.slug}` : "/catalogo"} className="hero80__feature-image"><ProductImage image={product.mainImage} product={product} eager/></Link> : <div className="hero80__feature-placeholder"><span>YŪGEN</span><small>SELECTED OBJECT</small></div>}
          <span className="hero80__feature-index">FIG. 001 / SELECTED OBJECT</span>
        </div>
        <div className="hero80__feature-caption"><div><small>THE ARCHIVE / CURRENT SIGNAL</small><strong>{product?.name || "Objetos que permanecen"}</strong></div><Link to={product?.slug ? `/producto/${product.slug}` : "/catalogo"} aria-label="Ver pieza"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg></Link></div>
      </div>
      <div className="hero80__bottomline"><span>SCROLL TO DISCOVER</span><span>NOT MERCH. MEMORY.</span><span>01 — 07</span></div>
    </section>
  );
}
