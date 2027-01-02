// Medidas de cada mueble: [ancho, fondo, alto]. Alto 0 = no estorba (cuelga de la pared o del techo, o es una alfombra).
export const SIZE = {
  // sala
  sofa: [2.6, 1.05, 0.9], esquinero: [3, 2.2, 0.85], sillon: [1, 1, 0.9], puf: [0.55, 0.55, 0.45], mesita: [1.2, 0.7, 0.45], alfombra: [4.4, 2.8, 0], planta: [0.7, 0.7, 1.5], cactus: [0.45, 0.45, 1.3], estanteria: [2, 0.45, 2.1], librero: [1.9, 0.4, 2.7], aparador: [1.9, 0.48, 0.85],
  tele: [2.2, 0.4, 1.6], chimenea: [2, 0.55, 2.7], acuario: [1.6, 0.5, 1.4], lampara: [0.4, 0.4, 1.7], estatua: [0.7, 0.7, 2], columna: [0.62, 0.62, 3.6], piano: [1.5, 0.7, 1], cola: [1.6, 2.1, 1.3], vitrina: [1.3, 0.45, 2.1], vinilos: [1.9, 0.48, 1.25], jarron: [0.45, 0.45, 1.1],
  // cocina y comedor
  cocina: [3.6, 0.8, 0.95], alacena: [1.9, 0.68, 2.35], nevera: [0.9, 0.8, 1.9], isla: [2.4, 1, 0.95], comedor: [3.2, 2.2, 0.95], mesabar: [1.5, 1.5, 1.05], mesarest: [1.7, 1.7, 0.95], barra: [4.6, 0.9, 1.15], botellero: [3.4, 0.42, 2.6], taburete: [0.4, 0.4, 0.75], cafetera: [1.9, 0.65, 1.5],
  // dormitorio y baño
  cama: [2, 2.3, 0.7], mesilla: [0.5, 0.45, 0.55], armario: [1.8, 0.65, 2.2], comoda: [1.5, 0.52, 0.95], tocador: [1.3, 0.5, 1.5], ropa: [1.7, 0.6, 1.75], zapatero: [1.5, 0.38, 2.2], lavabo: [1.5, 0.55, 0.9], vater: [0.55, 0.72, 0.85], ducha: [1.05, 1.05, 2.15], banera: [1.75, 0.82, 0.62], toallas: [0.7, 0.35, 1.7], jacuzzi: [2.4, 2.4, 0.7],
  // oficina
  escritorio: [1.9, 0.9, 0.8], silla: [0.6, 0.6, 0.9], cubiculo: [2.1, 2, 1.35], reunion: [4.4, 2.7, 0.95], impresora: [0.95, 0.68, 1.15], archivador: [1.45, 0.62, 1.4], mostrador: [3.2, 0.95, 1.15], espera: [2.1, 0.75, 0.85], agua: [0.4, 0.4, 1.2], rack: [0.8, 1, 2.1], monitores: [3.2, 1.1, 1.9], trofeos: [2.4, 0.5, 2],
  // ciudad nueva
  camilla: [1, 2.1, 1.1], quirofanomesa: [2.2, 2.2, 2.3], barbero: [0.9, 1.25, 1.3], barbera: [1.3, 0.5, 2.2], litera: [1, 2.05, 1.8], reja: [2.6, 1.9, 2.5], fruta: [2.2, 1.1, 1.2], congelador: [2.2, 0.95, 1], lineacaja: [1.3, 2.6, 1.3], carrito: [1, 1.5, 1.6], obra: [2.6, 0.5, 2.5], dinosaurio: [5.4, 1.9, 2.9], ring: [4.4, 4.4, 1.5], brasa: [2.4, 1.1, 2.3], banca: [1.8, 0.5, 0.5], tobogan: [1, 2, 1.5], cuna: [1, 1.9, 0.9], juguetes: [1.5, 0.45, 1.3], telescopio: [0.9, 0.9, 1.6], barril: [0.8, 0.8, 1.1], botelleropared: [1.9, 0.42, 2.3], butacas: [3, 1.05, 1.05], arpa: [0.9, 0.5, 1.7], mesabillar: [2.6, 1.5, 0.9], recepcion: [4.4, 1, 1.2],
  // taller
  elevador: [3, 5, 2.4], bancotaller: [2.5, 0.8, 0.95], herramientas: [1.4, 0.6, 1.1], llantas: [0.9, 0.9, 1.2], ruedas: [2.1, 0.62, 2.2], motor: [1.3, 0.9, 1.25], grua: [1.1, 1.7, 2], compresor: [1.2, 0.6, 1.05], bidones: [1.3, 0.75, 1], soldar: [0.6, 0.9, 1.35], pinturas: [1.7, 0.45, 2.1], prensa: [0.9, 0.6, 1.95], diagnosis: [0.75, 0.6, 1.6], lavadero: [1.1, 0.6, 1.1], mesatrabajo: [2.4, 0.9, 0.95], moto: [2, 0.8, 1.15], taquillas: [1.9, 0.5, 2],
  // almacén
  palet: [1.3, 1.3, 1.1], cajas: [1.3, 1, 1.5], estante: [3, 0.9, 2.4], carretilla: [1.3, 2.4, 2.2], cajon: [1.5, 1.2, 1.1], bascula: [0.9, 0.9, 1.2], montacargas: [0.7, 1.4, 1.2], maletas: [1.5, 0.55, 1.1],
  // tienda
  gondola: [2.5, 1, 1.65], murotenis: [2.5, 0.42, 2.6], mesaexpo: [1.9, 1, 1], probador: [1.3, 1.3, 2.3], espejo: [0.9, 0.35, 2.05], caja: [0.9, 0.8, 1.1], cajero: [1.7, 0.75, 1.25], refrescos: [1.5, 0.78, 2.15], joyero: [1.7, 0.7, 1.15], busto: [0.6, 0.6, 1.55], maniqui: [0.5, 0.5, 1.8], peana: [0.8, 0.8, 1.3],
  // ocio
  billar: [2.6, 1.5, 0.9], arcade: [0.8, 0.9, 1.8], vending: [1, 0.85, 2], gancho: [1, 1, 2], hockey: [1.3, 2.3, 0.9], baile: [1.7, 1.9, 2.3], futbolin: [1.5, 1.4, 1], diana: [0.9, 0.3, 0], simulador: [1.5, 2.2, 1.6], gamer: [2.1, 1.5, 1.5], proyector: [3.4, 0.3, 0], dj: [2.6, 0.9, 1.1], altavoz: [1, 0.7, 1.6], reservado: [3, 2.3, 1.15], gogo: [1.5, 1.5, 1],
  tragaperras: [0.8, 1.5, 1.95], poker: [2.4, 2.4, 0.85], ruleta: [3, 1.9, 0.98], blackjack: [2.5, 2, 1], cajafichas: [2.7, 1, 2.4], dinero: [2.4, 1, 0.9],
  // estudio
  consola: [3.4, 1.1, 1], bateria: [2, 1.6, 1.2], guitarras: [1.6, 0.5, 1.2], micro: [0.5, 0.5, 1.6], sintes: [1.7, 0.65, 1.55], vozcabina: [2.6, 2.3, 2.6],
  // gimnasio y seguridad
  cinta: [0.9, 1.95, 1.45], pesas: [1.6, 1.9, 1.3], mancuernas: [2.1, 0.62, 1.05], saco: [0.6, 0.6, 2.3], bicicleta: [0.65, 1.2, 1.25], armas: [2.3, 0.35, 2.3], mesaplanes: [3, 1.8, 1], municion: [1.4, 0.6, 1], cajones: [2.4, 0.5, 2.5], oropalet: [1.3, 1.1, 1],
  // colgados de la pared
  cuadro: [1.1, 0.06, 0], cuadros: [2, 0.06, 0], tvpared: [1.7, 0.12, 0], reloj: [0.6, 0.08, 0], aplique: [0.3, 0.2, 0], balda: [1.5, 0.28, 0], panelh: [2.2, 0.14, 0], pizarra: [1.9, 0.08, 0], acustico: [1.9, 0.1, 0], neon: [1.7, 0.08, 0], espejopared: [1, 0.05, 0], cortinas: [2.6, 0.2, 0], discos: [2, 0.08, 0], letrero: [1, 0.05, 0], clima: [1, 0.26, 0],
};
/** Lo que cuelga: alto al que se pone. */
export const HANG = { cuadro: 1.75, cuadros: 1.75, tvpared: 1.75, reloj: 2.35, aplique: 2, balda: 1.6, panelh: 1.55, pizarra: 1.6, acustico: 1.7, neon: 2.3, espejopared: 1.6, cortinas: 0, discos: 1.8, letrero: 2.3, clima: 2.95, diana: 1.6, proyector: 1.9 };
