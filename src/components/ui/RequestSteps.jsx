// Indicador compartido de los pasos de compra y verificación manual de pago.
import styles from "./RequestSteps.module.css";

const STEPS = [
  { id: "carrito", label: "Bolsa" },
  { id: "datos", label: "Entrega" },
  { id: "pago", label: "Pago" },
  { id: "confirmacion", label: "Confirmación" }
];

export default function RequestSteps({ active }) {
  const activeIndex = STEPS.findIndex((step) => step.id === active);
  return <ol className={styles.steps} aria-label="Pasos de la solicitud">
    {STEPS.map((step, index) => (
      <li key={step.id} data-state={index < activeIndex ? "complete" : index === activeIndex ? "current" : "upcoming"} aria-current={index === activeIndex ? "step" : undefined}>
        <span>{String(index + 1).padStart(2, "0")}</span>
        <strong>{step.label}</strong>
      </li>
    ))}
  </ol>;
}
