// pages/Admin.jsx
// Administración: comprueba la sesión y muestra el login o el panel con sus secciones.
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiGet, apiPost, setCsrfToken } from "../api/client.js";
import AdminLogin from "../components/admin/AdminLogin.jsx";
import AdminPanel from "../components/admin/AdminPanel.jsx";
import AdminCatalogManager from "../components/admin/AdminCatalogManager.jsx";
import AdminWorks from "../components/admin/AdminWorks.jsx";
import AdminOperations from "../components/admin/AdminOperations.jsx";
import { useSetIsAdmin } from "../components/AdminContext.jsx";
import AdminSectionNavigation from "../components/layout/AdminSectionNavigation.jsx";

const SECTIONS = [
  { key: "resumen", label: "Resumen" },
  { key: "piezas", label: "Piezas" },
  { key: "inventario", label: "Inventario" },
  { key: "pedidos", label: "Pedidos" },
  { key: "clientes", label: "Clientes" },
  { key: "proveedores", label: "Proveedores" },
  { key: "colecciones", label: "Colecciones" },
  { key: "contenido", label: "Contenido" },
  { key: "reportes", label: "Reportes" },
  { key: "categorias", label: "Categorías" },
  { key: "obras", label: "Obras" }
];

export default function Admin() {
  const [searchParams, setSearchParams] = useSearchParams();
  const setGlobalAdmin = useSetIsAdmin();
  const [session, setSession] = useState({ status: "checking", email: "" });
  const [firstAdmin, setFirstAdmin] = useState({ available: false, email: "" });
  const [logoutError, setLogoutError] = useState("");
  const initialSection = SECTIONS.some((item) => item.key === searchParams.get("section")) ? searchParams.get("section") : "resumen";
  const [section, setSection] = useState(initialSection);
  const initialProductSlug = searchParams.get("edit") || "";

  // Limpia filtros anteriores y aplica los del indicador que abrió el módulo.
  function goToSection(key, filters = {}) {
    if (key !== section && document.querySelector(".admin-page [data-unsaved=true]") &&
        !window.confirm("Hay cambios sin guardar. ¿Salir y descartarlos?")) return;
    setSection(key);
    window.scrollTo(0,0);
    const next = new URLSearchParams(searchParams);
    next.set("section", key);
    ["edit", "id", "status", "filter", "availability", "stock", "days"].forEach((name) => next.delete(name));
    Object.entries(filters).forEach(([name, value]) => { if (value !== "") next.set(name, value); });
    setSearchParams(next, { replace: true });
  }

  useEffect(() => {
    document.title = "Administración · Yugen";
    let meta = document.querySelector('meta[name="robots"]');
    if (meta === null) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "robots");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", "noindex, nofollow");
    return () => {
      document.title = "Yugen · Anime y manga con criterio";
      meta.setAttribute("content", "index, follow");
    };
  }, []);

  useEffect(() => {
    apiGet("/auth/me")
      .then((data) => {
        setCsrfToken(data.csrfToken);
        setSession({ status: "in", email: data.email });
        setGlobalAdmin(true);
      })
      .catch(() => {
        setCsrfToken("");
        setSession({ status: "out", email: "" });
        setGlobalAdmin(false);
        apiGet("/auth/first-admin/available").then((data) => setFirstAdmin({ available: data.available === true, email: data.email || "" })).catch(() => setFirstAdmin({ available: false, email: "" }));
      });
  }, [setGlobalAdmin]);

  function handleLogin(data) {
    setLogoutError("");
    setCsrfToken(data.csrfToken);
    setSession({ status: "in", email: data.email });
    setGlobalAdmin(true);
  }

  // Solo se muestra la sesión como cerrada si el servidor lo confirma o si la sesión ya caducó (401).
  async function handleLogout() {
    setLogoutError("");
    try {
      await apiPost("/auth/logout");
    } catch (failure) {
      if (failure.status !== 401) {
        setLogoutError("No pudimos cerrar la sesión en el servidor. Tu sesión sigue activa; inténtalo de nuevo.");
        return;
      }
    }
    setCsrfToken("");
    setSession({ status: "out", email: "" });
    setGlobalAdmin(false);
  }

  if (session.status === "checking") return <section className="admin-page"><p className="status">Cargando…</p></section>;
  if (session.status === "out") return <section className="admin-page"><AdminLogin onLogin={handleLogin} firstAdmin={firstAdmin} /></section>;

  return (
    <section className="admin-page">
      <AdminSectionNavigation sections={SECTIONS} activeSection={section} onNavigate={goToSection} />
      {["resumen", "inventario", "pedidos", "clientes", "proveedores", "colecciones", "contenido", "reportes"].includes(section) ? <AdminOperations section={section} onNavigate={goToSection} /> : null}
      {section === "piezas" ? <AdminPanel email={session.email} onLogout={handleLogout} logoutError={logoutError} initialProductSlug={initialProductSlug} /> : null}
      {section === "categorias" ? <AdminCatalogManager /> : null}
      {section === "obras" ? <AdminWorks /> : null}
      {section !== "piezas" ? (
        <div className="form-foot">
          <p className="status">Sesión: {session.email}</p>
          <button className="btn-ghost" type="button" onClick={handleLogout}>Cerrar sesión</button>
          {logoutError !== "" ? <p className="status status--error" role="alert">{logoutError}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
