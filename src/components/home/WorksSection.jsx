// √çndice editorial de obras; cada entrada abre una p√°gina de colecci√≥n propia.
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import DataState from "../DataState.jsx";
import PieceArt from "../art/PieceArt.jsx";
import { toneFor } from "../../utils/artwork.js";

function WorkCover({ work, compact = false }) {
  const [failed, setFailed] = useState(false);
  if (work.cover && !failed) {
    return <img className={compact ? "works__cover" : "collection__cover-image"} src={work.cover} alt="" loading="lazy" onError={() => setFailed(true)} />;
  }
  return <PieceArt category="otro" seed={work.title} className={compact ? "works__cover" : "collection__cover-image"} />;
}

export { WorkCover };

export default function WorksSection({ state }) {
  const ref = useRef(null);
  function tint(work) {
    const tone = toneFor(work.title);
    if (ref.current !== null) {
      ref.current.style.setProperty("--tone-a", tone.a);
      ref.current.style.setProperty("--tone-b", tone.b);
    }
  }
  return (
    <section className="section section--works" id="colecciones" ref={ref} aria-labelledby="works-title">
      <header className="section__head" data-reveal>
        <div>
          <p className="micro">Colecciones</p>
          <h2 id="works-title">Una selecci√≥n por obra.</h2>
        </div>
        <div className="works__intro"><p>No comparten g√©nero ni est√©tica: las une una forma de sentir. Entra a la que te interese.</p><Link className="text-li∂ªßq´^