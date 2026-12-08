/** Azar con semilla: la demo sale igual cada vez que se reinicia. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  const pick = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)] as T;
  const weighted = <T extends { weight: number }>(list: readonly T[]): T => {
    let r = next() * list.reduce((a, b) => a + b.weight, 0);
    for (const item of list) if ((r -= item.weight) < 0) return item;
    return list[list.length - 1] as T;
  };
  return { next, int, pick, weighted };
}

export type Rng = ReturnType<typeof seeded>;

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
/** Código con el formato real (AB790-803), único dentro de la demo. */
export function codeMaker(rng: Rng) {
  const used = new Set<string>();
  return (): string => {
    for (;;) {
      const d = (n: number) => String(rng.int(0, 10 ** n - 1)).padStart(n, '0');
      const code = `${rng.pick([...LETTERS])}${rng.pick([...LETTERS])}${d(3)}-${d(3)}`;
      if (!used.has(code)) return (used.add(code), code);
    }
  };
}
