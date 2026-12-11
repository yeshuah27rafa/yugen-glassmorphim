// pages/tienda/Solicitud.jsx
// Formulario de solicitud. Requiere sesiÃ³n de cliente. WhatsApp obligatorio, o correo si no hay WhatsApp.
import { useEffect, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { clientePost, clienteGet, setCustomerCsrfToken } from "../../api/client.js";
import { useCart } from "../../hooks/useCart.js";
import { writeCart } from "../../utils/cartStorage.js";
import BackLink from "../../components/layout/BackLink.jsx";
import ProductImage from "../../components/art/ProductImage.jsx";
import { formatPrice } from "../../utils/format.js";

export default function Solicitud() {
  const lines = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [checking, setChecking] = useState(true);
  const [useEmail, setUseEmail] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sessionError, setSessionError] = useState("");
  const [sessionRetry, setSessionRetry] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    clienteGet("/cuenta/me")
      .then((data) => { if (!active) return; setCustomerCsrfToken(data.csrfToken); setSessionError(""); setChecking(false); })
      .catch((failure) => {
        if (!active) return;
        if (failure.status === 401) {
          setCustomerCsrfToken("");
          navigate("/cuenta/entrar", {
            replace: true,¶»§q«^