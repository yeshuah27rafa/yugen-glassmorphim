// Archivo editorial de Yugen: una explicación de la mirada detrás de la selección.
import { Link } from "react-router-dom";
import { useApi } from "../hooks/useApi.js";
import { useReveal } from "../hooks/useReveal.js";
import ProductImage from "../components/art/ProductImage.jsx";
import PieceArt from "../components/art/PieceArt.jsx";

const PRINCIPLES = [
  { number: "01", title: "No imponer una lectura", text: "Cada persona llega a una obra desde un lugar distinto. Yugen no pretende decirte qué significa ni cuál es la forma correcta de apreciarla." },
  { number: "02", title: "Elegir con intención", text: "Nos importa el vínculo entre el objeto y el universo del que viene: su lenguaje visual, sus detalles y la sensación que puede conservar." },
  { number: "03", title: "Dejar espacio al hallazgo", text: "La selección puede cruzar géneros, estilos y formatos. Lo que la une no es una etiqueta, sino la posibilidad de que algo te encuentre." }
];

function WorkTile({ work, index }) {
  return (
    <Link className="manifesto-work" to={`/colecciones/${work.slug}`} data-reveal>
      <div className="manifesto-work__image">
        {work.cover ? <img src={work.cover} alt={`Imagen de ${work.title}`} loading="lazy" /> : <PieceArt category="otro" seed={work.title} label={`Composición de ${work.title}`} />}
        <span className="manifesto-work__number">{String(index + 1).padStart(2, "0")}</span>
      </div>
      <div className="manifesto-work__copy">
        <p className="micro">OBRA / {String(index + 1).padStart(2, "0")}</p>
        <h3>{work.title}</h3>
        <p>{work.synopsis || "Una obra que forma parte de nuestro archivo."}</p>
        <span className="manifesto-work__link">Entrar en la colección ↗</span>
      </div>
    </Link>
  );
}

export default function Manifiesto() {
  const works = useApi("/works");
  const featured = useApi("/products/featured");
  useReveal();
  const selected = works.status === "ready" ? works.data.filter((work) => work.showOnHome !== false).slice(0, 3) : [];

  return (
    <article className="manifesto-page">
      <header className="manifesto-page__head">
        <p className="micro">YUGEN / ARCHIVO EDITORIAL 001</p>
        <h1>No queremos decirte qué mirar. Queremos compartir lo que nos hizo detenernos.</h1>
        <p className="manifesto-page__intro">Yugen parte de una idea sencilla: algunas historias no terminan cuando aparece el último crédito. Se quedan en una imagen, un gesto, un mundo o una emoción que buscamos volver a tocar.</p>
        <span className="manifesto-page__folio">UNA MIRADA ABIERTA · PANAMÁ</span>
      </header>

      <section className="manifesto-page__field" aria-label="Una selección de piezas">
        <div className="manifesto-page__field-copy" data-reveal>
          <p className="micro">EL PUNTO DE PARTIDA</p>
          <h2>Un objeto puede ser una forma de volver.</h2>
          <p>No tiene que ser extraordinario para significar algo. Puede ser una pieza pequeña, un diseño que reconoces al instante o un detalle que te devuelve a una escena. Nos interesa ese vínculo, no la idea de acumular por acumular.</p>
          <Link className="text-link" to="/colecciones">Recorrer las colecciones ↗</Link>
        </div>
        <div className="manifesto-page__field-art" data-reveal>
          {featured.status === "ready" && featured.data.length ? featured.data.slice(0, 3).map((product, index) => (
            <div className={`manifesto-page__object manifesto-page__object--${index + 1}`} key={product._id}>
              <ProductImage image={product.mainImage} product={product} />
              <span>{product.name}</span>
            </div>
          )) : <div className="manifesto-page__object manifesto-page__object--fallback"><PieceArt category="otro" seed="Yugen archive" label="Composición abstracta del archivo Yugen" /></div>}
        </div>
      </section>

      <section className="manifesto-page__principles" aria-labelledby="manifesto-principles-title">
        <header data-reveal><p className="micro">NUESTRO CRITERIO</p><h2 id="manifesto-principles-title">Una selección sin una única forma de mirar.</h2></header>
        <div className="manifesto-page__principle-list">
          {PRINCIPLES.map((item) => <article className="manifesto-page__principle" key={item.number} data-reveal><span>{item.number}</span><div><h3>{item.title}</h3><p>{item.text}</p></div></article>)}
        </div>
      </section>

      <section className="manifesto-page__works" aria-labelledby="manifesto-works-title">
        <header data-reveal><p className="micro">EL ARCHIVO ESTÁ EN MOVIMIENTO</p><h2 id="manifesto-works-title">Distintos mundos. Conexiones propias.</h2><p>Estas son algunas de las obras que hoy forman parte del recorrido.</p></header>
        {works.status === "ready" && selected.length ? <div className="manifesto-discover__grid">{selected.map((work, index) => <WorkTile key={work._id} work={work} index={index} />)}</div> : <p className="manifesto-page__empty">{works.status === "error" ? "El archivo no está disponible en este momento." : "Estamos preparando el archivo de obras."}</p>}
        <Link className="manifesto__more" to="/colecciones">Abrir todas las colecciones <span aria-hidden="true">↗</span></Link>
      </section>

      <section className="manifesto-page__meaning" aria-labelledby="manifesto-meaning-title">
        <span className="manifesto-page__meaning-kanji" aria-hidden="true" lang="ja">幽玄</span>
        <div data-reveal><p className="micro">POR QUÉ YŪGEN</p><h2 id="manifesto-meaning-title">Lo que se percibe, aunque no se pueda explicar del todo.</h2><p>Yūgen (幽玄) es una idea estética japonesa asociada con una belleza profunda, sutil y misteriosa. Nos inspira esa capacidad de sugerir más de lo que se muestra y de dejar una impresión que continúa después.</p><p>No la usamos como una definición cerrada ni como una regla para elegir. Es una brújula: mirar con atención, valorar lo que permanece y dejar que cada persona encuentre su propio significado.</p></div>
      </section>

      <footer className="manifesto-page__closing" data-reveal><p className="micro">EL RECORRIDO SIGUE</p><h2>Encuentra aquello que se queda contigo.</h2><Link className="button" to="/catalogo">Explorar la selección</Link></footer>
    </article>
  );
}
