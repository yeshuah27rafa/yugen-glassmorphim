import { Link } from "react-router-dom";

const SIGNALS = [
  { number: "01", title: "Una imagen", text: "Un detalle visual que sigue apareciendo en la memoria." },
  { number: "02", title: "Una atmósfera", text: "El tono de una obra, incluso cuando ya terminó." },
  { number: "03", title: "Una conexión", text: "Algo personal que cada quien reconoce a su manera." }
];

export default function EditorialSection() {
  return (
    <section className="manifesto" id="manifiesto" aria-labelledby="editorial-title">
      <div className="manifesto__rail">
        <span>YUGEN / NOTA 001</span>
        <span>POR QUÉ EXISTIMOS</span>
      </div>
      <div className="manifesto__body" data-reveal>
        <p className="micro">No es una tienda de tendencias.</p>
        <h2 id="editorial-title">Hay cosas que una historia deja contigo.</h2>
        <p className="manifesto__lead">
          Yugen existe para acercar esas conexiones a lo cotidiano. Reunimos objetos vinculados a obras que nos dejan una imagen, una atmósfera o una sensación difícil de poner en palabras. No para explicar lo que debes sentir, sino para que puedas volver a encontrarlo.
        </p>
        <div className="manifesto__signals">
          {SIGNALS.map((item) => (
            <article className="manifesto__signal" key={item.number}>
              <span>{item.number}</span>
              <div><h3>{item.title}</h3><p>{item.text}</p></div>
            </article>
          ))}
        </div>
        <Link className="manifesto__more" to="/manifiesto">Conoce nuestra mirada <span aria-hidden="true">↗</span></Link>
      </div>
      <aside className="manifesto__signature" data-reveal>
        <span className="manifesto__signature-kanji" lang="ja" aria-hidden="true">幽玄</span>
        <p>YŪGEN</p>
        <span>LO QUE PERMANECE MÁS ALLÁ DE LO EVIDENTE.</span>
      </aside>
    </section>
  );
}
