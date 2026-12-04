// Datos del JADH simulado. Precios INVENTADOS (los reales no van al repo: es público).

const pkg = (package_id: number, name: string, price: number) => ({
  package_id,
  name,
  price,
  available: true,
});

export const MOCK_PRODUCTS = [
  {
    product_id: 63,
    name: 'Freefire Automático (simulado)',
    slug: 'freefire-auto',
    category: 'Juegos',
    mode: 'id' as const,
    fields: [{ name: 'player_id' }],
    packages: [
      pkg(314, '110💎', 0.5),
      pkg(315, '341💎', 1.5),
      pkg(316, '572💎', 2.5),
      pkg(317, '1166💎', 5),
      pkg(318, '2398💎', 10),
      pkg(319, '6160💎', 25),
    ],
  },
];

export type MockScenario =
  'ok' | 'slow' | 'review' | 'fail' | 'invalid' | 'no_balance' | 'unverifiable';

/**
 * Cómo se comporta el simulador según cómo termina el ID de jugador:
 * …000 ID inválido · …111 sin saldo · …202 tarda (202 y después completa) ·
 * …777 queda en revisión y después completa · …666 falla con reembolso · …555 no se puede verificar
 * (como Free Fire en el JADH real) pero la recarga sale · cualquier otro: al toque.
 */
export function mockScenario(playerId: string): MockScenario {
  if (playerId.endsWith('000')) return 'invalid';
  if (playerId.endsWith('111')) return 'no_balance';
  if (playerId.endsWith('202')) return 'slow';
  if (playerId.endsWith('777')) return 'review';
  if (playerId.endsWith('666')) return 'fail';
  if (playerId.endsWith('555')) return 'unverifiable';
  return 'ok';
}
