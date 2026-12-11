// Consultas adicionales desde la ficha, con acceso directo al canal de WhatsApp de la tienda.
import { useEffect, useState } from "react";
import { apiGet, apiPost } from "../../api/client.js";

function whatsappLink(number, message) {
  const digits = String(number || "").replace(/\D/g, "").replace(/^507/, "");
  return digits ? `https://wa.me/507${digits}?text=${encodeURIComponent(message)}` : null;
}

function inquiryLabel(availability) {
  if (availability === "agotado") return "Preguntar por reposiciÃ³n";
  return "Realizar consulta";
}

export default function ProductInquiry({ product }) {
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState({ kind: "", text: "" });
  const [shop, setShop] = useState(null);

  useEffect(() => {
    let active = true;
    apiGet("/contacto/tienda")
      .then((data) => { if (active) setShop(data); })
      .catch(() => { if (active) setShop({ whatsapp: "" }); });
    return () => { active = false; };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSending(true);
    setFeedback({ kind: "", text: "" });
    try {
      await apiPost("/contact", {
        name: data.get("name"),
        email: data.get("email"),
        message: data.get("message"),
        productSlug: product.slug
      });
      form.reset();
      setFeedback({ kind: "ok", text: "Recibimos tu consulta. Te escribimos pa¶»§q«^