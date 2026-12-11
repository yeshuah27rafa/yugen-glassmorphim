// Registro cronol贸gico de cambios administrativos, con filtros y fichas expandibles independientes.
import { useMemo, useState } from "react";
import { useApi } from "../../hooks/useApi.js";
import DataState from "../DataState.jsx";

const TYPES = [
  { value: "", label: "Todas las 谩reas" },
  { value: "pieza", label: "Piezas" },
  { value: "categoria", label: "Categor铆as" },
  { value: "obra", label: "Obras" },
  { value: "solicitud", label: "Solicitudes" },
  { value: "mensaje", label: "Mensajes" },
  { value: "cliente", label: "Clientes" },
  { value: "sistema", label: "Sistema" }
];
const ACTIONS = {
  creado: "Creaci贸n", actualizado: "Edici贸n", eliminado: "Eliminaci贸n", estado: "Cambio de estado",
  nota: "Nota interna", contactado: "Contacto registrado", revisado: "Revisi贸n", ejecutado: "Proceso ejecutado"
};
const ACTION_FILTERS = [{ value: "", label: "Todas las acciones" }, ...Object.entries(ACTIONS).map(([value, label]) => ({ value, label }))];
const TYPE_LABELS = { pieza: "Pieza", categoria: "Categor铆a", obra: "Obra", solicitud: "Solicitud", mensaje: "Mensaje", cliente: "Cliente", sistema: "Sistema" };
const DETAIL_LABELS = {
  fields: "Campos modificados", itemCount: "Piezas incluidas", deliveryMethod: "Forma de entrega",
  created: "Registros creados", updated: "Registros actualizados", deleted: "Registros eliminados",
  scanned: "Registros revisados", anonymized: "Registros anonimizados", removed: "Registros eliminados",
  pending: "Solicitudes pendiente痘玘