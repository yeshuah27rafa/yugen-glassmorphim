// components/admin/AdminLogin.jsx
// Formulario de inicio de sesión. La sesión queda en una cookie httpOnly; aquí solo se recibe el token CSRF.
import { useState } from "react";
import { apiPost } from "../../api/client.js";
import LoginAttemptsNotice from "../cuenta/LoginAttemptsNotice.jsx";
import PasswordField from "../cuenta/PasswordField.jsx";

export default function AdminLogin({ onLogin, firstAdmin }) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState({ remainingAttempts: undefined, retryAfterSeconds: 0 });
  const [showSetup, setShowSetup] = useState(false);
  const [setupNotice, setSetupNotice] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSending(true);
    setError("");
    try {
      const session = await apiPost("/auth/login", {
        email: data.get("email"),
        password: data.get("password")
      });
      onLogin(session);
    } catch (failure) {
      setError(failure.message);
      setAttempts({
        remainingAttempts: failure.data ? failure.data.remainingAttempts : undefined,
        retryAfterSeconds: failure.data && failure.data.retryAfterSeconds ? failure.data.retryAfterSeconds : 0
      });
      setSending(false);
    }
  }

  async function createFirstAdmin(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSending(true); setError(""); setSetupNotice("");
    try {
      const created = await apiPost("/auth/first-admin", { name: data.get("name"), token: data.get("token"), password: data.get("password") });
      setSetupNotice("Cuenta propietaria creada. Ya puedes iniciar sesión.");
      setShowSetup(false);
      try {
        const session = await apiPost("/auth/login", { email: created.email, password: data.get("password") });
        onLogin(session);
      } catch {
        setSetupNotice("Cuenta creada. Inicia sesión con el correo de administración y tu nueva contraseña.");
      }
    } catch (failure) { setError(failure.message || "No pudimos crear la cuenta propietaria."); }
    finally { setSending(false); }
  }

  return (
    <div className="admin-login">
      <p className="micro">YŪGEN SANTUARIO // SISTEMA INTERNO</p>
      <h1>{showSetup ? "Primer acceso" : "Acceso administrativo"}</h1>
      {showSetup ? <form className="admin-stack" onSubmit={createFirstAdmin}>
        <p className="status">Usa el código de un solo uso guardado en Render para crear la cuenta propietaria.</p>
        <label className="field">Nombre<input name="name" defaultValue="Yūgen" required minLength="2" maxLength="160" autoComplete="name" /></label>

        <label className="field">Código de configuración<input name="token" type="password" required minLength="32" maxLength="256" autoComplete="off" /></label>
        <label className="field">Crea una contraseña (mínimo 12 caracteres)<PasswordField name="password" required minLength={12} maxLength={128} autoComplete="new-password" /></label>
        <div className="form-foot"><button className="button" type="submit" disabled={sending}>{sending ? "Creando…" : "Crear cuenta propietaria"}</button><button className="btn-ghost" type="button" onClick={() => { setShowSetup(false); setError(""); }}>Volver al acceso</button><p className="status status--error" role="alert">{error}</p></div>
      </form> : <form className="admin-stack" onSubmit={handleSubmit}>
        <label className="field">
          Correo
          <input name="email" type="email" required autoComplete="username" />
        </label>
        <label className="field">
          Contraseña
          <PasswordField name="password" required autoComplete="current-password" />
        </label>
        <div className="form-foot">
          <button className="button" type="submit" disabled={sending}>
            {sending ? "Entrando…" : "Entrar"}
          </button>
          <p className="status status--error" role="alert">{error}</p>
          <LoginAttemptsNotice remainingAttempts={attempts.remainingAttempts} retryAfterSeconds={attempts.retryAfterSeconds} />
        </div>
      </form>}
      {setupNotice ? <p className="status" role="status">{setupNotice}</p> : null}
      {!showSetup && !setupNotice && firstAdmin.available ? <button className="admin-first-access" type="button" onClick={() => { setShowSetup(true); setError(""); }}>Configurar primer acceso</button> : null}
    </div>
  );
}
