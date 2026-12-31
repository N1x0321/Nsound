// Artistas con emblema propio en la pista. No son sus logotipos: son dibujos hechos para este juego.
// Para usar un logo que se tenga permiso de usar: dejarlo en public/artistas/<id>.png
export const ARTISTS = [
  { id: 'feid', match: /\b(feid|ferxxo)\b/i, name: 'Feid', mark: 'F', color: '#3ddc84' },
  { id: 'j-balvin', match: /\bj\.? ?balvin\b/i, name: 'J Balvin', mark: 'JB', color: '#ffc247', sneakers: true, doodles: ['carita', 'rayo', 'zapatilla', 'girasol'] },
  { id: 'blessd', match: /\bblessd\b/i, name: 'Blessd', mark: 'B', color: '#6c9bff' },
  { id: 'ryan-castro', match: /\bryan castro\b/i, name: 'Ryan Castro', mark: 'RC', color: '#ff7a45', sneakers: true, doodles: ['zapatilla'] },
];

/** Artistas de la lista que aparecen en el nombre o el título (colaboraciones incluidas). */
export const artistsIn = (text) => ARTISTS.filter((a) => a.match.test(text));
