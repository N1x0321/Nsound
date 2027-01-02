// Medidas de la ciudad en metros: x al este, z al sur.
// Ciudad de «El Golpe» en metros: x al este, z al sur. Solo datos y geometría (se prueba con node).
// Cada local se describe mirando a su fachada: lx a la derecha y d hacia dentro.
export const W = 200;
export const H = 150;
/** Límites del mundo que se puede pisar. El casco antiguo (W × H) queda en el centro. */
export const X0 = -400, Z0 = -300, X1 = 600, Z1 = 460;
/** Rejilla de caminos: casillas de medio metro. */
export const CELL = 0.5, GW = (X1 - X0) / CELL, GH = (Z1 - Z0) / CELL;
export const S = 1.25; // los fondos se construyen un 25 % más grandes para jugar con holgura
export const ROADS = { h: [40, 96], v: [56, 128] }; // casco antiguo: borde norte u oeste de cada calle, de 10 m de ancho
/** Todas las calles. Las verticales van del aeropuerto al malecón; las horizontales salen de la ciudad por los dos lados. */
export const STREETS = { v: [-390, -300, -206, -112, -18, 56, 128, 202, 296, 390, 484, 580], h: [-204, -110, -16, 40, 96, 154, 248, 342] };
export const NORTH = -204, SOUTH = 352, SEA = 408; // dónde empiezan y acaban las verticales, y la orilla
/** Barrio de cada manzana, de norte a sur y de oeste a este. El casco antiguo ya está construido. */
const PLAN = `comuna comuna feria estadio comercial parque barrio centro centro ricos ricos
comuna comuna barrio comercial barrio comercial barrio centro centro ricos ricos
comuna barrio barrio comercial casco casco casco centro centro ricos golf
industria barrio plaza barrio casco casco casco comercial centro ricos golf
industria industria barrio comercial casco casco casco comercial barrio ricos golf
industria industria barrio barrio parque lago campus barrio comercial ricos ricos
puerto puerto hoteles hoteles hoteles hoteles hoteles hoteles hoteles ricos ricos`.split('\n').map((l) => l.split(' '));
export const CELLS = PLAN.flatMap((row, r) => row.map((kind, c) => ({ kind, c, r, x0: STREETS.v[c] + 10, x1: STREETS.v[c + 1], z0: STREETS.h[r] + 10, z1: STREETS.h[r + 1] })));
export const cellAt = (x, z) => CELLS.find((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1);
/** ¿Cae dentro de la calzada? */
export const onRoad = (x, z, pad = 0) => STREETS.h.some((v) => z > v - pad && z < v + 10 + pad) || (z > NORTH - pad && z < SOUTH + pad && STREETS.v.some((v) => x > v - pad && x < v + 10 + pad));
export const TALL = 3.9; // altura de la planta baja
