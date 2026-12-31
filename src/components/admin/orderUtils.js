export function money(cents, currency = "USD") {
  return new Intl.NumberFormat("es-PA", { style: "currency", currency }).format((Number(cents) || 0) / 100);
}

export const labels = {awaiting_payment:"Esperando pago",payment_review:"Pago en revisión",payment_rejected:"Pago rechazado",confirmed:"Confirmado",preparing:"En preparación",ready_for_pickup:"Listo para retirar",in_transit:"En camino",delivered:"Entregado",canceled:"Cancelado",refunded:"Reembolsado",pending:"Pendiente",proof_submitted:"Referencia recibida",verified:"Verificado",rejected:"Rechazado",pickup:"Retiro",local_delivery:"Entrega local",national_shipping:"Envío nacional",ordered:"Solicitada",partially_received:"Recepción parcial",received:"Recibida",disabled:"Desactivada",active:"Activo",inactive:"Inactivo",under_review:"En revisión",local_wholesale:"Mayorista local",published:"Publicada",draft:"Borrador",archived:"Archivada"};
export const label = key => labels[key] || key;
export const NEXT_STATES = { awaiting_payment:["canceled"],payment_rejected:["canceled"],confirmed: ["preparing"], preparing: ["ready_for_pickup", "in_transit"], ready_for_pickup: ["delivered"], in_transit: ["delivered"] };

export const dateText = value => value ? new Date(value).toLocaleString("es-PA",{timeZone:"America/Panama",day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}) : "—";
export const units = items => items.reduce((n,i)=>n+i.quantity,0);
export const matchesText = (text,q) => text.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().includes(q.trim().normalize("NFD").replace(/\p{M}/gu,"").toLowerCase());
