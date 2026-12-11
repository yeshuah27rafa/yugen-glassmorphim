// Presentaci贸n neutral del recorrido de una solicitud. No altera los estados del backend.
const FLOW_STAGES = [
  { key: "received", label: "Recibida" },
  { key: "review", label: "Revisi贸n" },
  { key: "approved", label: "Aprobada" },
  { key: "coordination", label: "En coordinaci贸n" },
  { key: "completed", label: "Completada" }
];

const STAGE_INDEX = {
  nueva: 1,
  aprobada: 2,
  en_proceso: 3,
  completada: 4
};

const TERMINAL_STATUS = {
  rechazada: {
    key: "not-approved",
    label: "No aprobada",
    message: "En esta ocasi贸n no fue posible continuar con la solicitud. Puedes escribirnos si deseas aclarar alguna duda."
  },
  cancelada: {
    key: "cancelled",
    label: "Cancelada",
    message: "La solicitud se cancel贸 y el proceso termin贸 aqu铆. No se complet贸 la coordinaci贸n."
  }
};

const ACTIVE_MESSAGES = {
  nueva: "Recibimos tu solicitud y se encuentra en revisi贸n. Te avisaremos cuando haya una actualizaci贸n.",
  aprobada: "Tu solicitud fue aprobada. El siguiente paso es coordinar los detalles contigo.",
  en_proceso: "La coordinaci贸n est谩 en curso. Puedes consultar aqu铆 cada actualizaci贸n.",
  completada: "La solicitud se marc贸 como completada. Gracias por coordinar con Yugen."
};

function previousStatusBeforeTerminal(history, terminalStatus) {
  const entries = Array.isArray(history) ? history : [];
  const terminalIndex = entries.findIndex((entry) => entry?.to === terminalStatus);
  if (terminalIndex < 0) return "nueva";

  for (let in痘玘