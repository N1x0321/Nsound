// Medidas de la ciudad en metros: x al este, z al sur.
// Ciudad de «El Golpe» en metros: x al este, z al sur. Solo datos y geometría (se prueba con node).
// Cada local se describe mirando a su fachada: lx a la derecha y d hacia dentro.
export const W = 200;
export const H = 150;
export const S = 1.25; // los fondos se construyen un 25 % más grandes para jugar con holgura
export const ROADS = { h: [40, 96], v: [56, 128] }; // borde norte u oeste de cada calle, de 10 m de ancho
export const TALL = 3.9; // altura de la planta baja
