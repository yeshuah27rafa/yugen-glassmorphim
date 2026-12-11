// Contacto general de la tienda: formulario y canal directo de WhatsApp.
import { useEffect, useState } from "react";
import { apiGet, apiPost } from "../../api/client.js";

function whatsappLink(number) {
  const digits = String(number || "").replace(/\D/g, "").replace(/^507/, "");
  return digits ? `https://wa.me/507${digits}?text=${encodeURIComponent("Hola, Yugen. Quisiera realizar una consulta general sobre la tienda.")}` : null;
}

export default function ContactSection() {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [whatsapp, setWhatsapp] = useState("");

  useEffect(() => {
    let active = true;
    apiGet("/contacto/tienda").then((data) => { if (active) setWhatsapp(data.whatsapp || ""); }).catch(() => {});
    return () => { active = false; };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSending(true);
    setMessage("");
    try {
      await apiPost("/contact", {
        name: data.get("name"),
        email: data.get("email"),
        message: data.get("message")
      });
      form.reset();
      setMessage("Mensaje enviado. Te respondemos pronto.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSending(false);
    }
  }

  const whatsappUrl = whatsappLink(whatsapp);

  return (
    <section id="contacto" className="contact" aria-labelledby="contact-title"¶»§q«^