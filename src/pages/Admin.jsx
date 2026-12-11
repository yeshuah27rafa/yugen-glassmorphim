// pages/Admin.jsx
// Administraci√≥n: comprueba la sesi√≥n y muestra el login o el panel con sus secciones.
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
  { key: "resumen", label: "Resumen" },
  { key: "piezas", label: "Piezas" },
  { key: "categorias", label: "Categor√≠as" },
  { key: "obras", label: "Obras" },
  { key: "solicitudes", label: "Solicitudes" },
  { key: "clientes", label: "Clientes" },
  { key: "mensajes", label: "Mensajes" },
  { key: "registro", label: "Registro de ediciones" }
];

export default function Admin() {
  const [searchParams, setSearchParams] = useSearchParams();
  const setGlobalAdmin = useSetIsAdmin(∂ªßq´^