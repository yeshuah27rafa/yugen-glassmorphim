import sample from "./sample.json";

// El sitio estático solo tiene acceso a las siete ediciones públicas de muestra.
export function previewRequest(path, method, body) {
  if (method === "GET" && Object.hasOwn(sample, path)) return sample[path];
  if (method === "POST" && path === "/carrito/resumen") {
    return { lines: body.items.map(line => {
      const p = sample["/products"].find(p => p._id === line.productId);
      const missing = !p || p.availability !== "en_stock" || line.quantity > p.availableUnits;
      return { ...p, ...line, missing, unavailableReason: missing ? "Revisa las existencias de esta edición." : "" };
    }) };
  }
  const error = new Error("El acceso a cuentas y pedidos requiere el servidor independiente de pruebas.");
  error.status = path.endsWith("/me") ? 401 : 503;
  error.data = {};
  throw error;
}
