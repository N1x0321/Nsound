// Dibujos propios para este juego (no copian logotipos ni ilustraciones de nadie).
const PETALS = ['#ff4d62', '#ff8a3d', '#ffc247', '#5fe08a', '#3b82f6', '#8b5cf6', '#ff2bd6'];

const DRAWINGS = {
  girasol: (
    <>
      {Array.from({ length: 14 }, (_, i) => (
        <path key={i} d="M32 4c5 6 6 12 0 18-6-6-5-12 0-18z" fill={PETALS[i % PETALS.length]} transform={`rotate(${(i * 360) / 14} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="12" fill="#6b3f1d" />
      <path d="M26 28h.1M32 26h.1M38 29h.1M28 34h.1M35 33h.1M31 39h.1M38 37h.1" stroke="#d99a4e" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  carita: (
    <>
      <circle cx="32" cy="32" r="28" fill="#ffd93d" />
      <path d="M23 25h.1M41 25h.1" stroke="#14161d" strokeWidth="7" strokeLinecap="round" />
      <path d="M19 39c6 11 20 11 26 0" fill="none" stroke="#14161d" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  rayo: <path d="M38 2 12 38h15l-4 24 29-38H36z" fill="#ffc247" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />,
  nota: <path d="M24 46V12l30-7v34h-6V18l-18 4v28c0 5-5 9-11 9S8 56 8 51s5-9 11-9c2 0 4 1 5 2zm30-7c0 5-5 9-11 9s-11-3-11-8 5-9 11-9c2 0 4 1 5 2z" fill="currentColor" />,
  destello: <path d="M32 2c4 18 12 26 30 30-18 4-26 12-30 30-4-18-12-26-30-30C20 28 28 20 32 2z" fill="currentColor" />,
  estrella: <path d="M32 4l8 19 20 2-15 14 4 20-17-10-17 10 4-20L4 25l20-2z" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />,
  llama: (
    <>
      <path d="M32 2c4 14 20 20 20 38 0 13-9 22-20 22S12 53 12 40c0-8 4-14 9-18 0 6 3 9 6 9-3-12 0-21 5-29z" fill="#ff5a1f" />
      <path d="M32 30c3 8 10 11 10 19a10 11 0 0 1-20 0c0-4 2-7 5-9 0 3 1 4 3 4-2-6-1-10 2-14z" fill="#ffd23f" />
    </>
  ),
  gafas: (
    <g fill="#14161d" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
      <path d="M4 24h24l-3 16H9zM36 24h24l-5 16H39z" />
      <path d="M28 27c3-3 5-3 8 0M4 24 2 18M60 24l2-6" fill="none" strokeLinecap="round" />
    </g>
  ),
  corazon: <path d="M32 58C-2 36 6 6 22 8c5 0 9 4 10 9 1-5 5-9 10-9 16-2 24 28-10 50z" fill="currentColor" />,
  ala: (
    <g fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M60 44C48 20 26 10 3 12c4 10 11 12 18 13-5 3-10 3-14 2 5 10 15 12 23 10-4 4-8 5-12 5 9 8 20 6 25-1-1 6-4 9-8 11 12 3 22-2 25-8z" />
    </g>
  ),
  alas: (
    <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="32" cy="12" rx="13" ry="4" />
      <path d="M30 40C22 22 10 20 2 22c2 8 6 9 10 10-3 2-5 3-8 2 3 8 10 9 14 8-2 3-4 4-6 4 6 6 14 2 18-6zM34 40c8-18 20-20 28-18-2 8-6 9-10 10 3 2 5 3 8 2-3 8-10 9-14 8 2 3 4 4 6 4-6 6-14 2-18-6z" />
    </g>
  ),
  balon: (
    <>
      <circle cx="32" cy="32" r="27" fill="#ff7a45" />
      <path d="M5 32h54M32 5v54M13 13c12 10 12 28 0 38M51 13c-12 10-12 28 0 38" fill="none" stroke="#14161d" strokeWidth="3" />
    </>
  ),
  zapatilla: (
    <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 40V16l14-4 6 10 12 8 18 5c5 1 7 5 7 10H4z" />
      <path d="M4 52h57M26 27l-4 5M33 31l-4 5M10 40c12 0 24-2 30-6" />
    </g>
  ),
};

export default function Doodle({ name }) {
  return <svg className={`doodle ${name}`} viewBox="0 0 64 64" aria-hidden="true">{DRAWINGS[name]}</svg>;
}
