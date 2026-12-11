// components/home/EditorialSection.jsx
// Por qu茅 existe Yugen: criterio de selecci贸n. Texto propio, sin atribuir significados a productos concretos.
import { Link } from "react-router-dom";

export default function EditorialSection() {
  return (
    <section className="manifesto" id="manifiesto" aria-labelledby="editorial-title">
      <span className="manifesto__kanji" aria-hidden="true" lang="ja">骞界巹</span>
      <div className="manifesto__body" data-reveal>
        <p className="micro">Por qu茅 existe Yugen</p>
        <h2 id="editorial-title">No vendemos lo que m谩s se pide. Guardamos lo que se queda.</h2>
        <p className="manifesto__lead">
          Yugen es una tienda curada de pines, mangas, figuras y mousepads ligados a obras concretas. La selecci贸n no depende de lo popular ni de lo dif铆cil de conseguir, sino de una conexi贸n real con su est茅tica, su atm贸sfera o su carga simb贸lica.
        </p>
        <dl className="criteria">
          <div><dt>Conexi贸n</dt><dd>Cada pieza responde a una obra espec铆fica, no a una tendencia.</dd></div>
          <div><dt>Criterio</dt><dd>Pocas piezas, y siempre con la raz贸n por la que est谩n aqu铆.</dd></div>
          <div><dt>Atm贸sfera</dt><dd>El objeto conserva algo del tono de la obra que lo inspira.</dd></div>
        </dl>
      </div>
      <aside className="manifesto__def" data-reveal>
        <p className="micro" lang="ja">骞界巹 路 y奴gen</p>
        <p>Lo profundo y sutil; aquello que sugiere m谩s de l痘玘