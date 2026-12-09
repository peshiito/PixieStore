/** Permisos que el dueño puede dar a cada ayudante. El dueño (OWNER) tiene todos y maneja el equipo. */
export const PERMISSIONS = {
  'orders.view': 'Ver pedidos',
  'orders.manage': 'Aprobar pagos en revisión, marcar reembolsos y reintentar recargas',
  'reviews.manage': 'Moderar reseñas',
  'revocations.manage': 'Atender pedidos de arrepentimiento',
  'packages.edit': 'Cambiar precios y pausar paquetes',
  'provider.view': 'Ver el saldo del proveedor (JADH)',
  'finance.view': 'Ver costos, ganancias, métricas y el Excel',
  'metrics.view': 'Ver métricas de ventas (sin costos ni ganancias)',
  'store.manage': 'Mantenimiento, cargas automáticas, dólar y comisión',
  'resellers.view': 'Revendedores: ver cuentas, compras y ranking',
  'resellers.manage': 'Revendedores: crear, editar, pausar y cambiar contraseñas',
  'resellers.balance': 'Revendedores: sumar, restar o devolver saldo a mano',
} as const;

export type Permission = keyof typeof PERMISSIONS;
export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

/** Lo que tiene un ayudante nuevo hasta que el dueño lo cambie. */
export const STAFF_DEFAULTS: Permission[] = ['orders.view', 'reviews.manage'];

export const isPermission = (p: unknown): p is Permission =>
  typeof p === 'string' && Object.hasOwn(PERMISSIONS, p);

/** Permisos efectivos. Lo guardado se filtra: una clave desconocida en la base no da nada. */
export function effectivePermissions(admin: {
  role: 'OWNER' | 'STAFF';
  permissions: unknown;
}): Permission[] {
  if (admin.role === 'OWNER') return ALL_PERMISSIONS;
  if (!Array.isArray(admin.permissions)) return STAFF_DEFAULTS;
  return ALL_PERMISSIONS.filter((p) => (admin.permissions as unknown[]).includes(p));
}
