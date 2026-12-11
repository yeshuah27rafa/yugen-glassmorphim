// components/layout/Header.jsx
// Encabezado fijo. Izquierda: CatÃ¡logo y Colecciones. Derecha: Buscar, Cuenta y Carrito. MenÃºs con hover, clic, teclado y Escape.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { categoryOptionsFromState } from "../../utils/catalogOptions.js";
import { useIsAdmin } from "../AdminContext.jsx";

export default function Header({ works, categories, cartCount, onOpenCart, wishlistCount = 0, onOpenWishlist }) {
  const [open, setOpen] = useState(null); // shop | col | search | acc | menu | null
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = useIsAdmin();
  const wrapRef = useRef(null);
  const searchRef = useRef(null);
  const closeTimer = useRef(0);
  const workList = works.status === "ready" ? works.data : [];
  const categoryList = categoryOptionsFromState(categories, false);

  useEffect(() => { setOpen(null); }, [location.pathname, location.search]);

  useEffect(() => {
    function onKey(event) { if (event.key === "Escape") setOpen(null); }
    function onDown(event) {
      if (wrapRef.current !== null && wrapRef.current.contains(event.target) === false) setOpen(null);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, []);
¶»§q«^