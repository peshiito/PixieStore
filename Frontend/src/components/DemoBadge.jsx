/**
 * Cinta de la demo pública: solo aparece cuando el backend corre con DEMO_MODE=si
 * (GET /api/store/status → demo). En producción nunca se ve.
 */
import "./DemoBadge.css";

export default function DemoBadge({ show }) {
  if (!show) return null;
  return (
    <p className="demo-badge" role="note">
      <strong>Demo</strong> Todo es de prueba, no se cobra nada
    </p>
  );
}
