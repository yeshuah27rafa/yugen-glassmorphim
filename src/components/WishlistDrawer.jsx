import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import ProductImage from "./art/ProductImage.jsx";
import { formatPrice } from "../utils/format.js";
import { useWishlist, WISHLIST_OPEN_EVENT } from "./WishlistContext.jsx";

export default function WishlistDrawer() {
  const { items, count, remove, syncError } = useWishlist();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const closeRef = useRef(null);
  const previousFocus = useRef(null);

  useEffect(() => {
    function show() { previousFocus.current = document.activeElement; setOpen(true); }
    window.addEventListener(WISHLIST_OPEN_EVENT, show);
    return () => window.removeEventListener(WISHLIST_OPEN_EVENT, show);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const prior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => closeRef.current?.focus(), 20);
    function onKey(event) {
      if (event.key === "Escape") { setOpen(false); return; }
      if (event.key !== "Tab") return;
      const dialog = document.querySelector(".wishlist-drawer");
      if (!dialog) return;
      const focusable = [...dialog.querySelectorAll('a[href], button:not([disabled])')];
      if (!focusable.length) { event.preventDefault(); return; }
      if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable.at(-1).focus(); }
¶»§q«^