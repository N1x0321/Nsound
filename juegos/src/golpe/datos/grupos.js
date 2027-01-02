// Muebles que van juntos. Cada pieza: [qué, a lo ancho, hacia dentro, giro respecto al conjunto, si es prescindible].
// «pared»: el origen está en el zócalo y se mide hacia dentro. «isla»: el origen es el centro. «frente»: lo que se pone en la pared de enfrente, mirando al conjunto.
const YES = 1;
export const GRUPOS = {
  cama: { pared: [['cama', 0, 1.18, 0], ['mesilla', -1.3, 0.25, 0], ['mesilla', 1.3, 0.25, 0], ['alfombra', 0, 2.1, 0, YES], ['puf', 0, 2.72, 0, YES]], frente: ['tele', 'comoda', 'tocador'] },
  camaestrecha: { pared: [['cama', 0, 1.18, 0], ['mesilla', 1.3, 0.25, 0], ['mesilla', -1.3, 0.25, 0, YES], ['alfombra', 0, 2.1, 0, YES]], frente: ['comoda', 'escritorio'] },
  literas: { pared: [['litera', -0.75, 1.05, 0], ['mesilla', 0.05, 0.25, 0], ['litera', 0.85, 1.05, 0, YES], ['alfombra', 0, 2.6, 0, YES]], frente: ['juguetes', 'comoda'] },
  estar: { pared: [['sofa', 0, 0.55, 0], ['alfombra', 0, 1.95, 0, YES], ['mesita', 0, 1.75, 0], ['sillon', -2.05, 1.8, 1], ['sillon', 2.05, 1.8, 3, YES], ['lampara', -1.62, 0.28, 0, YES], ['planta', 1.78, 0.38, 0, YES]], frente: ['tele', 'chimenea', 'acuario', 'aparador'] },
  estarchico: { pared: [['sofa', 0, 0.55, 0], ['alfombra', 0, 1.9, 0, YES], ['mesita', 0, 1.7, 0], ['lampara', -1.62, 0.28, 0, YES]], frente: ['tele', 'aparador', 'acuario'] },
  tertulia: { isla: [['alfombra', 0, 0, 0, YES], ['mesita', 0, 0, 0], ['sillon', -1.5, 0, 1], ['sillon', 1.5, 0, 3], ['sillon', 0, -1.35, 0, YES], ['sillon', 0, 1.35, 2, YES]] },
  rincon: { pared: [['sillon', -0.85, 0.55, 0], ['lampara', 0, 0.3, 0, YES], ['sillon', 0.85, 0.55, 0]] },
  escritorio: { pared: [['escritorio', 0, 0.47, 0], ['silla', -0.15, 1.24, 2]] },
  mando: { pared: [['librero', -0.98, 0.22, 0, YES], ['librero', 0.98, 0.22, 0, YES], ['silla', 0.1, 1.02, 0], ['escritorio', 0, 1.82, 2], ['alfombra', 0, 2.2, 0, YES], ['sillon', -0.8, 3.15, 2, YES], ['sillon', 0.8, 3.15, 2, YES]], frente: ['chimenea', 'acuario', 'aparador', 'vitrina'] },
  cocina: { pared: [['cocina', 0, 0.42, 0], ['nevera', 2.3, 0.42, 0, YES], ['alacena', -2.8, 0.36, 0, YES], ['isla', 0, 2.4, 0, YES]] },
  mesa: { isla: [['comedor', 0, 0, 0], ['alfombra', 0, 0, 0, YES]] },
  mesagrande: { isla: [['reunion', 0, 0, 0]] },
  lectura: { pared: [['chimenea', 0, 0.3, 0], ['librero', -2.05, 0.22, 0, YES], ['librero', 2.05, 0.22, 0, YES], ['alfombra', 0, 2, 0, YES], ['sillon', -1.05, 2.1, 1], ['mesita', 0, 2.75, 0, YES], ['sillon', 1.05, 2.1, 3]] },
  vanidad: { pared: [['tocador', 0, 0.27, 0], ['puf', 0, 0.9, 2]] },
  banoprincipal: { pared: [['lavabo', -0.8, 0.3, 0], ['lavabo', 0.8, 0.3, 0], ['toallas', -1.95, 0.2, 0, YES], ['planta', 1.95, 0.38, 0, YES]] },
  puesto: { pared: [['barbera', 0, 0.28, 0], ['barbero', 0, 1.45, 2]] },
  medico: { pared: [['silla', 0.1, 0.5, 0], ['escritorio', 0, 1.35, 2], ['silla', -0.5, 2.25, 2], ['silla', 0.5, 2.25, 2, YES], ['archivador', -1.9, 0.33, 0, YES]] },
  exploracion: { pared: [['camilla', 0, 1.08, 0], ['bascula', 1.15, 0.5, 0, YES], ['vitrina', -1.3, 0.25, 0, YES]] },
  celda: { repite: true, pared: [['litera', -0.72, 1.05, 0], ['vater', 0.55, 0.4, 0], ['reja', 0, 3.2, 0, YES]] },
  sala: { pared: [['butacas', -1.6, 1.2, 0], ['butacas', 1.6, 1.2, 0, YES], ['butacas', -1.6, 2.9, 0, YES], ['butacas', 1.6, 2.9, 0, YES]] },
};
/** Piezas que pueden repetirse lo que haga falta: almacenes, tiendas, salas de máquinas… Las demás, solo las que pida la habitación. */
export const MUCHOS = new Set(['gondola', 'arcade', 'taquillas', 'rack', 'estante', 'cajas', 'cajones', 'archivador', 'murotenis', 'tragaperras', 'barbera', 'armas', 'municion', 'palet', 'bidones', 'cajon', 'ruedas', 'llantas', 'refrescos', 'congelador', 'botelleropared', 'barril', 'ropa', 'zapatero', 'vinilos', 'guitarras', 'dinero', 'joyero', 'obra', 'espera', 'altavoz', 'reservado', 'sintes', 'herramientas', 'pinturas', 'simulador', 'mancuernas', 'vitrina', 'estanteria', 'librero', 'mesatrabajo', 'bancotaller', 'maletas', 'monitores', 'litera', 'fruta', 'caja', 'trofeos', 'compresor', 'vending']);
/** De lo que va en medio, lo que se puede repetir en filas mientras quepa. */
export const FILAS = new Set(['mesarest', 'mesabar', 'cubiculo', 'gondola', 'rack', 'estante', 'palet', 'cajas', 'cajon', 'espera', 'peana', 'banca', 'simulador', 'motor', 'mesatrabajo', 'mesaexpo', 'busto', 'joyero', 'maniqui', 'dinero', 'oropalet', 'cinta', 'bicicleta', 'pesas', 'blackjack', 'poker', 'ruleta', 'gogo', 'archivador', 'butacas', 'hockey', 'futbolin', 'llantas', 'ropa']);
