// Estilo de la pista de cada artista. Los dibujos están hechos para este juego: no son sus logotipos.
// Para usar un logo que se tenga permiso de usar: dejarlo en public/artistas/<id>.png
export const ARTISTS = [
  { id: 'feid', match: /\b(feid|ferxxo)\b/i, name: 'Feid', color: '#3ddc84', color2: '#b6ff5a', motifs: ['gafas', 'corazon', 'nota'], notes: ['nota', 'gafas', 'corazon'] },
  { id: 'j-balvin', match: /\bj\.? ?balvin\b/i, name: 'J Balvin', color: '#ffc247', color2: '#ff2bd6', rainbow: true, shoe: 'jordan-j-balvin', motifs: ['girasol', 'carita', 'rayo'], notes: ['girasol', 'carita', 'nota'] },
  { id: 'blessd', match: /\bblessd\b/i, name: 'Blessd', color: '#5aa2ff', color2: '#b46bff', wings: true, motifs: ['estrella', 'estrella', 'nota'], notes: ['estrella', 'nota'] },
  { id: 'ryan-castro', match: /\bryan castro\b/i, name: 'Ryan Castro', color: '#ff7a1f', color2: '#ffc247', shoe: 'jordan-ryan-castro', fire: true, motifs: ['balon', 'llama', 'balon'], notes: ['balon', 'llama'] },
];

/** El estilo de la casa: canciones sin estilo propio, o con los dibujos apagados. */
export const NSOUND = { id: 'nsound', name: 'Nsound', color: '#35c8ff', color2: '#c04bff', gauges: true, motifs: ['nota', 'destello', 'nota'], notes: ['nota', 'destello'] };

/** Artistas de la lista que aparecen en el nombre o el título (colaboraciones incluidas). */
export const artistsIn = (text) => ARTISTS.filter((a) => a.match.test(text));
export const themeFor = (text, art = true) => (art && artistsIn(text)[0]) || NSOUND;
