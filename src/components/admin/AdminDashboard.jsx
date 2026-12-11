// Indicadores del día y ejecución controlada de la política de retención.
import { useState } from "react";
import { apiPost } from "../../api/client.js";
import { useApi } from "../../hooks/useApi.js";
import DataState from "../DataState.jsx";

const CARDS = [
  { key: "pendingApproval", label: "Pendientes de aprobación", section: "solicitudes" },
  { key: "newToday", label: "Solicitudes nuevas hoy", section: "solicitudes" },
  { key: "inProcess", label: "Aprobadas o en proceso", section: "solicitudes" },
  { key: "customersTotal", label: "Cuentas registradas", section: "clientes" },
  { key: "customersUnverified", label: "Cuentas sin verificar", section: "clientes" },
  { key: "soldOut", label: "Piezas agotadas", section: "piezas" },
  { key: "lowStock", label: "Stock bajo (2 o menos)", section: "piezas" },
  { key: "messagesNew", label: "Mensajes sin revisar", section: "mensajes" }
];

export default function AdminDashboard({ onNavigate }) {
  const summary = useApi("/admin/resumen");
  const [report, setReport] = useState({ kind: "", text: "" });
  const [running, setRunning] = useState(false);

  async function runRetention() {
    const confirmed = window.confirm(
      "La retención anonimiza solicitudes cerradas con más de 24 meses y elimina cuentas sin verificar según la política configurada. ¿Quieres ejecutar este proceso ahora?"
    );
    if (!confirmed) return;

    setRunning(true);
    setReport({ kind: "", text: "" });
    try {
      const result =���q�^