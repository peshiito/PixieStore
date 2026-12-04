/**
 * Filtro automático: las reseñas se publican solas, salvo que tengan algo que el equipo tiene que ver
 * antes. Devuelve el motivo ("Tiene un link") o null si se puede publicar.
 * Se compara sin tildes, en minúsculas y sin separadores raros ("f.r.e.e  f i r e" también cae).
 */
const plain = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
const squash = (s: string) => plain(s).replace(/[^a-z0-9]/g, '');

const LINK =
  /(https?:\/\/|www\.|\b[a-z0-9-]{2,}\.(com|net|org|ar|io|gg|me|ly|xyz|link|store|shop|app|site)\b)/i;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const MENTION = /(^|\s)@\w/;
// 8 dígitos o más (con espacios, guiones o puntos en el medio): parece un teléfono o una cuenta.
const PHONE = /(\d[\s.-]?){8,}/;
/** Nombres que la tienda no puede mostrar (marcas del juego). */
const BRANDS = ['freefire', 'garena'];
/** Insultos y groserías comunes (Argentina). Al dudar, mejor que lo vea el equipo. */
const RUDE = [
  'puto',
  'puta',
  'forro',
  'forra',
  'pelotud',
  'concha',
  'chota',
  'mierda',
  'hdp',
  'hijodeputa',
  'idiota',
  'imbecil',
  'tarado',
  'mogolic',
  'cagaron',
  'chorro',
  'chorros',
  'estafa',
  'estafador',
];

/**
 * Antes de revisar: formas "anchas" o de compatibilidad a normales (ｗｗｗ → www) y sin caracteres
 * invisibles (espacios de ancho cero y similares), así no se puede esquivar el filtro con eso.
 */
const clean = (s: string) => s.normalize('NFKC').replace(/[\p{Cf}\u200b-\u200f\u2060\ufeff]/gu, '');

export function heldReason(raw: string | null): string | null {
  if (!raw) return null;
  const text = clean(raw);
  if (EMAIL.test(text)) return 'Tiene un mail';
  if (LINK.test(text)) return 'Tiene un link';
  if (MENTION.test(text)) return 'Menciona a alguien (@)';
  if (PHONE.test(text)) return 'Tiene un número largo (teléfono o cuenta)';
  const s = squash(text);
  if (BRANDS.some((b) => s.includes(b)))
    return 'Nombra el juego (no se puede mostrar en la tienda)';
  const words = plain(text).split(/[^a-z0-9]+/);
  if (RUDE.some((w) => words.some((x) => x.startsWith(w)) || (w.length > 5 && s.includes(w)))) {
    return 'Tiene insultos o acusaciones';
  }
  return null;
}
