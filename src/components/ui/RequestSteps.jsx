// Indicador compartido de los tres pasos de una solicitud sin cobro en línea.
import styles from "./RequestSteps.module.css";

const STEPS = [
  { id: "carrito", label: "Carrito" },
  { id: "datos", label: "Datos" },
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
