// Acción de compra reutilizable; abre el carrito para revisar la pieza añadida.
import { useState } from "react";
import { Link } from "react-router-dom";
import { addToCart, openCartDrawer } from "../../utils/cartStorage.js";

function BagIcon() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>;
}

export default function AddToCartButton({ productId, availability, onAdded }) {
  const [message, setMessage] = useState("");
  const [added, setAdded] = useState(false);
  const soldOut = availability === "agotado";
  function handleClick() {
    const result = addToCart(productId, 1);
    setMessage(result.ok ? "Pieza añadida al carrito." : result.message);
    setAdded(result.ok);
    if (result.ok) {
      if (onAdded) onAdded();
      openCartDrawer();
    }
  }
  return <div className="add-to-cart">
    <button className="button add-to-cart__button" type="button" onClick={handleClick} disabled={soldOut || productId == null || productId === ""}><BagIcon/>{soldOut ? "No disponible" : "Agregar al carrito"}</button>
    {message ? <div className="add-to-cart__feedback" role="status" aria-live="polite"><p className={added ? "status" : "status status--error"}>{message}</p>{added ? <Link className="link-button" to="/carrito">Ver carrito</Link> : null}</div> : null}
  </div>;
}
