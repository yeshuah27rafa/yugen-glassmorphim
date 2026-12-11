// components/Layout.jsx
// Estructura comÃºn de todas las pÃ¡ginas: encabezado fijo con carrito, contenido y pie.
import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { apiGet } from "../api/client.js";
import { useApi } from "../hooks/useApi.js";
import { useCart } from "../hooks/useCart.js";
import { AdminContext } from "./AdminContext.jsx";
import { CatalogProvider } from "./CatalogContext.jsx";
import Header from "./layout/Header.jsx";
import Footer from "./layout/Footer.jsx";
import CartDrawer from "./cart/CartDrawer.jsx";
import { openCartDrawer } from "../utils/cartStorage.js";
import WishlistDrawer from "./WishlistDrawer.jsx";
import { WishlistProvider, openWishlistDrawer, useWishlist } from "./WishlistContext.jsx";

function LayoutContent() {
  const wishlist = useWishlist();
  const location = useLocation();
  const cartLines = useCart();
  const works = useApi("/works");
  const categories = useApi("/catalog/categories");
  const [isAdmin, setIsAdmin] = useState(false);
  const cartCount = cartLines.reduce((sum, line) => sum + line.quantity, 0);

  // Al cambiar de pÃ¡gina, el foco va al contenido principal (teclado y lectores de pantalla).
  useEffect(() => {
    const main = document.getElementById("main");
    if (main !== null) main.focus({ preventScroll: true });
    if (location.hash === "") window.scrollTo({ top: 0 });
  }, [location.pathname]);

  // La tienda es una sola: si hay sesiÃ³n de admin¶»§q«^