import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Copy, Mail } from "lucide-react";

const email = import.meta.env.VITE_CONTACT_EMAIL || "";
export default function Contacto() {
  const [params] = useSearchParams();
  const [notice, setNotice] = useState("");
  async function compose(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const title = "Yūgen · " + data.get("topic");
    const text = [data.get("message"),data.get("name"),data.get("email")].join("\n\n");
    if (e.nativeEvent.submitter.value === "copy") {
      try { await navigator.clipboard.writeText(title + "\n\n" + text); setNotice("Consulta copiada. Puedes pegarla en tu correo."); }
      catch { setNotice("El navegador no permitió copiar. Selecciona el mensaje y cópialo manualmente."); }
    } else {
      window.location.href = "mailto:" + email + "?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(text);
      setNotice("Completa el envío desde tu aplicación de correo.");
    }
  }
  return <div className="wrap page contact">
    <div className="crumb"><Link to="/">Yūgen</Link> / Tienda / Contacto</div>
    <h1>Centro de contacto // お問い合わせ</h1>
    <p>Consultas sobre ediciones, entregas y pedidos en Panamá.</p>
    <div className="contact-grid">
      <form className="panel cuenta-form" onSubmit={compose}>
        <h2>Prepara tu consulta</h2>
        <label className="field">Nombre<input name="name" required maxLength={120} autoComplete="name"/></label>
        <label className="field">Correo de contacto<input type="email" name="email" required autoComplete="email"/></label>
        <label className="field">Motivo<select name="topic"><option>Ediciones y certificados</option><option>Entrega o retiro</option><option>Estado de mi pedido</option><option>Ayuda con mi cuenta</option></select></label>
        <label className="field">Mensaje<textarea name="message" rows="5" required maxLength={1500} defaultValue={params.get("pieza") ? "Me gustaría consultar por " + params.get("pieza") + ". " : ""}/></label>
        <p>{email ? "El mensaje se enviará desde tu aplicación de correo." : "El correo de la tienda está pendiente de configuración. Puedes copiar tu consulta o abrir un borrador sin destinatario."}</p>
        <div className="actions"><button className="btn gold" value="mail"><Mail/>Abrir borrador</button><button className="btn" value="copy"><Copy/>Copiar consulta</button></div>
        <p role="status">{notice}</p>
      </form>
      <aside>
        <section className="panel note"><h2>Yūgen Santuario · Panamá</h2>{email && <a href={"mailto:" + email}>{email}</a>}
          <Link className="text-link" to="/favoritos">Consultar mi lista de deseos →</Link><Link className="text-link" to="/carrito">Revisar la bolsa →</Link></section>
        <section className="panel note" id="entregas"><h2>Preguntas frecuentes</h2>
          <details open><summary>¿Cómo recibo mi pedido?</summary><p>El retiro se coordina en Panamá. Las modalidades de envío disponibles y su tarifa se muestran al revisar la entrega.</p></details>
          <details><summary>¿Puedo pedir una obra con marco?</summary><p>El visor de la ficha permite comparar acabados. El marco se consulta aparte y queda fuera del precio de la obra.</p></details>
          <details><summary>¿Cómo consulto una tirada?</summary><p>Incluye en tu mensaje el nombre y la referencia de la edición para consultar su numeración y documentación.</p></details>
        </section>
      </aside>
    </div>
  </div>;
}
