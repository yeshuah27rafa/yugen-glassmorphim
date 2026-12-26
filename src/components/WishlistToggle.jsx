// Control de Favoritos con icono SVG, confirmación visible y opción de deshacer.
import { useState } from "react";
import { Link } from "react-router-dom";
import { useWishlist } from "./WishlistContext.jsx";
import Icon from "./ui/Icon.jsx";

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
      <Icon name="heart" size={19} fill={saved ? "currentColor" : "none"}/>{variant === "inline" ? <span>{saved ? "En Favoritos" : "Añadir a Favoritos"}</span> : null}
    </button>
    {feedback ? <span className="wishlist-toggle__feedback" role="status" aria-live="polite">{feedback} {saved ? <Link to="/favoritos">Ver Favoritos</Link> : <button type="button" onClick={undo} disabled={busy}>Deshacer</button>}</span> : null}
  </div>;
}
