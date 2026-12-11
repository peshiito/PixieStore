/**
 * Avatar de reseña: una medusita propia para cada nombre (misma persona = misma medusa).
 * El nombre elige el color, la forma de la campana, cuántos tentáculos y cómo ondulan; la inicial va en la campana.
 */
const TONES = [
  ["#84B3CE", "#16587B"],
  ["#F5EEDD", "#84B3CE"],
  ["#A9CBDF", "#0F4766"],
  ["#CFE2EC", "#16587B"],
  ["#E9D9F0", "#6E5A93"],
  ["#F3D7C9", "#9A5B47"],
];

function hash(s) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}

export default function JellyAvatar({ name = "", size = 54 }) {
  const h = hash(name.trim().toLowerCase() || "pixie");
  const [bell, deep] = TONES[h % TONES.length];
  const tall = 15 + ((h >> 3) % 6); // alto de la campana
  const legs = 3 + ((h >> 6) % 3);
  const wave = 2 + ((h >> 9) % 3);
  const tilt = ((h >> 12) % 17) - 8;
  const initial = (name.trim()[0] || "?").toUpperCase();
  const top = 30 - tall;
  const xs = Array.from({ length: legs }, (_, k) => 19 + (k * 26) / (legs - 1));
  return (
    <svg className="jelly-av" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="32" fill={deep} />
      <circle cx="32" cy="32" r="31" fill="none" stroke={bell} strokeOpacity=".35" />
      <g transform={`rotate(${tilt} 32 32) translate(32 30) scale(1.28) translate(-32 -30)`}>
        {xs.map((x, k) => (
          <path
            key={k}
            d={`M${x} 31 q${k % 2 ? wave : -wave} 6 0 11 q${k % 2 ? -wave : wave} 6 0 11`}
            fill="none"
            stroke={bell}
            strokeOpacity=".75"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        ))}
        <path d={`M14 31 Q14 ${top} 32 ${top} Q50 ${top} 50 31 Q46 34 41 31.5 Q36.5 34.5 32 31.5 Q27.5 34.5 23 31.5 Q18 34 14 31Z`} fill={bell} />
        <ellipse cx="24" cy={top + 6} rx="4" ry="2.2" fill="#fff" opacity=".55" />
        <text x="32" y="28.5" textAnchor="middle" fontSize="13" fontWeight="900" fill={deep} fontFamily="Nunito, sans-serif">
          {initial}
        </text>
      </g>
    </svg>
  );
}
