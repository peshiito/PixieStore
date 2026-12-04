// Cliente de nuestra API (en desarrollo, Vite la redirige al backend en el puerto 4100).

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Llama a la API y devuelve `data`. Si falla, tira un ApiError con un código estable. */
export async function api(path, { method = "GET", body } = {}) {
  // Con FormData (foto de la reseña) el navegador arma el multipart solo.
  const form = typeof FormData !== "undefined" && body instanceof FormData;
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body && !form ? { "Content-Type": "application/json" } : undefined,
      body: body ? (form ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Sin conexión con la tienda");
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new ApiError(res.status, json?.code || "INTERNAL_ERROR", json?.error || "Error de la tienda");
  }
  return json.data;
}

/** Fecha corta para el historial: "Hoy" o "12 nov". */
export function shortDate(iso) {
  const d = new Date(iso);
  if (d.toDateString() === new Date().toDateString()) return "Hoy";
  return d.toLocaleDateString("es-AR", { day: "numeric", month: "short" }).replace(".", "");
}
