// Zapatilla propia del juego (no es de ninguna marca), pintada con los colores del artista.
export default function Sneaker({ theme, flip }) {
  return (
    <svg className={flip ? 'sneaker flip' : 'sneaker'} viewBox="0 0 100 70">
      <path d="M8 24c10-2 16 4 24 4l8-12 12 2c8 14 24 16 34 22 7 4 8 8 8 14H8c-4-8-5-22 0-30z" fill="var(--c)" />
      <path d="M40 16c4 16 18 22 34 26l-10 8H30c-4-12-12-18-22-26 10-2 16 4 24 4z" fill="#f4f7ff" opacity=".9" />
      <path d="M8 40c20 2 30 12 52 12 14 0 22-8 34-6" fill="none" stroke="var(--c2)" strokeWidth="5" strokeLinecap="round" />
      <path d="M45 22l10 4M49 30l11 3M55 36l11 3" stroke="#14161d" strokeWidth="3" strokeLinecap="round" />
      <path d="M6 54h90c0 8-4 10-12 10H18c-8 0-12-2-12-10z" fill="#fff" />
      <path d="M8 59h86" stroke="var(--c)" strokeWidth="2.5" />
      {theme.wings && <path d="M26 30C18 10 8 6 1 8c2 8 6 9 10 10-3 2-6 2-8 1 3 8 9 9 13 8-2 3-5 4-7 4 6 6 14 4 18-1z" fill="#fff" stroke="var(--c)" strokeWidth="2" />}
    </svg>
  );
}
