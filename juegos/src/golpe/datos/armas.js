// Armas y mejoras de la tienda.
export const WEAPONS = {
  pistola: { name: 'Pistola con silenciador', dmg: 40, rate: 0.26, mag: 12, reserve: 96, spread: 0.012, noise: 4, price: 0 },
  smg: { name: 'Subfusil', dmg: 22, rate: 0.085, mag: 32, reserve: 192, spread: 0.06, noise: 26, auto: true, price: 40000 },
  escopeta: { name: 'Escopeta', dmg: 19, pellets: 8, rate: 0.8, mag: 6, reserve: 42, spread: 0.17, noise: 30, price: 70000 },
  rifle: { name: 'Fusil', dmg: 40, rate: 0.14, mag: 30, reserve: 150, spread: 0.022, noise: 34, auto: true, price: 120000 },
};
export const UPGRADES = {
  chaleco: { name: 'Chaleco reforzado', desc: '+60 de armadura', price: 60000 },
  taladro: { name: 'Taladro rápido', desc: 'Abre la cámara en 20 s', price: 45000 },
  mochila: { name: 'Correas tácticas', desc: 'Mochila de 5 y bolso más ligero', price: 35000 },
};
