// Página de colección por obra: utiliza portada y descripción administrables y agrupa sus piezas.
import { Link, useLocation, useParams } from "react-router-dom";
import { useApi } from "../hooks/useApi.js";
import DataState from "../components/DataState.jsx";
import ProductCard from "../components/ProductCard.jsx";
import BackLink from "../components/layout/BackLink.jsx";
import PieceArt from "../components/art/PieceArt.jsx";
import { useState } from "react";

function CollectionCover({ work }) {
  const [failed, setFailed] = useState(false);
  if (work.cover && !failed) return <img src={work.cover} alt={`Portada editorial de ${work.title}`} onError={() => setFailed(true)} />;
  return <PieceArt category="otro" seed={work.title} label={`Composición de ${work.title}`} />;
}

export default function Coleccion() {
  const { slug } = useParams();
  const location = useLocation();
  const returnTo = location.state?.returnTo || "/colecciones";
  const work = useApi(`/works/${encodeURIComponent(slug)}`);
  const products = useApi(`/products?work=${encodeURIComponent(slug)}`);

  if (work.status === "loading") return <section className="collection-page"><p className="status status--loading">Cargando colección…</p></section>;
  if (work.status === "error") {
    return <section className="collection-page"><BackLink to={returnTo}>Volver a colecciones</BackLink><h1>Esta colección no está disponible</h1><p className="status status--error">{work.error}</p><Link className="butto���q�^