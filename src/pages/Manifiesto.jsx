import { Link } from "react-router-dom";
import { useApi } from "../hooks/useApi.js";
import ProductImage from "../components/art/ProductImage.jsx";

const PRINCIPLES = [
  { number: "I", title: "LA FILOSOFÍA DEL VACÍO // 余白の美", body: "Yūgen evoca lo que permanece oculto a simple vista: la sutileza, la sombra y el detalle. No replicamos mercancía; custodiamos piezas de archivo numeradas bajo curaduría artesanal.", note: "Una belleza que sugiere." },
  { number: "II", title: "EL OFICIO DE LA SERIGRAFÍA // 職人の技", body: "Cada pieza es procesada en papel Hahnemühle FineArt de 310 g/m² libre de ácido. Capa por capa de tinta pigmentada, curada a mano y verificada contra la master original de archivo.", note: "El cuidado en cada capa." },
  { number: "III", title: "EL COMPROMISO NUMERADO // 認証と継承", body: "Cada edición está estrictamente limitada. Su tirada original, el sello de lacre y el Certificado de Autenticidad (COA) digital y físico acompañan la pieza.", note: "Una pieza con historia propia." }
];

export default function Manifiesto() {
  const works = useApi("/works");
  const featured = useApi("/products/featured");
  const pieces = (featured.data || []).slice(0, 3);

  return <article className="reference-manifesto">
    <header className="reference-manifesto__hero">
      <div className="reference-manifesto__hero-copy">
        <p className="reference-eyebrow">YŪGEN / MANIFIESTO · EDICIÓN II</p>
        <h1>EL MANIFIESTO YŪGEN <span>// 幽玄の美学</span></h1>
        <p className="reference-manifesto__subtitle">La profundidad de lo invisible, la permanencia de la obra de culto.</p>
        <p className="reference-manifesto__edition">Edición II · Santuario de Arte, Archivo y Coleccionismo</p>
        <p className="reference-manifesto__body">YŪGEN no es un catálogo efímero. Es un santuario de preservación gráfica dedicado a las visiones que marcaron el imaginario analógico y digital: la memoria de Lain, la melancolía de Violet, el vértigo de Mima. Obras numeradas, impresas en papel de algodón de 310 g con serigrafía multicapa, concebidas para perdurar más allá de la pantalla.</p>
      </div>
      <div className="reference-manifesto__landscape" aria-hidden="true"><span>幽玄</span><i>深奥なる美</i></div>
    </header>

    <section className="reference-manifesto__principles" aria-label="Principios de Yūgen">
      {PRINCIPLES.map((principle) => <article className="reference-manifesto__principle" key={principle.number}>
        <p className="reference-eyebrow">{principle.number} / ARCHIVO YŪGEN</p>
        <h2>{principle.title}</h2>
        <p>{principle.body}</p>
        <span>{principle.note}</span>
      </article>)}
    </section>

    {pieces.length ? <section className="reference-manifesto__selection">
      <p className="reference-eyebrow">OBRAS DEL ARCHIVO</p>
      <div>{pieces.map((product) => <Link to={`/producto/${product.slug}`} key={product._id} aria-label={`Ver ${product.name}`}><ProductImage image={product.mainImage} product={product}/></Link>)}</div>
    </section> : null}

    <footer className="reference-manifesto__cta">
      <strong>Explora la Selección Activa — 003</strong>
      <div><Link className="reference-button" to="/catalogo">VER CATÁLOGO DE EDICIONES</Link><Link className="reference-button reference-button--outline" to="/colecciones">LEER CRÓNICA DE PRESERVACIÓN</Link></div>
    </footer>
    {works.status === "error" ? <p className="reference-manifesto__quiet">El archivo se está actualizando.</p> : null}
  </article>;
}
