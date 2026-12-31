// Estilo de cada artista: pista y menú salen de las maquetas del autor (public/arte).
// fuga = altura (0-1 del fondo) hacia la que se juntan los carriles; medidas del menú, en píxeles de la maqueta (756 de ancho).
export const ARTISTS = [
  {
    id: 'j-balvin', zapatillas: true, match: /\bj\.? ?balvin\b/i, name: 'J Balvin', tab: 'J Balvin 🌼', color: '#ffc93d', color2: '#ff4fb8', road: '#090a1a', page: '#0b1024', extras: ['flor', 'carita', 'rayo'], fuga: 0.12,
    menu: { logo: [124, 126], banner: [426, 44], row: [700, 133], tabs: 100, lines: ['#ffd23f', '#3b9dff', '#ff3b4e'], chips: ['#ff4fb8', '#35c8ff', '#a06bff'], modo: '-26.5% -5.4% -22.9% -4.2%', nivel: '-15.8% -9.1% -15.8% -9.1%', dado: '-20.7% -20% -21.8% -15.6%', chip: '-25.4% -7.9% -35.8% -7.4%' },
  },
  {
    id: 'feid', zapatillas: true, match: /\b(feid|ferxxo)\b/i, name: 'Feid', tab: 'Ferxxo 💚', color: '#4dff7c', color2: '#b6ff5a', road: '#03140c', page: '#041819', extras: ['gafas', 'corazon'], fuga: 0.12,
    menu: { logo: [108, 106], banner: [402, 118], row: [700, 120], tabs: 72, lines: ['#7dff5a', '#3ddc84', '#3ddc84'], chips: ['#2f6b55'], modo: '-21.9% -7.4% -15.6% -4.4%', nivel: '-13.6% -9.1% -11.9% -7.3%', dado: '-21.2% -21.3% -21.2% -15.7%', chip: '-27.4% -12.1% -27.4% -9.1%' },
  },
  {
    id: 'blessd', zapatillas: true, match: /\bblessd\b/i, name: 'Blessd', tab: 'Blessd 🪽', color: '#5cb8ff', color2: '#a56bff', road: '#050a1c', page: '#0c1124', extras: ['estrella', 'nota'], fuga: 0.12,
    menu: { logo: [108, 110], banner: [464, 112], sub: 'Barrio & Colombia Hits 🇨🇴', row: [700, 125], tabs: 84, lines: ['#ffd23f', '#2f7bff', '#ff3b4e'], chips: ['#7a5cff', '#3d5a80'], modo: '-17.6% -6.5% -12.2% -5%', nivel: '-16.1% -9% -23.2% -6.8%', dado: '-24.7% -15.6% -21% -13.3%', chip: '-27.3% -6.9% -27.3% -7.9%' },
  },
  {
    id: 'ryan-castro', zapatillas: true, match: /\bryan castro\b/i, name: 'Ryan Castro', tab: 'Ryan Castro 🏀', color: '#ff8a2b', color2: '#ffc93d', road: '#150804', page: '#17120d', extras: ['balon'], fuga: 0.12,
    menu: { logo: [120, 110], banner: [610, 87], sub: '🇨🇴 COLOMBIA STREET SOUNDS', row: [700, 110], tabs: 68, lines: ['#ffb02e'], chips: ['#a8762a', '#5a4a34'], modo: '-6.6% -1.2% -6.6% -1.2%', nivel: '-4.8% -1.8% -4.8% -2.3%', dado: '-8% -7.1% -6.7% -7.1%', chip: '-9.3% -2.5% -9.3% -2.5%' },
  },
  {
    id: 'karol-g', match: /\bkarol g\b/i, name: 'Karol G', tab: 'Karol G 🦈', color: '#ff5fb0', color2: '#b46bff', road: '#170617', page: '#1c0a1c', extras: ['corazon-k', 'tiburon', 'rosa'], fuga: 0.03,
    menu: { logo: [119, 128], banner: [660, 265], sub: 'LA BICHOTA · COLOMBIA', subY: '71%', row: [698, 133], tabs: 80, lines: ['#ffb02e', '#35c8ff', '#ff3b7e'], chips: ['#ff5fb0', '#b46bff'], modo: '-24.2% -4% -24.2% -2.6%', nivel: '-29% -4.1% -35.5% -3.4%', dado: '-12.8% -14.6% -12.8% -9.8%', chip: '-26.7% -5.4% -30% -5.4%' },
  },
  {
    id: 'shakira', match: /\bshakira\b/i, name: 'Shakira', tab: 'Shakira 🐺', color: '#ffc53d', color2: '#ff7a2b', road: '#140c03', page: '#1a1208', extras: ['corona', 'guitarra'], fuga: 0.03,
    menu: { logo: [119, 128], banner: [660, 265], row: [698, 133], tabs: 80, lines: ['#ffb02e', '#35c8ff', '#ff3b4e'], chips: ['#d99a2b', '#ff7a2b'], modo: '-24.2% -4% -24.2% -2.6%', nivel: '-29% -4.1% -35.5% -3.4%', dado: '-12.8% -14.6% -12.8% -9.8%', chip: '-26.7% -5.4% -30% -5.4%' },
  },
  {
    id: 'carlos-vives', match: /\bcarlos vives\b/i, name: 'Carlos Vives', tab: 'Carlos Vives 🪗', color: '#23d3c0', color2: '#ffa42b', road: '#04130f', page: '#07191b', extras: ['acordeon', 'sombrero'], fuga: 0.03,
    menu: { logo: [119, 128], banner: [660, 265], row: [698, 133], tabs: 80, lines: ['#ffb02e', '#23d3c0', '#35c8ff'], chips: ['#e0a030', '#23d3c0'], modo: '-24.2% -4% -24.2% -2.6%', nivel: '-29% -4.1% -35.5% -3.4%', dado: '-12.8% -14.6% -12.8% -9.8%', chip: '-26.7% -5.4% -30% -5.4%' },
  },
  {
    id: 'grupo-niche', match: /\b(grupo )?niche\b/i, name: 'Grupo Niche', tab: 'Grupo Niche 🎺', color: '#3f8cff', color2: '#ffb02e', road: '#050b1e', page: '#071026', extras: ['trompeta', 'conga'], fuga: 0.03,
    menu: { logo: [119, 128], banner: [660, 265], row: [698, 133], tabs: 80, lines: ['#ffb02e', '#35c8ff', '#3f6bff'], chips: ['#3f8cff', '#ffb02e'], modo: '-24.2% -4% -24.2% -2.6%', nivel: '-29% -4.1% -35.5% -3.4%', dado: '-12.8% -14.6% -12.8% -9.8%', chip: '-26.7% -5.4% -30% -5.4%' },
  },
];

/** El estilo de la casa: canciones sin estilo propio, o con los estilos de artista apagados. En el menú usa los marcos azules. */
export const NSOUND = {
  id: 'nsound', name: 'Nsound', color: '#35c8ff', color2: '#c04bff', road: '#050817', page: '#08090e', extras: ['nota-azul', 'destello'], fuga: -0.02,
  menu: { ...ARTISTS[2].menu, logo: [126, 113], banner: [330, 308], sub: undefined, caption: 'Todas las canciones', art: 'blessd', lines: ['#1d63ff', '#ff4d62'], chips: ['#3d5a80'] },
};

/** Artistas de la lista que aparecen en el nombre o el título (colaboraciones incluidas), por orden de aparición. */
export const artistsIn = (text) => ARTISTS.filter((a) => a.match.test(text)).sort((a, b) => text.search(a.match) - text.search(b.match));
export const themeFor = (text, art = true) => (art && artistsIn(text)[0]) || NSOUND;

// Pestaña «Colombia»: sale del artista, así entran también las de las listas de YouTube Music
const COLOMBIA = /\b(j\.? ?balvin|feid|ferxxo|blessd|ryan castro|karol g|shakira|maluma|juanes|carlos vives|fonseca|manuel turizo|sebasti[aá]n yatra|camilo|morat|kapo|be[eé]le|choc ?quib ?town|piso 21|reykon|greeicy|mike bah[ií]a|andr[eé]s cepeda|aterciopelados|bomba est[eé]reo|monsieur perin[eé]|silvestre dangond|joe arroyo|grupo niche|diomedes d[ií]az|totó la momposina|llane|pipe bueno|jessi uribe|yeison jim[eé]nez|cali y el dandee|nath|alzate|luis alfonso)(?![\p{L}])/iu;
export const isColombian = (artist) => COLOMBIA.test(artist);
