/**
 * Caídas simuladas para probar el mantenimiento automático (POST /api/dev/outage). Solo las leen
 * los clientes SIMULADOS de JADH y Chytapay: los reales nunca miran esto.
 */
export const simulatedOutage = { jadh: false, chytapay: false };
