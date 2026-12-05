// Cliente de /api/admin: manda la cookie de sesión y el header anti-CSRF que exige el backend.
/** Error de la API con un código estable (el mismo formato que usa la tienda). */
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function adminApi(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`/api/admin${path}`, {
      method,
      credentials: "same-origin",
      headers: {
        "X-Requested-With": "PixieEze",
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Sin conexión con el servidor");
  }
  const json = await res.json().catch(() => null);
  if (res.status === 401 && !path.startsWith("/auth/")) window.dispatchEvent(new Event("adm:expired"));
  if (!res.ok || !json?.success) {
    throw new ApiError(res.status, json?.code || "INTERNAL_ERROR", json?.error || "Error del servidor");
  }
  return json.data;
}

export const money = (n) => `$ ${Number(n || 0).toLocaleString("es-AR")}`;
export const dateTime = (iso) =>
  iso ? new Date(iso).toLocaleString("es-AR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }) : "—";

/** Estados del pedido con su etiqueta y tono (el color solo comunica estado). */
export const STATUS = {
  PAGO: { label: "Esperando pago", tone: "muted", icon: "clock" },
  PENDIENTE: { label: "Cargando", tone: "info", icon: "refresh" },
  ENTREGADO: { label: "Entregado", tone: "ok", icon: "checkCircle" },
  REVISION: { label: "Pago en revisión", tone: "warn", icon: "alert" },
  DEMORADO: { label: "Demorado", tone: "warn", icon: "hourglass" },
  FALLIDO: { label: "Fallido", tone: "bad", icon: "xCircle" },
  VENCIDO: { label: "Vencido", tone: "muted", icon: "ban" },
};
