// api/client.js
// Única puerta de salida del frontend hacia la API. Se preservan rutas, credenciales y tokens CSRF.
export const preview = import.meta.env.MODE === "preview";
const API_URL = import.meta.env.VITE_API_URL || "/api";

let adminCsrf = "";
let customerCsrf = "";

export function setCsrfToken(token) {
  adminCsrf = token || "";
}

export function hasCustomerSessionToken() {
  return Boolean(customerCsrf);
}

export function setCustomerCsrfToken(token) {
  customerCsrf = token || "";
}

// Envía peticiones y permite cancelar lecturas sin alterar el contrato HTTP.
async function apiRequest(path, method, body, csrf, options = {}) {
  if (preview) return (await import("./preview.js")).previewRequest(path, method, body);
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (method !== "GET" && csrf !== "") headers["X-CSRF-Token"] = csrf;

  let response;
  try {
    response = await fetch(API_URL + path, {
      method,
      credentials: "include",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: options.signal
    });
  } catch (networkError) {
    if (networkError.name === "AbortError") throw networkError;
    const error = new Error("No pudimos conectar con el servidor. Intenta de nuevo en un momento.");
    error.status = 0;
    error.data = {};
    throw error;
  }

  const data = await response.json().catch(() => ({}));
  if (response.ok === false) {
    const error = new Error(data.error || "No pudimos completar la solicitud.");
    error.status = response.status;
    error.data = data;
    throw error;
  }
  if (method !== "GET" && path.startsWith("/admin/")) window.dispatchEvent(new Event("yugen:catalog-updated"));
  return data;
}

// Rutas de administración y públicas: usan el token de administración en escrituras.
export function apiGet(path, options = {}) {
  return apiRequest(path, "GET", undefined, adminCsrf, options);
}

export function apiPost(path, body) {
  return apiRequest(path, "POST", body, adminCsrf);
}

export function apiPut(path, body) {
  return apiRequest(path, "PUT", body, adminCsrf);
}

export function apiDelete(path) {
  return apiRequest(path, "DELETE", undefined, adminCsrf);
}

// Rutas de cliente: usan el token de cliente.
export function clienteGet(path) {
  return apiRequest(path, "GET", undefined, customerCsrf);
}

export function clientePut(path, body) {
  return apiRequest(path, "PUT", body, customerCsrf);
}

export function clienteDelete(path, body) {
  return apiRequest(path, "DELETE", body, customerCsrf);
}

export function clientePost(path, body) {
  return apiRequest(path, "POST", body, customerCsrf);
}

export async function clienteUpload(path, fields) {
  if (preview) throw new Error("La vista de prueba no admite archivos.");
  const formData = new FormData();
  Object.entries(fields || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") formData.append(key, value);
  });
  let response;
  try {
    response = await fetch(API_URL + path, {
      method: "POST",
      credentials: "include",
      headers: customerCsrf ? { "X-CSRF-Token": customerCsrf } : {},
      body: formData
    });
  } catch (networkError) {
    if (networkError.name === "AbortError") throw networkError;
    const error = new Error("No pudimos conectar con el servidor. Intenta de nuevo en un momento.");
    error.status = 0;
    throw error;
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "No pudimos completar la solicitud.");
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}
