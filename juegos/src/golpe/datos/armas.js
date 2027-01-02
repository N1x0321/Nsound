// Armas: daño, cadencia, cargador… sound: cómo suena; short: se empuña con una mano.
export const WEAPONS = {
  pistola: { name: 'Pistola con silenciador', dmg: 40, rate: 0.26, mag: 12, reserve: 96, spread: 0.012, noise: 4, price: 0, short: true, note: 'Silenciosa y fiable. La única que se puede usar cargando el bolso grande.' },
  revolver: { name: 'Revólver «Trueno»', dmg: 82, rate: 0.52, mag: 6, reserve: 42, spread: 0.01, noise: 30, price: 30000, short: true, sound: 'rifle', note: 'Seis balas, un tiro por problema. Se oye en todo el barrio.' },
  smg: { name: 'Subfusil', dmg: 22, rate: 0.085, mag: 32, reserve: 192, spread: 0.06, noise: 26, auto: true, price: 40000, note: 'Ráfagas rápidas para pasillos y salas pequeñas.' },
  escopeta: { name: 'Escopeta', dmg: 19, pellets: 8, rate: 0.8, mag: 6, reserve: 42, spread: 0.17, noise: 30, price: 70000, note: 'De cerca no perdona. De lejos, mejor otra cosa.' },
  fantasma: { name: 'Carabina «Fantasma»', dmg: 36, rate: 0.17, mag: 20, reserve: 100, spread: 0.02, noise: 5, auto: true, price: 95000, sound: 'pistola', note: 'Automática y con silenciador integrado. Casi nadie la oye.' },
  rifle: { name: 'Fusil', dmg: 40, rate: 0.14, mag: 30, reserve: 150, spread: 0.022, noise: 34, auto: true, price: 120000, note: 'Para cuando la cosa ya se ha torcido.' },
};
export const UPGRADES = {
  chaleco: { name: 'Chaleco reforzado', desc: '+60 de armadura', price: 60000, note: 'Placas delante y detrás. Empiezas cada golpe con 160 de armadura.' },
  taladro: { name: 'Taladro rápido', desc: 'Abre la cámara en 35 s', price: 45000, note: 'Broca de diamante: la cámara del banco cae casi en la mitad de tiempo.' },
  mochila: { name: 'Correas tácticas', desc: 'Mochila de 5 y bolso más ligero', price: 35000, note: 'Caben cinco botines pequeños y el bolso grande te frena menos.' },
  ganzuas: { name: 'Juego de ganzúas', desc: 'Fuerzas un 40 % más rápido', price: 28000, note: 'Cerraduras y vitrinas se abren bastante antes.' },
  botiquin: { name: 'Segundo aliento', desc: 'Te levantas una vez por golpe', price: 40000, note: 'Si caes, te pones en pie con 45 de vida. Solo una vez por golpe.' },
  zapatillas: { name: 'Suelas silenciosas', desc: 'Te oyen y te ven más tarde', price: 32000, note: 'Correr dentro hace la mitad de ruido y tardan más en reconocerte.' },
};
