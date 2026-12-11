// components/admin/AdminPanel.jsx
// Panel de piezas: lista, alta, edici贸n y eliminaci贸n. Recarga los datos tras cada cambio.
import { useEffect, useRef, useState } from "react";
import { apiDelete } from "../../api/client.js";
import { useApi } from "../../hooks/useApi.js";
import DataState from "../DataState.jsx";
import ProductList from "./ProductList.jsx";
import ProductForm from "./ProductForm.jsx";

export default function AdminPanel({ email, onLogout, logoutError, initialProductSlug }) {
  const products = useApi("/admin/products");
  const works = useApi("/works");
  const categories = useApi("/admin/catalog/categories");
  const initialEditHandled = useRef(false);
  const [editing, setEditing] = useState(null); // null: lista; "new": alta; objeto: edici贸n
  const [notice, setNotice] = useState({ kind: "", text: "" });

  const sessionExpired = products.status === "error" && products.httpStatus === 401;

  useEffect(() => {
    if (initialEditHandled.current || !initialProductSlug || products.status !== "ready") return;
    const target = products.data.find((item) => item.slug === initialProductSlug);
    initialEditHandled.current = true;
    if (target) {
      setEditing(target);
      setNotice({ kind: "success", text: `Editando directamente: ${target.name}.` });
    } else {
      setNotice({ kind: "error", text: "No encontramos esa pieza en administraci贸n. Puedes localizarla en el listado." });
    }
  }, [initialProductSlug, products.status, products.data]痘玘