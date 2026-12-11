import { Link } from "react-router-dom";

const MOMENTS = [
  { number: "01", title: "La imagen", note: "Lo que recuerdas." , shape: "image"},
  { number: "02", title: "La atmósfera", note: "Lo que permanece.", shape: "atmosphere"},
  { number: "03", title: "El vínculo", note: "Lo que haces tuyo.", shape: "connection"}
];

export default function EditorialSection() {
  return (
    <section className="manifesto" id="manifiesto" aria-labelledby="editorial-title">
      <div className="manifesto__rail">
        <span>YUGEN / NOTA 001</span>
        <span>UNA MIRADA, NO UN MANUAL</span>
      </div>
      <div className="manifesto__body" data-reveal>
        <p className="micro">POR QUÉ EXISTE YUGEN</p>
        <h2 id="editorial-title">Hay historias que se quedan.</h2>
        <p className="manifesto__lead">Yugen reúne objetos para volver a ellas. Elegidos por lo que nos hicieron sentir.</p>
        <Link className="manifesto__more" to="/manifiesto">Conoce nuestra mirada <span aria-hidden="true">↗</span></Link>
      </div>
      <div className="manifesto__moments" aria-label="Lo que inspira nuestra selección">
        {MOMENTS.map((item) => (
          <article className={`manifesto__moment manifesto__moment--${item.shape}`} key={item.number}>
            <div className="manifesto__art" aria-hidden="true"><span /><i /><b /></div>
            <div className="manifesto__moment-copy"><span>{item.number}</span><h3>{item.title}</h3><p>{item.note}</p></div>
          </article>
        ))}
      </div>
      <aside className="manifesto__signature" aria-label="Yugen">
        <span className="manifesto__signature-kanji" lang="ja" aria-hidden="true">幽玄</span>
        <p>YŪGEN</p>
      </aside>
    </section>
  );
}
