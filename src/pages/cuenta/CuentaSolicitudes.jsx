// Historial de solicitudes con vista previa en drawer y acceso al seguimiento completo.
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { clienteGet, setCustomerCsrfToken } from "../../api/client.js";
import BackLink from "../../components/layout/BackLink.jsx";
import ProductImage from "../../components/art/ProductImage.jsx";
import RequestPreviewDrawer from "../../components/cuenta/RequestPreviewDrawer.jsx";

const STATUS_LABEL = { nueva: "En proceso", aprobada: "Aprobada", en_proceso: "Aprobada", completada: "Aprobada", rechazada: "No aprobada", cancelada: "Cancelada" };

function statusClass(status) {
  if (status === "nueva") return "nueva";
  if (status === "rechazada" || status === "cancelada") return status;
  if (["aprobada", "en_proceso", "completada"].includes(status)) return "aprobada";
  return "nueva";
}

export default function CuentaSolicitudes() {
  const location = useLocation();
  const navigate = useNavigate();
  const [state, setState] = useState({ status: "loading", requests: [], error: "" });
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const session = await clienteGet("/cuenta/me");
        setCustomerCsrfToken(session.csrfToken);
        const data = await clienteGet("/cuenta/solicitudes");
        if (active) setState({ status: "ready", requests: data.requests || [], error: "" });
      ¶»§q«^