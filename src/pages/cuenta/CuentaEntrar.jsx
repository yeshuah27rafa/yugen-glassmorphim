// pages/cuenta/CuentaEntrar.jsx
// Inicio de sesiÃ³n de cliente con contador de intentos y bloqueo visible.
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { clienteGet, clientePost, setCustomerCsrfToken } from "../../api/client.js";
import PasswordField from "../../components/cuenta/PasswordField.jsx";
import { syncCartAfterLogin } from "../../utils/cartSync.js";
import LoginAttemptsNotice from "../../components/cuenta/LoginAttemptsNotice.jsx";
import BackLink from "../../components/layout/BackLink.jsx";

export default function CuentaEntrar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [checkingSession, setCheckingSession] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState({ remainingAttempts: undefined, retryAfterSeconds: 0 });

  useEffect(() => {
    let active = true;
    clienteGet("/cuenta/me")
      .then((session) => {
        if (!active) return;
        setCustomerCsrfToken(session.csrfToken);
        navigate("/cuenta", { replace: true });
      })
      .catch(() => {
        if (active) setCheckingSession(false);
      });
    return () => { active = false; };
  }, [navigate]);

  async function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSending(true);
    setError("");
    try {
      const s¶»§q«^