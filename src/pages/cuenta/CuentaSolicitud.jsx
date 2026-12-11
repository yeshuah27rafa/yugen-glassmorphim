// Detalle de una solicitud propia: carga protegida, historial, contacto y cancelaci√≥n.
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { apiGet, clienteGet, clientePost, setCustomerCsrfToken } from "../../api/client.js";
import { formatPrice } from "../../utils/format.js";
import BackLink from "../../components/layout/BackLink.jsx";
import ProductImage from "../../components/art/ProductImage.jsx";
import { buildRequestJourney, getCurrentHistoryIndex } from "../../utils/requestJourney.js";

const STATUS_LABEL = { nueva: "En revisi√≥n", aprobada: "Aprobada", en_proceso: "En coordinaci√≥n", completada: "Completada", rechazada: "No aprobada", cancelada: "Cancelada", contactado: "Yugen se puso en contacto contigo" };
const STATUS_CLASS = { nueva: "nueva", aprobada: "aprobada", en_proceso: "aprobada", completada: "completada", rechazada: "rechazada", cancelada: "cancelada" };
const DELIVERY_LABEL = { retiro: "Retiro personal", entrega_personal: "Entrega personal", envio_nacional: "Env√≠o nacional en Panam√°" };

export default function CuentaSolicitud() {
  const { code } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [state, setState] = useState({ status: "loading", request: null, error: "" });
  const [shop, setShop] = useState(null);
  const [cancelError, setCancelError] = useState("");
  const [canceling, setCanceling] = useState(false);

  useEffect((∂ªßq´^