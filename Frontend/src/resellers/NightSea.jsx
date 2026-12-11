import Jelly from "../components/Jelly";

// Fondo fijo de "Mar de noche": rayos de luna, plancton que titila, burbujas y animalitos
// que cruzan despacio (cardumen, manta, tortuga) más medusas. Todo con transform/opacity;
// con "reducir movimiento" quedan quietos.
const FISH = "M0 0 C 8 -7 20 -7 26 0 C 20 7 8 7 0 0Z M26 0 L 34 -6 L 33 6Z";

function School({ n = 9, className }) {
  return (
    <svg className={`ns-school ${className}`} viewBox="0 0 240 110" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <g key={i} transform={`translate(${12 + ((i * 53) % 200)} ${14 + ((i * 31) % 80)}) scale(${0.65 + ((i * 7) % 5) / 10})`}>
          <path d={FISH} className="ns-fish" style={{ "--d": `${(i % 4) * 0.35}s` }} transform="scale(-1 1)" />
        </g>
      ))}
    </svg>
  );
}

function Manta() {
  return (
    <svg className="ns-manta" viewBox="0 0 200 150" aria-hidden="true">
      <g className="ns-manta-body">
        <path d="M100 20 C 122 22 142 36 198 54 C 152 58 128 64 112 78 L 104 98 L 96 98 L 88 78 C 72 64 48 58 2 54 C 58 36 78 22 100 20 Z" />
        <path d="M100 98 Q 102 124 98 148" className="ns-line" />
      </g>
    </svg>
  );
}

function Turtle() {
  return (
    <svg className="ns-turtle" viewBox="0 0 140 150" aria-hidden="true">
      <path className="ns-flip ns-flip-l" d="M44 56 C 20 44 6 52 2 64 C 18 66 32 66 46 70Z" />
      <path className="ns-flip ns-flip-r" d="M96 56 C 120 44 134 52 138 64 C 122 66 108 66 94 70Z" />
      <path className="ns-flip-back" d="M50 108 C 38 116 34 126 38 132 C 46 126 54 120 58 112Z M90 108 C 102 116 106 126 102 132 C 94 126 86 120 82 112Z" />
      <circle cx="70" cy="26" r="11" />
      <ellipse cx="70" cy="80" rx="32" ry="40" />
      <path className="ns-shell" d="M70 46 L 84 62 L 80 84 L 70 96 L 60 84 L 56 62Z M70 46 V 40 M84 62 L 98 58 M80 84 L 96 94 M60 84 L 44 94 M56 62 L 42 58 M70 96 V 118" />
    </svg>
  );
}

export default function NightSea() {
  return (
    <div className="ns" aria-hidden="true">
      <div className="ns-rays" />
      <div className="ns-plankton" />
      <div className="ns-plankton ns-plankton-b" />
      <School className="ns-school-a" />
      <School n={6} className="ns-school-b" />
      <Manta />
      <Turtle />
      <div className="ns-jelly ns-j1">
        <Jelly width={140} phase={0.4} />
      </div>
      <div className="ns-jelly ns-j2">
        <Jelly width={86} phase={2.1} />
      </div>
      <div className="ns-jelly ns-j3">
        <Jelly width={58} phase={3.7} />
      </div>
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} className="ns-bubble" style={{ "--x": `${(i * 37) % 100}%`, "--s": `${4 + (i % 4) * 3}px`, "--t": `${11 + (i % 5) * 3}s`, "--delay": `${-(i * 2.3)}s` }} />
      ))}
    </div>
  );
}
