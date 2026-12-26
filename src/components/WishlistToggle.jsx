// Control de Favoritos con icono Lucide, confirmación visible y opción de deshacer.
import { useState } from "react";
import { Link } from "react-router-dom";
import { useWishlist } from "./WishlistContext.jsx";
import Icon from "./ui/Icon.jsx";
import { Toast } from "./ui/primitives.jsx";

export default function WishlistToggle({ product, variant = "floating", className = "" }) {
  const { isSaved, toggle } = useWishlist();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [feedbackKind, setFeedbackKind] = useState("success");
  const [feedbackAction, setFeedbackAction] = useState("");
  const saved = isSaved(product?._id || product?.id);

  async function handleClick(event) {
    event.preventDefault();
    event.stopPropagation();
    if (busy === true) return;
    setBusy(true);
    setFeedback("");
    const result = await toggle(product);
    if (result?.ok === false) { setFeedback(result.message || "No pudimos actualizar Favoritos."); setFeedbackKind("error"); setFeedbackAction(""); }
    else { setFeedback(saved ? "Pieza quitada de Favoritos." : "Pieza añadida a Favoritos."); setFeedbackKind("success"); setFeedbackAction(saved ? "undo" : "view"); }
    setBusy(false);
  }

  async function undo(event) {
    event.preventDefault();
    setBusy(true);
    const result = await toggle(product);
    if (result?.ok === false) { setFeedback(result.message || "No pudimos restaurar la pieza."); setFeedbackKind("error"); setFeedbackAction(""); }
    else { setFeedback(""); setFeedbackAction(""); }
    setBusy(false);
  }

  const label = saved ? "Quitar de Favoritos" : "Añadir a Favoritos";
  return <div className={`wishlist-control wishlist-control--${variant}`}>
    <button type="button" className={`wishlist-toggle wishlist-toggle--${variant}${saved ? " is-saved" : ""}${className ? ` ${className}` : ""}`} aria-label={label} aria-pressed={saved} title={label} disabled={busy} onClick={handleClick}>
      <Icon name="heart" size={19} fill={saved ? "currentColor" : "none"}/>{variant === "inline" ? <span>{saved ? "En Favoritos" : "Añadir a Favoritos"}</span> : null}
    </button>
    {feedback ? <div className="wishlist-toggle__feedback"><Toast kind={feedbackKind} onClose={() => { setFeedback(""); setFeedbackAction(""); }}><span>{feedback}</span>{feedbackAction === "view" ? <Link to="/favoritos">Ver Favoritos</Link> : null}{feedbackAction === "undo" ? <button type="button" onClick={undo} disabled={busy}>Deshacer</button> : null}</Toast></div> : null}
  </div>;
}
