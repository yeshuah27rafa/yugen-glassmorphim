// Primitivas accesibles compartidas para formularios, estados y superficies superpuestas.
import { useEffect, useId, useRef } from "react";
import styles from "./primitives.module.css";

export function Button({ children, variant = "primary", className = "", ...props }) {
  return <button className={`${styles.button} ${styles[`button_${variant}`] || ""} ${className}`} {...props}>{children}</button>;
}

export function Field({ id, label, hint, error, children, className = "" }) {
  return (
    <div className={`${styles.field} ${className}`}>
      {label ? <label htmlFor={id}>{label}</label> : null}
      {children}
      {hint ? <small>{hint}</small> : null}
      {error ? <small className={styles.error} role="alert">{error}</small> : null}
    </div>
  );
}

export function Select({ id, label, options = [], value, onChange, ...props }) {
  return (
    <Field id={id} label={label}>
      <select id={id} value={value} onChange={onChange} {...props}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </Field>
  );
}

export function Dialog({ open, title, description, children, onClose, placement = "center", className = "" }) {
  const ref = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog === null) return;
    if (open && dialog.open === false) dialog.showModal();
    if (open === false && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`${styles.dialog} ${styles[`dialog_${placement}`] || ""} ${className}`}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <section className={styles.dialog_panel}>
        <header><h2 id={titleId}>{title}</h2>{description ? <p id={descriptionId}>{description}</p> : null}</header>
        {children}
      </section>
    </dialog>
  );
}

export function Drawer({ open, title, description, children, onClose }) {
  return <Dialog open={open} title={title} description={description} onClose={onClose} placement="drawer">{children}</Dialog>;
}

export function Sheet({ open, title, description, children, onClose }) {
  return <Dialog open={open} title={title} description={description} onClose={onClose} placement="sheet">{children}</Dialog>;
}

export function Toast({ children, kind = "success", onClose }) {
  return <div className={`${styles.toast} ${styles[`toast_${kind}`] || ""}`} role={kind === "error" ? "alert" : "status"} aria-live="polite">
    <span>{children}</span>{onClose ? <button type="button" onClick={onClose} aria-label="Cerrar aviso">Cerrar</button> : null}
  </div>;
}

export function Tabs({ items, value, onChange, label = "Secciones" }) {
  return <div className={styles.tabs} role="tablist" aria-label={label}>
    {items.map((item) => <button key={item.value} type="button" role="tab" aria-selected={value === item.value} className={value === item.value ? styles.tab_active : styles.tab} onClick={() => onChange(item.value)}>{item.label}</button>)}
  </div>;
}

export function Skeleton({ lines = 3, className = "" }) {
  return <div className={`${styles.skeleton} ${className}`} aria-label="Cargando" role="status">
    {Array.from({ length: lines }, (_, index) => <span key={index} />)}
  </div>;
}

export function EmptyState({ title, description, action }) {
  return <section className={styles.state}><h2>{title}</h2><p>{description}</p>{action}</section>;
}

export function ErrorState({ title = "No pudimos cargar esta sección", description, onRetry }) {
  return <section className={`${styles.state} ${styles.state_error}`} role="alert"><h2>{title}</h2><p>{description}</p>{onRetry ? <Button variant="secondary" onClick={onRetry}>Reintentar</Button> : null}</section>;
}
