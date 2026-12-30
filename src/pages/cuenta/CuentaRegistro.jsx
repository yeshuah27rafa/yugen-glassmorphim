// pages/cuenta/CuentaRegistro.jsx
// Registro de cliente con aceptación explícita del aviso de privacidad y las condiciones de uso.
import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { apiPost, clientePost, setCustomerCsrfToken } from "../../api/client.js";
import PasswordField from "../../components/cuenta/PasswordField.jsx";

const PRIVACY_NOTICE_VERSION = "2026-12-29";

export default function CuentaRegistro({ embedded = false }) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState({ text: "", exists: false });
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);

  useEffect(() => {
    if (noticeOpen === false) return undefined;
    function handleKeyDown(event) {
      if (event.key === "Escape") setNoticeOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [noticeOpen]);

  function handleInvalid(event) {
    if (event.target?.name === "privacyAccepted") setNoticeOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (privacyAccepted === false) {
      setNoticeOpen(true);
      return;
    }
    const form = event.currentTarget;
    const data = new FormData(form);
    setSending(true);
    setError({ text: "", exists: false });
    setMessage("");
    try {
      const credentials = {
        email: data.get("email"),
        password: data.get("password")
      };
      await apiPost("/cuenta/registro", {
        name: data.get("name"),
        ...credentials,
        privacyAccepted: true,
        privacyNoticeVersion: PRIVACY_NOTICE_VERSION
      });
      try {
        const session = await clientePost("/cuenta/entrar", credentials);
        setCustomerCsrfToken(session.csrfToken);
        form.reset();
        setPrivacyAccepted(false);
        navigate(state?.from?.pathname === "/solicitud" ? "/solicitud" : "/cuenta", { replace: true });
      } catch {
        form.reset();
        setPrivacyAccepted(false);
        setMessage("Tu cuenta se creó correctamente, pero no pudimos iniciar tu sesión automáticamente. Puedes entrar con el correo y la contraseña que acabas de registrar.");
      }
    } catch (failure) {
      setError({ text: failure.message, exists: failure.status === 409 });
    } finally {
      setSending(false);
    }
  }

  return (
    <section className={embedded ? "signup" : "cuenta-page"}>
      {embedded ? <><h2>Registro de coleccionista // 新規登録</h2><p>Guarda tus piezas favoritas y consulta el historial de tus pedidos.</p></> : <h1>Crear cuenta</h1>}
      <form className="cuenta-form" onSubmit={handleSubmit} onInvalidCapture={handleInvalid}>
        <label className="field">Nombre<input name="name" required minLength="2" maxLength="120" autoComplete="name" /></label>
        <label className="field">Correo<input name="email" type="email" defaultValue={state?.email || ""} required autoComplete="email" /></label>
        <label className="field">
          Contraseña (mínimo 10 caracteres)
          <PasswordField name="password" required minLength="10" maxLength="128" autoComplete="new-password" />
        </label>
        <div className="field field--check privacy-consent">
          <label>
            <input
              name="privacyAccepted"
              type="checkbox"
              required
              checked={privacyAccepted}
              onClick={(event) => {
                if (privacyAccepted) { setPrivacyAccepted(false); return; }
                event.preventDefault();
                setNoticeOpen(true);
              }}
              onChange={() => {}}
            />
            Acepto el Aviso de privacidad y las Condiciones de uso de Yugen.
          </label>
          <button className="link-button privacy-consent__read" type="button" onClick={() => setNoticeOpen(true)}>
            Leer el aviso
          </button>
        </div>
        <div className="form-foot">
          <button className="button" type="submit" disabled={sending}>{sending ? "Creando…" : "Crear cuenta"}</button>
        </div>
        <p className="status" role="status">{message}</p>
        {error.text !== "" ? (
          <div className={error.exists ? "alert-box" : "status status--error"} role="alert">
            <p>{error.text}</p>
            {error.exists ? (
              <p className="form-foot">
                <Link className="link-button" to="/cuenta/entrar">Entrar</Link>
                <Link className="link-button" to="/contacto">Ayuda con mi cuenta</Link>
              </p>
            ) : null}
          </div>
        ) : null}
      </form>

      {noticeOpen ? (
        <div className="privacy-notice" role="presentation">
          <section
            className="privacy-notice__panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="privacy-notice-title"
            aria-describedby="privacy-notice-intro"
          >
            <header className="privacy-notice__head">
              <div>
                <p className="micro">Yūgen · 2026-12-29</p>
                <h2 id="privacy-notice-title">Aviso de privacidad y seguridad</h2>
              </div>
              <button className="privacy-notice__close" type="button" onClick={() => setNoticeOpen(false)} aria-label="Cerrar aviso"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
            </header>

            <div className="privacy-notice__body">
              <p id="privacy-notice-intro">
                En Yūgen queremos que sepas qué información utilizamos cuando creas una cuenta y realizas un pedido.
                Este aviso explica cómo se trata y protege esa información.
              </p>

              <h3>1. Información que recopilamos</h3>
              <p>
                Al crear una cuenta guardamos tu nombre, correo electrónico y contraseña protegida mediante un hash.
                La cuenta también puede almacenar tu lista de deseos y el carrito asociado.
              </p>
              <p>
                Cuando realizas un pedido, podemos guardar tu nombre, correo, teléfono, dirección de entrega, piezas,
                cantidades, método de entrega y el historial de sus estados. Si pagas por Yappy, también recibimos la
                referencia y el archivo de comprobante que decidas enviar.
              </p>

              <h3>2. Para qué utilizamos la información</h3>
              <p>
                Utilizamos estos datos para crear y mantener tu cuenta, recordar tus preferencias, recibir y gestionar
                pedidos, coordinar la entrega, comprobar manualmente el pago, dar seguimiento y atender consultas o
                incidencias relacionadas con el servicio.
              </p>

              <h3>3. Pedidos y pagos</h3>
              <p>
                El pago se realiza fuera del sitio mediante Yappy. El sitio no solicita ni almacena datos de tarjetas.
                La referencia o el comprobante no confirman el pago: Yūgen revisa el movimiento con su banco y actualiza
                el estado del pedido después de verificarlo. El método de entrega y su tarifa se muestran antes de crear
                el pedido.
              </p>

              <h3>4. Almacenamiento y proveedores</h3>
              <p>
                La información se almacena en los servicios tecnológicos que permiten operar Yugen, incluidos el
                alojamiento de la aplicación, la base de datos y almacenamiento privado de comprobantes. Estos servicios
                pueden procesar información técnica necesaria para prestar sus servicios. No vendemos tus datos personales.
              </p>

              <h3>5. Seguridad</h3>
              <p>
                Aplicamos medidas técnicas y organizativas para proteger las cuentas y la información, como el
                almacenamiento de contraseñas mediante hash, sesiones protegidas y controles contra solicitudes
                abusivas. Ningún sistema conectado a internet puede garantizar seguridad absoluta.
              </p>

              <h3>6. Acceso, actualización y eliminación</h3>
              <p>
                Puedes consultar y exportar la información disponible desde las herramientas de tu cuenta, actualizar
                los datos de perfil y solicitar la eliminación de tu cuenta. Al eliminarla, los datos de contacto
                asociados a pedidos pueden anonimizarse para conservar el registro operativo y de pagos cuando
                corresponda; los comprobantes adjuntos a la cuenta se eliminan. La anonimización no equivale a borrar
                el historial del pedido.
              </p>
              <p>
                No establecemos en este aviso un plazo fijo de conservación: la información se mantiene mientras sea
                necesaria para operar el servicio, atender pedidos y cumplir obligaciones aplicables, y se elimina
                o anonimiza cuando corresponda.
              </p>

              <h3>7. Condiciones de uso</h3>
              <ul>
                <li>Debes proporcionar información correcta y mantener la confidencialidad de tu contraseña.</li>
                <li>Tu cuenta es personal; no debes utilizar el sitio para actividades ilícitas, engañosas o abusivas.</li>
                <li>El pedido queda pendiente hasta que se verifique el pago; enviar un comprobante no lo confirma automáticamente.</li>
                <li>Las piezas están sujetas a existencias. Las opciones de entrega y sus tarifas disponibles se muestran antes de crear el pedido.</li>
                <li>Yugen puede actualizar el catálogo, las funciones del sitio y este aviso. Los cambios relevantes se comunicarán en el sitio.</li>
              </ul>

              <h3>8. Aceptación</h3>
              <p>
                Al pulsar «Aceptar», confirmas que aceptas este Aviso de privacidad y las Condiciones de uso en la
                versión indicada arriba. Guardaremos la versión aceptada y la fecha de aceptación junto con tu cuenta.
              </p>
            </div>

            <footer className="privacy-notice__actions">
              <button className="btn-ghost" type="button" onClick={() => setNoticeOpen(false)}>Cerrar sin aceptar</button>
              <button
                className="button"
                type="button"
                onClick={() => {
                  setPrivacyAccepted(true);
                  setNoticeOpen(false);
                }}
              >
                Aceptar
              </button>
            </footer>
          </section>
        </div>
      ) : null}
    </section>
  );
}
