// AdminLayout: entorno independiente para operar la tienda sin la navegación comercial.
import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import styles from "./AdminLayout.module.css";

// Mantiene el área administrativa en la sala Ma y enfoca el contenido al navegar.
export default function AdminLayout() {
  const location = useLocation();
  const section = new URLSearchParams(location.search).get("section") || "resumen";
  const sectionLabels = { resumen: "Resumen", piezas: "Piezas", categorias: "Categorías", obras: "Obras", solicitudes: "Solicitudes", clientes: "Clientes", mensajes: "Mensajes", registro: "Registro" };

  useEffect(() => {
    document.documentElement.dataset.surface = "ma";
    const main = document.getElementById("admin-main");
    if (main !== null) main.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [location.pathname, location.search]);

  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#admin-main">Saltar al contenido</a>
      <header className={styles.topbar}>
        <Link className={styles.brand} to="/">YUGEN<span>ADMINISTRACIÓN</span></Link>
        <div className={styles.breadcrumbs} aria-label="Ruta actual"><span>Espacio de trabajo</span><span aria-hidden="true">/</span><strong>Administración / {sectionLabels[section] || "Resumen"}</strong></div>
        <Link className={styles.storeLink} to="/">Volver a la tienda</Link>
      </header>
      <main id="admin-main" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
