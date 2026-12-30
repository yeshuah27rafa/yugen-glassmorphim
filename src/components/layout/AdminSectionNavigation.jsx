// Navegación administrativa: sidebar en escritorio y drawer nativo en móvil.
import { useState } from "react";
import { Drawer } from "../ui/primitives.jsx";
import Icon from "../ui/Icon.jsx";
import styles from "./AdminSectionNavigation.module.css";

import { LayoutDashboard, Package, Boxes, Receipt, Users, Truck, Library, PanelsTopLeft, ChartColumn, Tags, Images } from "lucide-react";
const icons = { resumen:LayoutDashboard, piezas:Package, inventario:Boxes, pedidos:Receipt, clientes:Users, proveedores:Truck, colecciones:Library, contenido:PanelsTopLeft, reportes:ChartColumn, categorias:Tags, obras:Images };

function SectionIcon({name}) {
  const Glyph = icons[name];
  return Glyph ? <Glyph aria-hidden="true"/> : null;
}
function Items({ sections, activeSection, onNavigate, onSelect }) {
  return <nav className={styles.items} aria-label="Módulos de administración">
    {sections.map((item) => (
      <button key={item.key} type="button" className={activeSection === item.key ? styles.active : styles.item}
        aria-current={activeSection === item.key ? "page" : undefined}
        onClick={() => { onNavigate(item.key); if (onSelect) onSelect(); }}>
        <SectionIcon name={item.key}/>{item.label}
      </button>
    ))}
  </nav>;
}

export default function AdminSectionNavigation({ sections, activeSection, onNavigate }) {
  const [open, setOpen] = useState(false);
  return <div className={styles.wrapper} data-admin-navigation>
    <div className={styles.desktop}><Items sections={sections} activeSection={activeSection} onNavigate={onNavigate}/></div>
    <div className={styles.mobile}>
      <button type="button" className={styles.trigger} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}><Icon name="menu" size={16}/> Módulos</button>
      <Drawer open={open} title="Módulos de administración" description="Selecciona el área de trabajo." onClose={() => setOpen(false)}>
        <Items sections={sections} activeSection={activeSection} onNavigate={onNavigate} onSelect={() => setOpen(false)}/>
      </Drawer>
    </div>
  </div>;
}
