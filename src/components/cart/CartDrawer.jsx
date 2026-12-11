import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { apiPost } from "../../api/client.js";
import { useCart } from "../../hooks/useCart.js";
import { formatPrice } from "../../utils/format.js";
import ProductImage from "../art/ProductImage.jsx";
import { CART_OPEN_EVENT, removeFromCart, setCartQuantity } from "../../utils/cartStorage.js";

export default function CartDrawer() {
  const lines = useCart();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState({ status: "ready", lines: [], error: "" });
  const [retry, setRetry] = useState(0);
  const closeRef = useRef(null);
  const previousFocus = useRef(null);
  const linesKey = JSON.stringify(lines);
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = useMemo(() => detail.lines.reduce((sum, line) => sum + (!line.missing && line.price !== null ? line.price * line.quantity : 0), 0), [detail.lines]);
  const hasUnpriced = detail.lines.some((line) => !line.missing && line.price === null);

  useEffect(() => {
    function show() {
      previousFocus.current = document.activeElement;
      setOpen(true);
    }
    window.addEventListener(CART_OPEN_EVENT, show);
    return () => window.removeEventListener(CART_OPEN_EVENT, show);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const prior = document.body.style.overflow;
    document.body.style.ove¶»§q«^