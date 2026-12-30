// pages/cuenta/CuentaEntrar.jsx
// Inicio de sesión de cliente con mensajes de error claros.
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { clienteGet, clientePost, setCustomerCsrfToken } from "../../api/client.js";
import PasswordField from "../../components/cuenta/PasswordField.jsx";
import CuentaRegistro from "./CuentaRegistro.jsx";
import { preview } from "../../api/client.js";

export default function CuentaEntrar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [checkingSession, setCheckingSession] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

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
      const session = await clientePost("/cuenta/entrar", {
        email: data.get("email"),
        password: data.get("password")
      });
      setCustomerCsrfToken(session.csrfToken);
      const requested = location.state && location.state.from;
      const destination = requested && typeof requested.pathname === "string"
        && requested.pathname.startsWith("/") && requested.pathname.startsWith("//") === false
        ? { pathname: requested.pathname, search: requested.search || "", hash: requested.hash || "" }
        : "/cuenta";
      navigate(destination, { replace: true });
    } catch (failure) {
      setError(failure.message);
      setSending(false);
    }
  }

  if (checkingSession) return <section className="cuenta-page"><p className="status status--loading" role="status">Comprobando tu sesión…</p></section>;


  return <section className="access panel">
    <header><span lang="ja">幽玄</span><div><h1>Acceso al santuario // Collector access</h1>
      <p>{preview ? "La vista pública permite explorar como invitado. El registro requiere el servidor de pruebas." : location.state?.message || "Ingresa a tu archivo personal o regístrate como coleccionista."}</p></div></header>
    {preview ? <div className="access-grid">
      <section><h2>Lista de deseos // お気に入り</h2><p>Revisa las ediciones que has guardado en este navegador.</p>
        <Link className="btn gold" to="/favoritos">Ver mi selección →</Link></section>
      <section><h2>Bolsa de compra // 買い物かご</h2><p>Ajusta cantidades y revisa el total de tus piezas de prueba.</p>
        <Link className="btn" to="/carrito">Revisar mi bolsa →</Link></section>
    </div> : <div className="access-grid">
      <section><h2>Iniciar sesión // ログイン</h2>
        <form className="cuenta-form" onSubmit={handleSubmit}>
          <label className="field">Correo electrónico<input name="email" type="email" required autoComplete="username"/></label>
          <label className="field">Contraseña<PasswordField name="password" required autoComplete="current-password"/></label>
          <button className="button" type="submit" disabled={sending}>{sending ? "Entrando…" : "Acceder al archivo →"}</button>
          {error && <p className="status status--error" role="alert">{error}</p>}
          <Link className="text-link" to="/contacto">Ayuda con mi cuenta</Link>
        </form>
      </section>
      <CuentaRegistro embedded/>
    </div>}
    <footer>YŪGEN SANTUARIO · Archivo personal del coleccionista</footer>
  </section>;
}
