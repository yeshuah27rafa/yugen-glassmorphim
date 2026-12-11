// Vista previa compartida de solicitudes: se reutiliza en el historial y en la actividad reciente de Cuenta.
import { useEffect } from "react";
import { Link } from "react-router-dom";
import ProductImage from "../art/ProductImage.jsx";
import { formatPrice } from "../../utils/format.js";

const STATUS_LABEL = { nueva: "En proceso", aprobada: "Aprobada", en_proceso: "Aprobada", completada: "Aprobada", rechazada: "No aprobada", cancelada: "Cancelada" };
const DELIVERY_LABEL = { retiro: "Retiro personal", entrega_personal: "Entrega personal", envio_nacional: "EnvÃ­o nacional en PanamÃ¡" };

function statusClass(status) {
  if (status === "nueva") return "nueva";
  if (status === "rechazada" || status === "cancelada") return status;
  return "aprobada";
}

function requestTotal(request) {
  return (request.items || []).reduce((sum, item) => {
    const price = item.price;
    const quantity = Number(item.quantity || 1);
    return sum + (price == null || !Number.isFinite(Number(price)) ? 0 : Number(price) * quantity);
  }, 0);
}

export default function RequestPreviewDrawer({ request, onClose, returnLabel = "Seguir en mis solicitudes" }) {
  useEffect(() => {
    if (!request) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event) { if (event.key === "Escape") onClose(); }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = pr¶»§q«^