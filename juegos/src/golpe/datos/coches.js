// Qué coche hace cada papel. Para estrenar modelo: prepararlo en arte/coches, añadirlo a mundo/coches/modelos.js y cambiar aquí el nombre.
export const PATROL = 'patrulla';
export const ESCAPE = 'huida';
/** El blindado: aparcado en la comisaría, de ronda por las zonas peligrosas y en los asaltos. Nunca en el tráfico normal. */
export const ARMOR = 'swat';
/** Lo que circula por la calle: [modelo, color opcional]. */
export const TRAFFIC = [['taxi'], ['sedan-plata'], ['compacto-azul'], ['autobus'], ['furgoneta-blanca'], ['scooter'], ['suv-azul'], ['compacto-rojo'], ['familiar-gris'], ['taxi'], ['pickup-verde'], ['moto-reparto'], ['sedan-plata', 0x7a1c24], ['sedan-negro'], ['urbano-naranja'], ['compacto-azul', 0xd8dade]];
/** Aparcados por los barrios. */
export const PARKED_MIX = [['sedan-plata'], ['compacto-rojo'], ['suv-azul'], ['furgoneta-blanca'], ['urbano-naranja'], ['familiar-gris'], ['compacto-azul'], ['taxi'], ['pickup-verde'], ['sedan-negro'], ['scooter', 0x9a2430], ['compacto-rojo', 0x1f5a4a], ['urbano-naranja', 0xe0e2e6], ['moto-reparto'], ['sedan-plata', 0x24406a], ['pickup-verde', 0x8a6a3a]];
/** Ancho y largo de cada uno, en metros. */
export const CAR_SIZE = { autobus: [2.62, 10.9], m2: [2.1, 4.62], puro: [2.18, 4.97], patrulla: [1.96, 4.79], huida: [2.18, 5], ferrari: [2.26, 4.53], rolls: [2.07, 5.76], 'compacto-azul': [1.99, 3.95], 'compacto-rojo': [2.1, 4.25], 'familiar-gris': [2.13, 4.75], 'furgoneta-blanca': [2.41, 5.7], 'moto-reparto': [0.99, 2], 'pickup-verde': [1.97, 4.85], scooter: [0.86, 1.85], 'sedan-negro': [2.07, 4.85], 'sedan-plata': [2.03, 4.65], 'suv-azul': [2.08, 4.4], swat: [3.1, 5.3], taxi: [1.97, 4.5], 'urbano-naranja': [1.78, 2.75] };
