// P谩gina editorial ampliada: profundiza la mirada de Yugen sin sustituir el bloque de portada.
import { useState } from "react";
import { Link } from "react-router-dom";
import BackLink from "../components/layout/BackLink.jsx";
import PieceArt from "../components/art/PieceArt.jsx";
import ProductImage from "../components/art/ProductImage.jsx";
import { useApi } from "../hooks/useApi.js";
import { useReveal } from "../hooks/useReveal.js";

const PRINCIPLES = [
  { number: "01", title: "Conexi贸n", text: "Nos acercamos a una obra por lo que despierta: una imagen que permanece, una atm贸sfera, una idea o una emoci贸n. La pieza es una manera de volver a ese encuentro." },
  { number: "02", title: "Cuidado", text: "Miramos el dise帽o, los materiales y la relaci贸n con su universo. Cada art铆culo debe tener sentido dentro de la selecci贸n, sin necesitar ser raro ni dif铆cil de encontrar." },
  { number: "03", title: "Apertura", text: "Las obras pueden venir de lugares y sensibilidades distintas. No buscamos establecer una jerarqu铆a ni decirte qu茅 debes apreciar; queremos compartir hallazgos y dejar espacio para tu propia lectura." }
];

function WorkCard({ work, index }) {
  const [failed, setFailed] = useState(false);
  return (
    <Link className="manifesto-work" to={`/colecciones/${work.slug}`} data-reveal style={{ "--reveal-delay": `${index * 90}ms` }}>
      <div className="manifesto-work__image">
        {work.cover && !failed
          ? <img src={work.cover} alt={`Port痘玘