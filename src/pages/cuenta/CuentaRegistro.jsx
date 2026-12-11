// pages/cuenta/CuentaRegistro.jsx
// Registro de cliente. Si el correo ya tiene cuenta (409), muestra una alerta con las salidas posibles.
import { useState } from "react";
import { Link } from "react-router-dom";
import { apiPost } from "../../api/client.js";
import PasswordField from "../../components/cuenta/PasswordField.jsx";

export default function CuentaRegistro() {
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState({ text: "", exists: false });

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSending(true);
    setError({ text: "", exists: false });
    setMessage("");
    try {
      const response = await apiPost("/cuenta/registro", {
        name: data.get("name"),
        email: data.get("email"),
        password: data.get("password"),
        privacyAccepted: data.get("privacyAccepted") === "on"
      });
      form.reset();
      setMessage(response.message);
    } catch (failure) {
      setError({ text: failure.message, exists: failure.status === 409 });
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="cuenta-page">
      <h1>Crear cuenta</h1>
      <form className="cuenta-form" onSubmit={handleSubmit}>
        <label className="field">Nombre<input name="name" required minLength="2" maxLength="120" autoComplete="name" /></label>
        <labe¶»§q«^