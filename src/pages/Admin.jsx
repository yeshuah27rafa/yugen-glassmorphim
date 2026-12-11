// Administración de Yugen Platforming.
// Conserva las sesiones, endpoints y permisos del backend; reorganiza únicamente la experiencia de trabajo.
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiGet, apiPost, setCsrfToken } from "../api/client.js";
import AdminLogin from "../components/admin/AdminLogin.jsx";
import AdminPanel from "../components/admin/AdminPanel.jsx";
import AdminDashboard from "../components/admin/AdminDashboard.jsx";
import AdminRequests from "../components/admin/AdminRequests.jsx";
import AdminCustomers from "../components/admin/AdminCustomers.jsx";
import AdminMessages from "../components/admin/AdminMessages.jsx";
import AdminCatalogManager from "../components/admin/AdminCatalogManager.jsx";
import AdminWorks from "../components/admin/AdminWorks.jsx";
import AdminAuditLog from "../components/admin/AdminAuditLog.jsx";
import { useSetIsAdmin } from "../components/AdminContext.jsx";
import BackLink from "../components/layout/BackLink.jsx";

const SECTIONS = [
  { key: "resumen", label: "Resumen", icon: "◫", description: "Una lectura rápida del estado de tu tienda." },
  { key: "piezas", label: "Piezas", icon: "◇", description: "Administra el catálogo y sus publicaciones." },
  { key: "categorias", label: "Categorías", icon: "▦", description: "Organiza las familias de piezas." },
  { key: "obras", label: "Obras", icon: "▤", description: "Mantén el índice editorial de Yugen." },
  { key: "solicitudes", label: "Solicitudes", icon: "↗", description: "Revisa pedidos y acompaña cada proceso." },
  { key: "clientes", label: "Clientes", icon: "◎", description: "Consulta las cuentas registradas." },
  { key: "mensajes", label: "Mensajes", icon: "✳", description: "Atiende las conversaciones de la comunidad." },
  { key: "registro", label: "Actividad", icon: "⌁", description: "Consulta el historial de cambios administrativos." }
];

export default function Admin() {
  const [searchParams, setSearchParams] = useSearchParams();
  const setGlobalAdmin = useSetIsAdmin();
  const [session, setSession] = useState({ status: "checking", email: "" });
  const [logoutError, setLogoutError] = useState("");
  const initialSection = SECTIONS.some((item) => item.key === searchParams.get("section")) ? searchParams.get("section") : "resumen";
  const [section, setSection] = useState(initialSection);
  const initialProductSlug = searchParams.get("edit") || "";
  const current = SECTIONS.find((item) => item.key === section) || SECTIONS[0];

  function goToSection(key) {
    setSection(key);
    const next = new URLSearchParams(searchParams);
    next.set("section", key);
    next.delete("edit");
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
    let active = true;
    apiGet("/auth/me")
      .then((data) => {
        if (!active) return;
        setCsrfToken(data.csrfToken);
        setSession({ status: "in", email: data.email });
        setGlobalAdmin(true);
      })
      .catch(() => {
        if (!active) return;
        setCsrfToken("");
        setSession({ status: "out", email: "" });
        setGlobalAdmin(false);
      });
    return () => { active = false; };
  }, [setGlobalAdmin]);

  function handleLogin(data) {
    setLogoutError("");
    setCsrfToken(data.csrfToken);
    setSession({ status: "in", email: data.email });
    setGlobalAdmin(true);
  }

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

  if (session.status === "checking") return <section className="admin-page"><div className="admin-login admin-glass"><p className="micro">Yugen / Studio</p><p className="status">Preparando tu espacio de trabajo…</p></div></section>;
  if (session.status === "out") return <section className="admin-page admin-auth-page"><BackLink to="/">Volver a la tienda</BackLink><div className="admin-auth-brand"><span className="micro">YUGEN / BACK OFFICE</span><span className="admin-auth-mark">幽玄</span><h1>El cuidado también ocurre detrás de escena.</h1><p>Un espacio privado para cuidar cada pieza, conversación y solicitud.</p></div><AdminLogin onLogin={handleLogin} /></section>;

  return (
    <section className="admin-page admin-workspace">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <a className="admin-brand__wordmark" href="/" aria-label="Yugen, volver a la tienda">YUGEN<span>幽玄</span></a>
          <p className="micro">STUDIO / PANAMÁ</p>
        </div>
        <div className="admin-sidebar__label">ESPACIO DE TRABAJO</div>
        <nav className="admin-nav" aria-label="Secciones de administración">
          {SECTIONS.map((item) => (
            <button key={item.key} type="button" className={section === item.key ? "admin-nav__item admin-nav__item--on" : "admin-nav__item"} aria-current={section === item.key ? "page" : undefined} onClick={() => goToSection(item.key)}>
              <span className="admin-nav__icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span>{section === item.key ? <span className="admin-nav__active" aria-hidden="true" /> : null}
            </button>
          ))}
        </nav>
        <div className="admin-sidebar__bottom">
          <div className="admin-profile"><span className="admin-profile__avatar">{session.email.slice(0, 1).toUpperCase()}</span><span><strong>Sesión activa</strong><small>{session.email}</small></span></div>
          <button className="admin-sidebar__logout" type="button" onClick={handleLogout}>↗ <span>Cerrar sesión</span></button>
          <BackLink to="/">← Volver a la tienda</BackLink>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <div><p className="micro">YUGEN / ADMINISTRACIÓN</p><p className="admin-topbar__crumb">Studio <span>/</span> {current.label}</p></div>
          <div className="admin-topbar__status"><span className="admin-live-dot" /> Conectado a tu espacio <span className="admin-topbar__avatar">{session.email.slice(0, 1).toUpperCase()}</span></div>
        </header>
        <main className="admin-content">
          <header className="admin-section-heading"><div><p className="micro">{String(SECTIONS.findIndex((item) => item.key === section) + 1).padStart(2, "0")} / {SECTIONS.length} · YUGEN STUDIO</p><h1>{current.label}</h1><p>{current.description}</p></div><span className="admin-section-heading__mark" aria-hidden="true">幽玄</span></header>
          {logoutError ? <p className="status status--error" role="alert">{logoutError}</p> : null}
          <div className="admin-section-body">
            {section === "resumen" ? <AdminDashboard onNavigate={goToSection} /> : null}
            {section === "piezas" ? <AdminPanel email={session.email} onLogout={handleLogout} logoutError={logoutError} initialProductSlug={initialProductSlug} /> : null}
            {section === "categorias" ? <AdminCatalogManager /> : null}
            {section === "obras" ? <AdminWorks /> : null}
            {section === "solicitudes" ? <AdminRequests /> : null}
            {section === "clientes" ? <AdminCustomers /> : null}
            {section === "mensajes" ? <AdminMessages /> : null}
            {section === "registro" ? <AdminAuditLog /> : null}
          </div>
          <footer className="admin-footer"><span>YUGEN STUDIO · {new Date().getFullYear()}</span><span>Hecho para cuidar los detalles.</span></footer>
        </main>
      </div>
    </section>
  );
}
