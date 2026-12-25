// Control de Favoritos con icono SVG, confirmación visible y opción de deshacer.
import { useState } from "react";
import { Link } from "react-router-dom";
import { useWishlist } from "./WishlistContext.jsx";

function HeartIcon({ filled }) {
  return <svg viewBox="0 0 24 24" width="19" height="19" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M20.8 8.8c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.8 4.8 0 0 1 12 6.2a4.8 4.8 0 0 1 8.8 2.6Z"/></svg>;
}

export default function WishlistToggle({ product, variant = "floating", className = "" }) {
  const { isSaved, toggle } = useWishlist();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const saved = isSaved(product?._id || product?.id);

  async function handleClick(event) {
    event.preventDefault();
    event.stopPropagation();
    if (busy) return;
    setBusy(true);
    setFeedback("");
    const result = await toggle(product);
    if (result?.ok === false) setFeedback(result.message || "No pudimos actualizar Favoritos.");
    else setFeedback(saved ? "Pieza quitada de Favoritos." : "Pieza añadida a Favoritos.");
    setBusy(false);
  }

  async function undo(event) {
    event.preventDefault();
    setBusy(true);
    await toggle(product);
    setFeedback("");
    setBusy(false);
  }

  const label = saved ? "Quitar de Favoritos" : "Añadir a Favoritos";
  return <div className={`wishlist-control wishlist-control--${variant}`}>
    <button type="button" className={`wishlist-toggle wishlist-toggle--${variant}${saved ? " is-saved" : ""}${className ? ` ${className}` : ""}`} aria-label={label} aria-pressed={saved} title={label} disabled={busy} onClick={handleClick}>
      <HeartIcon filled={saved}/>{variant === "inline" ? <span>{saved ? "En Favoritos" : "Añadir a Favoritos"}</span> : null}
    </button>
    {feedback ? <span className="wishlist-toggle__feedback" role="status" aria-live="polite">{feedback} {saved ? <Link to="/favoritos">Ver Favoritos</Link> : <button type="button" onClick={undo} disabled={busy}>Deshacer</button>}</span> : null}
  </div>;
}
