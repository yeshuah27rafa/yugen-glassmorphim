// Carrito: revisa precios y disponibilidad actuales. Para solicitar hace falta una cuenta.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiGet, apiPost, clienteGet, setCustomerCsrfToken } from "../../api/client.js";
import { useCart } from "../../hooks/useCart.js";
import { formatPrice } from "../../utils/format.js";
import { removeFromCart, setCartQuantity } from "../../utils/cartStorage.js";
import ProductImage from "../../components/art/ProductImage.jsx";
import BackLink from "../../components/layout/BackLink.jsx";

export default function Carrito() {
  const lines = useCart();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(() => ({ status: lines.length ? "loading" : "ready", lines: [], error: "" }));
  const [retryKey, setRetryKey] = useState(0);
  const [loggedIn, setLoggedIn] = useState(null);
  const [sessionError, setSessionError] = useState("");
  const [sessionRetry, setSessionRetry] = useState(0);
  const [contact, setContact] = useState(null);
  const linesKey = JSON.stringify(lines);
  const totalUnits = lines.reduce((sum, line) => sum + line.quantity, 0);

  // Datos actuales de cada pieza (precio, disponibilidad). Se vuelve a pedir si cambia el carrito.
  useEffect(() => {
    let active = true;
    if (lines.length === 0) {
      setDetail({ status: "ready", lines: [], error: "" });
      return undefined;
    }
    setDetail({ status: "loading", lines: [], error: "" });
¶»§q«^