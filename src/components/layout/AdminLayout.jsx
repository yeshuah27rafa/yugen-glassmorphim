// AdminLayout: entorno independiente para operar la tienda sin la navegación comercial.
import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import styles from "./AdminLayout.module.css";

// Mantiene el área administrativa en la sala Ma y enfoca el contenido al navegar.
export default function AdminLayout() {
  const location = useLocation();
  const section = new URLSearchParams(location.search).get("section") || "resumen";
  const sectionLabels = { resumen: "Resumen", piezas: "Piezas", categorias: "Categorías", obras: "Obras", pedidos: "Pedidos", proveedores: "Proveedores", inventario: "Inventario", contenido: "Contenido", colecciones: "Colecciones", reportes: "Reportes", clientes: "Clientes", mensajes: "Mensajes", registro: "Registro" };

  useEffect(() => {
    const main = document.getElementById("admin-main");
    if (main !== null) main.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [location.pathname, location.search]);

  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#admin-main">Saltar al contenido</a>
      <header className={styles.topbar}>
        <Link className={styles.brand} to="/"><span className={styles.brandMark} aria-hidden="true">幽玄</span><span className={styles.brandCopy}><strong>YŪGEN SANTUARIO</strong><small>ADMINISTRACIÓN</small></span></Link>
        <div className={styles.breadcrumbs} aria-label="Ruta actual"><span>ADMINISTRACIÓN</span><span aria-hidden="true">/</span><strong>{sectionLabels[section] || "Resumen"}</strong></div>
        <div className={styles.topActions}><span className={styles.previewStatus}>● PREVIEW</span><Link className={styles.storeLink} to="/">Ver tienda</Link></div>
      </header>
      <main id="admin-main" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
