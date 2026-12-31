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
