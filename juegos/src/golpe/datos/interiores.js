// Qué hay en cada habitación. Cada tipo dice qué va contra la pared, qué va en medio y qué cuelga;
// el decorador lo reparte sin dejar paredes vacías y comprueba que se puede andar hasta todo.
import { at, rectOf, CLASSIC } from './edificios.js';
import { FILAS, GRUPOS, MUCHOS } from './grupos.js';
import { CELL, X0, Z0 } from './ciudad.js';
import { cellX, cellZ, hits } from '../motor/reglas.js';
import { DEVICES } from './seguridad.js';
import { OBJECTIVES } from './botin.js';
import { PROPS } from './muebles.js';
import { CIVILIANS, GUARDS, UPSTAIRS_CIVS } from './gente.js';
import { PETS, SPAWN } from './refugio.js';
import { buildWalls } from './muros.js';
import { ENTRANCES, PLANS } from './planos.js';
import { SERVICES } from './servicios.js';
import { HANG, SIZE } from './medidas.js';

// pared: muebles altos o bajos contra el muro · bajo: los que caben bajo una ventana · centro: islas · cuelga: cuadros, baldas… · fijo: piezas protagonistas
// suelo, muro, techo y luz los usa mundo/ambiente.js
const T = (suelo, muro, techo, luz, pared, centro, cuelga, o = {}) => ({ suelo, muro, techo, luz, pared, centro, cuelga, bajo: ['planta', 'puf', 'jarron', 'cactus'], ...o });
export const ROOMS = {
  // ---- ciudad nueva
  lobby: T('mosaico', 'marmol', 'artesonado', 'arana', ['acuario', 'estatua', 'librero', 'cola', 'cajero', 'planta', 'aparador', 'espera', 'planta', 'columna'], [], ['cuadro', 'aplique', 'cuadros', 'reloj'], { fijo: (x0, x1, a, z) => [['recepcion', x0 + 7.4, z - 1.2, 0], ['carrito', x1 - 1, a + 2.4, 3], ['carrito', x1 - 1, a + 4.4, 3]], bajo: ['planta', 'sillon', 'jarron'], grupos: ['estar', 'tertulia', 'estarchico'] }),
  rellano: T('moqueta', 'noble', 'liso', 'arana', ['aparador', 'estatua', 'vending', 'planta', 'acuario', 'planta', 'librero', 'carrito'], [], ['cuadro', 'aplique', 'cuadros', 'reloj'], { bajo: ['sofa', 'planta', 'sillon'], grupos: ['estar', 'tertulia', 'estarchico'] }),
  habitacion: T('moqueta', 'papel', 'liso', 'plafon', ['armario', 'sillon', 'planta'], [], ['cuadro', 'aplique', 'espejopared'], { bajo: ['comoda', 'sillon', 'planta'], grupos: ['cama', 'escritorio'] }),
  recibidor: T('tarima', 'noble', 'liso', 'plafon', [], [], ['cuadro', 'aplique'], { bajo: [] }),
  banohotel: T('mosaico', 'azulejo', 'placas', 'plafon', ['lavabo', 'vater', 'ducha', 'toallas'], [], ['espejopared'], { grupos: [] }),
  maletas: T('epoxi', 'panel', 'placas', 'tubo', ['maletas', 'estante', 'taquillas', 'cajas', 'escritorio', 'archivador'], ['carrito', 'maletas'], ['reloj', 'pizarra', 'clima']),
  comedor: T('tarima', 'papel', 'artesonado', 'colgante', ['aparador', 'botellero', 'vitrina', 'acuario', 'chimenea', 'planta', 'planta'], ['mesarest', 'mesarest', 'mesarest', 'mesarest'], ['cuadro', 'aplique', 'cuadros'], { bajo: ['aparador', 'planta', 'jarron'], grupos: [] }),
  comedorgrande: T('tarima', 'ladrillo', 'vigas', 'colgante', ['brasa', 'botellero', 'aparador', 'vitrina', 'acuario', 'espera', 'barril'], ['mesarest', 'mesarest', 'mesarest', 'mesarest', 'mesabar', 'columna'], ['cuadro', 'neon', 'aplique', 'balda', 'cuadros'], { fijo: (x0, x1, a, z) => [['barra', x0 + 6.4, z - 2, 0]], bajo: ['planta', 'barril', 'jarron'] }),
  cocinagrande: T('damero', 'azulejo', 'placas', 'tubo', ['cocina', 'nevera', 'alacena', 'cocina', 'brasa', 'nevera', 'lavadero', 'estante'], ['isla', 'isla', 'mesatrabajo'], ['balda', 'reloj', 'clima'], { bajo: ['lavadero', 'planta'] }),
  super: T('damero', 'panel', 'placas', 'tubo', ['refrescos', 'refrescos', 'congelador', 'estanteria', 'fruta', 'cajero', 'vending', 'nevera'], ['gondola', 'gondola', 'fruta', 'gondola', 'congelador', 'gondola'], ['letrero', 'pizarra', 'reloj', 'clima', 'balda'], { fijo: (x0, x1, a) => [['lineacaja', x0 + 2, a + 2.4, 0], ['lineacaja', x0 + 4.8, a + 2.4, 0], ['lineacaja', x1 - 2, a + 2.4, 0]], bajo: ['fruta', 'planta', 'carrito'] }),
  urgencias: T('mosaico', 'panel', 'placas', 'tubo', ['espera', 'vending', 'agua', 'archivador', 'espera', 'lavadero', 'planta'], ['espera', 'camilla', 'espera', 'columna'], ['reloj', 'letrero', 'tvpared', 'clima', 'cuadro'], { fijo: (x0, x1, a, z) => [['mostrador', x1 - 5.4, a + 3.6, 0]], bajo: ['espera', 'planta'] }),
  esperaclinica: T('mosaico', 'panel', 'placas', 'tubo', ['agua', 'vending', 'librero', 'espera', 'espera', 'planta', 'mostrador', 'planta'], ['mesita'], ['cuadro', 'reloj', 'tvpared', 'clima'], { bajo: ['espera', 'planta'], grupos: ['estarchico'] }),
  consulta: T('mosaico', 'azulejo', 'placas', 'tubo', ['lavadero', 'vitrina', 'estanteria', 'archivador', 'agua', 'planta'], [], ['reloj', 'cuadro', 'pizarra', 'clima'], { grupos: ['medico', 'exploracion'] }),
  quirofano: T('mosaico', 'azulejo', 'placas', 'tubo', ['monitores', 'lavadero', 'vitrina', 'rack', 'estanteria', 'camilla', 'archivador', 'vitrina'], ['quirofanomesa'], ['reloj', 'clima', 'tvpared'], { grupos: [] }),
  barberia: T('damero', 'liston', 'vigas', 'colgante', ['espera', 'refrescos', 'vinilos', 'arcade', 'espera', 'zapatero', 'planta', 'planta'], ['billar'], ['espejopared', 'neon', 'discos', 'cuadros', 'reloj'], { fijo: (x0) => [['caja', x0 + 1.4, 2.6, 1]], bajo: ['espera', 'planta'], grupos: ['puesto', 'puesto', 'puesto', 'puesto', 'puesto', 'puesto', 'puesto'] }),
  gimnasiogrande: T('epoxi', 'ladrillo', 'vigas', 'tubo', ['mancuernas', 'espejo', 'pesas', 'agua', 'mancuernas', 'taquillas', 'refrescos', 'espejo'], ['ring', 'cinta', 'cinta', 'pesas', 'bicicleta', 'saco', 'cinta', 'bicicleta', 'pesas', 'saco'], ['tvpared', 'espejopared', 'neon', 'reloj', 'letrero'], { fijo: (x0, x1, a) => [['mostrador', x1 - 2.6, a + 2, 0]], bajo: ['bicicleta', 'agua', 'planta'] }),
  recreativos: T('moqueta', 'negro', 'negro', 'riel', ['arcade', 'arcade', 'gancho', 'arcade', 'vending', 'baile', 'arcade', 'refrescos', 'arcade'], ['hockey', 'simulador', 'futbolin', 'billar', 'simulador', 'hockey', 'mesabar', 'futbolin'], ['neon', 'tvpared', 'letrero', 'neon'], { fijo: (x0, x1, a) => [['caja', x0 + 1.4, a + 1.8, 1]], bajo: ['gancho', 'puf', 'arcade'] }),
  atencion: T('mosaico', 'panel', 'placas', 'tubo', ['espera', 'archivador', 'vending', 'agua', 'taquillas', 'impresora', 'planta'], ['espera', 'cubiculo', 'escritorio', 'columna'], ['reloj', 'pizarra', 'letrero', 'tvpared', 'cuadros'], { fijo: (x0, x1, a, z) => [['mostrador', x1 - 5.4, a + 3.8, 0]], bajo: ['espera', 'planta'] }),
  celdas: T('epoxi', 'hormigon', 'vigas', 'tubo', ['lavadero', 'archivador', 'taquillas', 'escritorio', 'taquillas'], [], ['reloj', 'letrero', 'clima'], { grupos: ['celda', 'celda', 'celda'] }),
  boutique: T('tarima', 'marmol', 'liso', 'riel', ['ropa', 'murotenis', 'espejo', 'ropa', 'zapatero', 'maniqui', 'ropa', 'probador', 'vitrina'], ['mesaexpo', 'maniqui', 'ropa', 'mesaexpo', 'joyero', 'maniqui', 'puf'], ['espejopared', 'neon', 'cuadro', 'aplique'], { fijo: (x0, x1, a) => [['caja', x1 - 1.6, a + 2, 3]], bajo: ['maniqui', 'maniqui', 'planta', 'jarron'] }),
  museo: T('mosaico', 'marmol', 'artesonado', 'riel', ['obra', 'vitrina', 'estatua', 'obra', 'joyero', 'obra', 'vitrina'], ['dinosaurio', 'peana', 'estatua', 'columna', 'banca', 'peana', 'busto', 'banca'], ['cuadro', 'cuadros', 'aplique'], { fijo: (x0, x1, a) => [['mostrador', x0 + 3, a + 1.8, 2]], bajo: ['estatua', 'jarron', 'busto'] }),
  galeria: T('tarima', 'yeso', 'liso', 'riel', ['obra', 'estatua', 'obra', 'vitrina', 'obra', 'busto'], ['peana', 'banca', 'estatua', 'busto'], ['cuadro', 'cuadros', 'cuadro'], { bajo: ['estatua', 'jarron', 'planta'] }),
  tallergrande: T('epoxi', 'ladrillo', 'vigas', 'tubo', ['bancotaller', 'ruedas', 'herramientas', 'pinturas', 'compresor', 'bidones', 'prensa', 'taquillas', 'soldar', 'refrescos'], ['motor', 'llantas', 'grua', 'diagnosis', 'cajas', 'moto', 'motor'], ['panelh', 'neon', 'reloj', 'letrero'], { fijo: (x0, x1, a) => [['elevador', x0 + 3, a + 5.6, 0], ['elevador', x1 - 3, a + 5.6, 0]], bajo: ['llantas', 'bidones', 'moto'] }),
  // ---- mansiones
  musica: T('tarima', 'noble', 'artesonado', 'arana', ['guitarras', 'vinilos', 'sintes', 'librero', 'arpa', 'aparador', 'botelleropared', 'planta'], ['cola', 'bateria'], ['discos', 'cuadro', 'aplique', 'cuadros'], { bajo: ['sofa', 'planta', 'jarron'], grupos: ['estar'] }),
  fiesta: T('tarima', 'liston', 'negro', 'riel', ['sofa', 'altavoz', 'botellero', 'sofa', 'acuario', 'altavoz', 'refrescos', 'vitrina'], ['dj', 'mesabar', 'billar', 'mesabar', 'gogo', 'puf', 'futbolin'], ['neon', 'tvpared', 'discos', 'neon'], { bajo: ['sofa', 'planta', 'puf'] }),
  cine: T('moqueta', 'acolchado', 'negro', 'riel', ['altavoz', 'refrescos', 'aparador', 'altavoz', 'vinilos', 'planta'], [], ['proyector', 'neon', 'cuadros'], { bajo: ['puf', 'altavoz', 'planta'], grupos: ['sala'] }),
  spa: T('mosaico', 'azulejo', 'liso', 'plafon', ['ducha', 'toallas', 'lavabo', 'sofa', 'planta', 'espejo', 'vitrina', 'planta', 'planta'], ['jacuzzi', 'camilla', 'camilla'], ['espejopared', 'aplique', 'cuadro'], { bajo: ['planta', 'toallas', 'jarron'], grupos: [] }),
  vinos: T('tarima', 'ladrillo', 'vigas', 'colgante', ['botelleropared', 'barril', 'botelleropared', 'barril', 'botellero', 'aparador'], ['mesabar', 'barril', 'barril'], ['cuadro', 'aplique', 'balda'], { bajo: ['barril', 'planta'] }),
  infantil: T('moqueta', 'papel', 'liso', 'plafon', ['armario', 'juguetes', 'estanteria', 'tobogan', 'planta'], ['puf', 'puf'], ['cuadros', 'balda', 'cuadro'], { bajo: ['juguetes', 'puf', 'planta'], grupos: ['literas', 'escritorio'] }),
  estudiocasa: T('moqueta', 'liston', 'liso', 'riel', ['librero', 'trofeos', 'sintes', 'telescopio', 'planta'], ['telescopio'], ['discos', 'pizarra', 'neon', 'cuadros'], { bajo: ['telescopio', 'planta', 'puf'], grupos: ['escritorio', 'rincon'] }),
  // ---- HQ
  garaje: T('epoxi', 'hormigon', 'vigas', 'tubo', ['bancotaller', 'ruedas', 'herramientas', 'compresor', 'taquillas', 'pinturas', 'bidones', 'zapatero', 'arcade', 'refrescos', 'vending', 'estanteria'], [], ['neon', 'panelh', 'tvpared', 'discos'], { fijo: (x0, x1, a, z) => [['alfombra', x0 + 3.1, a + 3, 0], ['esquinero', x0 + 2.4, a + 3.1, 2], ['tele', x0 + 2.4, a + 0.9, 2], ['mesita', x0 + 3.1, a + 4.3, 0], ['billar', x1 - 3.3, a + 3.2, 1], ['mesabar', x1 - 5.6, a + 1.3, 0], ['dj', 0, z - 0.7, 0], ['altavoz', -2.1, z - 0.5, 0], ['altavoz', 2.1, z - 0.5, 0], ['moto', x1 - 1.6, z - 2.6, 0], ['motor', x0 + 3.4, z - 2, 1], ['grua', x0 + 1.9, z - 4, 0]] }),
  gaming: T('moqueta', 'liston', 'negro', 'riel', ['arcade', 'gancho', 'vinilos', 'vitrina', 'vending', 'estanteria', 'baile'], ['futbolin', 'puf', 'hockey', 'puf'], ['neon', 'discos', 'tvpared', 'balda', 'acustico'], { fijo: (x0, x1, a) => [['gamer', x0 + 2.6, a + 1, 2], ['gamer', x0 + 4.9, a + 1, 2], ['simulador', x0 + 7.4, a + 1.4, 2], ['proyector', x1, a + 3.4, 3], ['esquinero', x1 - 3.4, a + 3.8, 1], ['alfombra', x1 - 2.4, a + 3.9, 1]], bajo: ['gamer', 'puf', 'planta'] }),
  refugio: T('epoxi', 'hormigon', '', '', ['ruedas', 'herramientas', 'bidones', 'taquillas', 'zapatero', 'compresor', 'estanteria', 'refrescos', 'cajas', 'vending', 'arcade', 'pinturas'], [], ['panelh', 'discos', 'neon', 'letrero'], { fijo: (x0, x1, a, z) => [['dj', 0, z - 0.7, 0], ['altavoz', -2.1, z - 0.55, 0], ['altavoz', 2.1, z - 0.55, 0]] }),
  arsenal: T('epoxi', 'chapa', 'vigas', 'riel', ['armas', 'municion', 'armas', 'taquillas', 'armas', 'cajas', 'cajones', 'municion'], [], ['panelh', 'letrero', 'neon'], { fijo: (x0, x1, a, z) => [['expositor', (x0 + x1) / 2, (a + z) / 2, 0]], bajo: ['municion', 'cajas', 'cajones'] }),
  montacoches: T('', '', '', '', [], [], []),
  planes: T('tarima', 'hormigon', 'vigas', 'colgante', ['archivador', 'monitores', 'rack', 'estanteria', 'municion', 'escritorio', 'cajas'], ['puf', 'sillon'], ['pizarra', 'tvpared', 'balda', 'cuadros', 'panelh'], { fijo: (x0, x1, a) => [['mesaplanes', (x0 + x1) / 2, a + 3.4, 0], ['silla', (x0 + x1) / 2 - 2, a + 3.4, 1], ['silla', (x0 + x1) / 2 + 2, a + 3.4, 3]], bajo: ['escritorio', 'archivador', 'aparador', 'planta'] }),
  armeria: T('epoxi', 'hormigon', 'negro', 'riel', ['armas', 'municion', 'taquillas', 'armas', 'cajas', 'cajones'], ['mesatrabajo'], ['panelh', 'letrero'], { bajo: ['municion', 'cajas'] }),
  servidores: T('epoxi', 'panel', 'negro', 'tubo', ['rack', 'rack', 'rack', 'rack', 'monitores', 'archivador'], ['rack', 'rack'], ['clima', 'pizarra', 'letrero']),
  // ---- trabajo
  oficina: T('moqueta', 'panel', 'placas', 'tubo', ['archivador', 'impresora', 'librero', 'agua', 'planta', 'aparador', 'espera'], ['cubiculo', 'cubiculo', 'cubiculo', 'cubiculo', 'cubiculo', 'reunion'], ['pizarra', 'reloj', 'cuadro', 'clima', 'balda'], { bajo: ['escritorio', 'archivador', 'planta', 'aparador', 'espera'] }),
  reuniones: T('moqueta', 'panel', 'placas', 'riel', ['aparador', 'agua', 'planta', 'librero', 'estatua', 'planta'], [], ['pizarra', 'tvpared', 'cuadros', 'reloj'], { bajo: ['aparador', 'planta', 'espera'], grupos: ['mesagrande'] }),
  direccion: T('tarima', 'noble', 'artesonado', 'arana', ['trofeos', 'vitrina', 'estatua', 'acuario', 'aparador', 'planta'], [], ['cuadro', 'cuadros', 'aplique', 'reloj'], { grupos: ['mando', 'estarchico'] }),
  despacho: T('tarima', 'noble', 'artesonado', 'arana', ['vitrina', 'estatua', 'aparador', 'planta', 'chimenea'], [], ['cuadro', 'aplique', 'cuadros', 'reloj'], { bajo: ['aparador', 'planta', 'comoda'], grupos: ['mando', 'rincon'] }),
  archivo: T('epoxi', 'yeso', 'placas', 'tubo', ['archivador', 'librero', 'archivador', 'estante', 'rack', 'impresora', 'cajas', 'escritorio'], ['mesatrabajo', 'cajas', 'archivador'], ['reloj', 'pizarra', 'letrero', 'clima']),
  seguridad: T('epoxi', 'panel', 'placas', 'tubo', ['monitores', 'taquillas', 'rack', 'archivador', 'armas', 'agua', 'espera'], ['mesatrabajo', 'silla'], ['pizarra', 'reloj', 'letrero', 'clima']),
  contaduria: T('moqueta', 'panel', 'placas', 'tubo', ['cajones', 'archivador', 'dinero', 'rack', 'impresora', 'librero', 'dinero'], ['dinero', 'dinero', 'silla'], ['pizarra', 'reloj', 'clima']),
  cafeteria: T('damero', 'azulejo', 'placas', 'colgante', ['cafetera', 'nevera', 'vending', 'alacena', 'agua', 'refrescos', 'aparador'], ['mesarest', 'mesarest', 'mesarest'], ['reloj', 'cuadro', 'pizarra', 'balda']),
  // ---- taller
  taller: T('epoxi', 'ladrillo', 'vigas', 'tubo', ['bancotaller', 'herramientas', 'ruedas', 'compresor', 'prensa', 'pinturas', 'bidones', 'lavadero', 'soldar', 'llantas', 'taquillas', 'estante'], ['motor', 'grua', 'diagnosis', 'llantas', 'cajas', 'palet'], ['panelh', 'letrero', 'neon', 'reloj'], { fijo: (x0, x1, a, z) => (x1 - x0 > 7.5 && z - a > 7 ? [['elevador', (x0 + x1) / 2 + 0.6, (a + z) / 2 + 0.4, 0]] : []) }),
  motores: T('epoxi', 'ladrillo', 'vigas', 'tubo', ['bancotaller', 'ruedas', 'herramientas', 'pinturas', 'vitrina', 'compresor', 'prensa', 'trofeos'], ['motor', 'motor', 'grua', 'motor', 'motor', 'mesatrabajo', 'motor'], ['panelh', 'neon', 'tvpared', 'cuadros'], { bajo: ['mesatrabajo', 'motor', 'llantas', 'herramientas'] }),
  diagnosis: T('epoxi', 'panel', 'placas', 'tubo', ['diagnosis', 'rack', 'bancotaller', 'taquillas', 'monitores', 'herramientas'], ['mesatrabajo', 'motor'], ['tvpared', 'pizarra', 'panelh'], { bajo: ['escritorio', 'diagnosis', 'mesatrabajo'] }),
  recepcion: T('', 'ladrillo', 'vigas', 'colgante', ['mostrador', 'espera', 'vending', 'ruedas', 'vitrina', 'espera', 'planta', 'trofeos', 'moto', 'agua'], ['mesita', 'puf', 'peana'], ['neon', 'tvpared', 'cuadros', 'panelh'], { bajo: ['espera', 'planta', 'llantas'] }),
  vestuario: T('mosaico', 'azulejo', 'placas', 'plafon', ['taquillas', 'lavabo', 'ducha', 'taquillas', 'ducha', 'toallas', 'vater', 'espejo'], ['espera'], ['espejopared', 'letrero', 'reloj']),
  // ---- almacén
  deposito: T('epoxi', 'chapa', 'vigas', 'tubo', ['estante', 'estante', 'cajas', 'palet', 'estante', 'cajon', 'bascula'], ['palet', 'montacargas', 'cajon', 'palet', 'cajas'], ['letrero', 'pizarra', 'reloj', 'clima']),
  almacen: T('epoxi', 'chapa', 'vigas', 'tubo', ['estante', 'estante', 'estante', 'cajas', 'palet'], ['estante', 'estante', 'palet', 'montacargas', 'cajon', 'palet'], ['letrero', 'reloj', 'pizarra'], { bajo: ['cajas', 'mesatrabajo', 'cajon'] }),
  empaque: T('epoxi', 'chapa', 'vigas', 'tubo', ['mesatrabajo', 'bascula', 'cajas', 'estante', 'impresora', 'palet'], ['mesatrabajo', 'montacargas'], ['pizarra', 'reloj', 'letrero'], { bajo: ['mesatrabajo', 'cajas', 'palet'] }),
  nave: T('', '', '', '', ['estante', 'palet', 'cajas', 'cajon', 'estante', 'taquillas', 'bidones', 'ruedas', 'bancotaller', 'palet'], ['palet', 'cajon', 'palet', 'cajas', 'montacargas', 'cajon', 'palet', 'bascula', 'cajas', 'palet', 'cajon', 'estante', 'estante'], ['letrero', 'reloj', 'pizarra'], { fijo: (x0, x1, a, z) => [['carretilla', 6, 17, 1], ['carretilla', -6.4, 5.4, 2], ['mostrador', x1 - 2.2, a + 4.4, 3], ['escritorio', x1 - 4, a + 2, 2]] }),
  boveda: T('', 'chapa', 'negro', 'tubo', ['cajones', 'cajones', 'cajones', 'cajones', 'rack'], ['oropalet', 'oropalet', 'dinero', 'oropalet', 'mesatrabajo', 'oropalet', 'dinero', 'oropalet'], ['letrero', 'clima', 'reloj']),
  // ---- al público
  exposicion: T('', 'ladrillo', 'vigas', 'riel', ['vitrina', 'trofeos', 'espera', 'estatua', 'planta', 'vitrina', 'mostrador', 'botellero'], ['peana', 'puf', 'mesita'], ['neon', 'cuadros', 'tvpared', 'aplique'], { bajo: ['planta', 'puf', 'espera'] }),
  vestibulo: T('', 'marmol', 'artesonado', 'arana', ['espera', 'mostrador', 'estatua', 'planta', 'espera', 'mostrador', 'aparador', 'agua'], ['mesita', 'escritorio', 'jarron', 'estatua', 'mesita'], ['reloj', 'cuadro', 'aplique', 'tvpared'], { bajo: ['planta', 'espera', 'jarron'], fijo: (x0, x1, a, z) => [['mostrador', x0 + 3.2, z - 1.4, 0], ['mostrador', x1 - 3.2, z - 1.4, 0]] }),
  tenis: T('', 'panel', 'negro', 'riel', ['murotenis', 'murotenis', 'espejo', 'murotenis', 'maniqui', 'ropa', 'murotenis'], ['mesaexpo', 'peana', 'mesaexpo', 'puf', 'peana', 'cajero', 'puf'], ['neon', 'tvpared'], { bajo: ['maniqui', 'peana', 'puf', 'planta'] }),
  nsound: T('', 'liston', 'negro', 'riel', ['vinilos', 'sintes', 'vitrina', 'guitarras', 'cafetera', 'vinilos', 'planta'], ['consola'], ['discos', 'neon', 'acustico', 'cuadros'], { bajo: ['vinilos', 'sofa', 'planta'], grupos: ['estar', 'tertulia'] }),
  pista: T('', 'negro', 'truss', 'truss', ['altavoz', 'reservado', 'altavoz', 'reservado', 'arcade', 'botellero'], ['gogo', 'mesabar', 'mesabar', 'gogo'], ['neon', 'tvpared'], { bajo: ['mesabar', 'puf'], fijo: (x0, x1, a, z) => [['dj', 0, z - 0.7, 0], ['altavoz', -2, z - 0.55, 0], ['altavoz', 2, z - 0.55, 0], ['barra', x0 + 3.7, z - 1.6, 0], ['botellero', x0 + 3.7, z - 0.25, 0]] }),
  juego: T('', 'noble', 'artesonado', 'arana', ['tragaperras', 'tragaperras', 'tragaperras', 'tragaperras', 'tragaperras', 'tragaperras', 'columna', 'vitrina'], ['ruleta', 'blackjack', 'poker', 'blackjack', 'ruleta', 'poker'], ['aplique', 'cuadro', 'tvpared', 'neon'], { bajo: ['tragaperras', 'planta', 'jarron'], fijo: (x0, x1, a, z) => [['cajafichas', 0, z - 0.6, 0], ['barra', x0 + 4.9, z - 1.6, 0], ['botellero', x0 + 4.9, z - 0.25, 0]] }),
  joyas: T('', 'noble', 'artesonado', 'arana', ['vitrina', 'joyero', 'espejo', 'vitrina', 'joyero', 'aparador', 'estatua', 'vitrina'], ['joyero', 'busto', 'joyero', 'sillon', 'busto', 'joyero', 'mesita'], ['aplique', 'cuadro', 'espejopared', 'reloj'], { bajo: ['busto', 'planta', 'jarron', 'joyero'] }),
  portal: T('', 'marmol', 'artesonado', 'arana', ['mostrador', 'estatua', 'planta', 'aparador', 'acuario', 'librero', 'espera', 'planta'], ['columna', 'columna'], ['cuadro', 'reloj', 'aplique', 'espejopared'], { bajo: ['planta', 'aparador', 'jarron'], grupos: ['lectura', 'estar', 'tertulia'] }),
  espera: T('moqueta', 'noble', 'artesonado', 'arana', ['aparador', 'acuario', 'librero', 'estatua', 'mostrador', 'planta', 'planta'], [], ['cuadro', 'aplique', 'cuadros', 'reloj'], { bajo: ['planta', 'aparador', 'sillon'], grupos: ['estar', 'tertulia'] }),
  porteria: T('epoxi', 'yeso', 'placas', 'plafon', ['taquillas', 'archivador', 'escritorio', 'cajones', 'nevera', 'cajas', 'espera'], ['mesatrabajo', 'silla'], ['reloj', 'pizarra', 'letrero', 'balda']),
  // ---- ocio
  simuladores: T('moqueta', 'panel', 'negro', 'riel', ['trofeos', 'refrescos', 'vitrina', 'arcade', 'vending', 'rack', 'espera'], ['simulador', 'simulador', 'simulador', 'puf', 'simulador', 'mesabar'], ['neon', 'tvpared', 'tvpared', 'cuadros'], { bajo: ['simulador', 'puf', 'planta'] }),
  trofeos: T('tarima', 'noble', 'artesonado', 'riel', ['trofeos', 'vitrina', 'trofeos', 'murotenis', 'vitrina'], ['peana', 'motor', 'puf'], ['cuadros', 'aplique', 'cuadro'], { bajo: ['aparador', 'planta', 'peana'] }),
  club: T('moqueta', 'noble', 'truss', 'truss', ['reservado', 'botellero', 'altavoz', 'reservado', 'estatua', 'vitrina'], ['mesabar', 'gogo', 'mesabar', 'billar', 'mesabar'], ['neon', 'tvpared', 'aplique'], { bajo: ['sofa', 'mesabar', 'planta', 'puf'], fijo: (x0, x1, a) => [['barra', x0 + 4.6, a + 3.2, 2], ['dj', x1 - 2.2, a + 0.7, 2]] }),
  reservado: T('moqueta', 'noble', 'negro', 'colgante', ['reservado', 'botellero', 'vitrina', 'estatua', 'aparador'], ['mesabar', 'gogo', 'puf'], ['neon', 'aplique', 'cuadro'], { bajo: ['sofa', 'planta', 'puf'] }),
  arcade: T('moqueta', 'panel', 'negro', 'riel', ['arcade', 'arcade', 'gancho', 'arcade', 'baile', 'arcade', 'vending', 'gancho', 'refrescos'], ['hockey', 'futbolin', 'billar', 'hockey', 'mesabar'], ['neon', 'tvpared', 'diana', 'neon'], { bajo: ['arcade', 'puf', 'simulador'] }),
  poker: T('moqueta', 'noble', 'artesonado', 'arana', ['botellero', 'vitrina', 'estatua', 'aparador', 'sofa', 'acuario'], ['poker', 'blackjack', 'poker', 'ruleta', 'jarron'], ['cuadro', 'aplique', 'cuadros'], { bajo: ['aparador', 'planta', 'sofa', 'jarron'] }),
  tragaperras: T('moqueta', 'noble', 'negro', 'arana', ['tragaperras', 'tragaperras', 'tragaperras', 'tragaperras', 'cajafichas', 'tragaperras'], ['ruleta', 'blackjack'], ['neon', 'tvpared', 'aplique']),
  fichas: T('moqueta', 'panel', 'placas', 'tubo', ['cajafichas', 'dinero', 'cajones', 'archivador', 'monitores', 'rack'], ['dinero', 'mesatrabajo', 'silla'], ['pizarra', 'reloj', 'clima', 'letrero']),
  camerino: T('moqueta', 'panel', 'placas', 'plafon', ['tocador', 'ropa', 'tocador', 'zapatero', 'sofa', 'espejo', 'armario', 'lavabo'], ['alfombra', 'mesita', 'maniqui'], ['espejopared', 'cuadros', 'neon', 'balda']),
  bar: T('tarima', 'ladrillo', 'vigas', 'colgante', ['botellero', 'nevera', 'vinilos', 'aparador', 'botellero', 'sofa'], ['mesabar', 'mesabar', 'mesabar'], ['diana', 'neon', 'tvpared', 'cuadros'], { bajo: ['sofa', 'mesabar', 'planta'] }),
  gimnasio: T('epoxi', 'ladrillo', 'vigas', 'tubo', ['mancuernas', 'espejo', 'cinta', 'bicicleta', 'cinta', 'taquillas', 'agua', 'toallas', 'bicicleta'], ['pesas', 'saco', 'pesas', 'saco'], ['espejopared', 'tvpared', 'reloj', 'espejopared'], { bajo: ['mancuernas', 'bicicleta'] }),
  // ---- música
  grabacion: T('tarima', 'acolchado', 'negro', 'riel', ['guitarras', 'sintes', 'altavoz', 'guitarras', 'vinilos', 'rack', 'sofa', 'piano'], ['bateria', 'alfombra', 'micro', 'consola', 'micro'], ['acustico', 'discos', 'neon', 'acustico'], { bajo: ['guitarras', 'piano', 'altavoz', 'planta'] }),
  cabina: T('moqueta', 'acolchado', 'negro', 'riel', ['vozcabina', 'rack', 'sintes', 'guitarras', 'altavoz', 'sofa'], ['micro', 'puf'], ['acustico', 'acustico', 'discos'], { bajo: ['guitarras', 'puf', 'planta'] }),
  sintes: T('tarima', 'acolchado', 'negro', 'riel', ['sintes', 'sintes', 'rack', 'consola', 'sintes', 'vinilos', 'piano'], ['alfombra', 'puf'], ['acustico', 'discos', 'neon']),
  estudio: T('tarima', 'acolchado', 'negro', 'riel', ['consola', 'sintes', 'guitarras', 'vinilos', 'sofa', 'rack', 'altavoz'], ['alfombra', 'micro', 'puf'], ['acustico', 'discos', 'neon', 'balda']),
  vinilos: T('tarima', 'ladrillo', 'vigas', 'colgante', ['vinilos', 'vinilos', 'librero', 'vinilos', 'sillon', 'guitarras'], ['alfombra', 'mesita', 'puf'], ['discos', 'neon', 'cuadros'], { bajo: ['vinilos', 'sillon', 'planta'] }),
  // ---- casa
  salon: T('tarima', 'papel', 'artesonado', 'arana', ['chimenea', 'librero', 'cola', 'vitrina', 'aparador', 'acuario', 'estatua', 'planta', 'planta', 'jarron'], [], ['cuadro', 'cuadros', 'aplique', 'reloj', 'balda'], { bajo: ['sofa', 'aparador', 'planta', 'jarron'], grupos: ['estar', 'mesa', 'tertulia'] }),
  loft: T('tarima', 'ladrillo', 'vigas', 'colgante', ['librero', 'vinilos', 'aparador', 'planta', 'planta'], [], ['cuadros', 'balda', 'neon', 'tvpared'], { bajo: ['sofa', 'planta', 'vinilos', 'sillon'], grupos: ['cocina', 'estar', 'mesa'] }),
  cocina: T('damero', 'azulejo', 'placas', 'colgante', ['cafetera', 'aparador', 'botellero', 'planta'], [], ['balda', 'reloj', 'cuadro'], { bajo: ['cafetera', 'aparador', 'planta'], grupos: ['cocina', 'mesa'] }),
  dormitorio: T('tarima', 'papel', 'liso', 'plafon', ['armario', 'librero', 'sillon', 'planta', 'armario'], [], ['cuadro', 'aplique', 'balda', 'espejopared'], { grupos: ['cama', 'vanidad', 'rincon'] }),
  suite: T('moqueta', 'noble', 'artesonado', 'arana', ['armario', 'estatua', 'planta', 'jarron', 'armario'], [], ['cuadro', 'aplique', 'espejopared', 'cuadros'], { grupos: ['cama', 'estarchico', 'vanidad', 'rincon'] }),
  vestidor: T('moqueta', 'liston', 'liso', 'riel', ['ropa', 'zapatero', 'armario', 'ropa', 'espejo', 'zapatero', 'comoda', 'armario', 'zapatero', 'ropa', 'planta'], ['mesaexpo'], ['espejopared', 'aplique'], { grupos: ['vanidad'] }),
  descanso: T('tarima', 'papel', 'liso', 'colgante', ['cafetera', 'nevera', 'librero', 'vinilos', 'arcade', 'planta'], [], ['cuadros', 'tvpared', 'neon', 'balda'], { grupos: ['estar'] }),
  biblioteca: T('tarima', 'noble', 'artesonado', 'arana', ['librero', 'librero', 'librero', 'librero', 'librero', 'aparador', 'planta'], [], ['aplique', 'cuadro'], { bajo: ['sillon', 'aparador', 'planta'], grupos: ['lectura', 'escritorio'] }),
  bano: T('mosaico', 'azulejo', 'placas', 'plafon', ['banera', 'ducha', 'vater', 'toallas', 'planta', 'espejo', 'comoda', 'planta'], ['jacuzzi'], ['espejopared', 'aplique'], { bajo: ['banera', 'planta', 'toallas'], grupos: ['banoprincipal'] }),
  camarote: T('tarima', 'chapa', 'vigas', 'colgante', ['taquillas', 'armario', 'librero', 'sillon', 'planta', 'vinilos'], ['puf'], ['cuadros', 'balda', 'neon'], { grupos: ['cama', 'escritorio', 'rincon'] }),
  vestuariochico: T('moqueta', 'liston', 'negro', 'riel', ['ropa', 'zapatero', 'armario', 'zapatero', 'ropa', 'espejo', 'zapatero', 'comoda'], [], ['neon', 'espejopared'], { fijo: (x0, x1, a, z) => [['alfombra', (x0 + x1) / 2, (a + z) / 2, 0]] }),
  // ---- taller de joyas
  joyero: T('tarima', 'panel', 'placas', 'colgante', ['vitrina', 'cajones', 'estante', 'joyero', 'prensa', 'archivador', 'rack'], ['mesatrabajo', 'mesatrabajo', 'mesatrabajo', 'joyero', 'mesatrabajo'], ['pizarra', 'panelh', 'reloj', 'balda'], { bajo: ['mesatrabajo', 'escritorio', 'joyero'] }),
  vitrinas: T('moqueta', 'noble', 'artesonado', 'arana', ['vitrina', 'joyero', 'vitrina', 'espejo', 'joyero'], ['busto', 'joyero', 'busto'], ['aplique', 'espejopared', 'cuadro'], { bajo: ['joyero', 'busto', 'planta'] }),
  pasillo: T('', 'heredado', 'liso', 'plafon', ['consolita'], [], ['cuadro', 'aplique', 'cuadros', 'letrero', 'espejopared', 'reloj', 'aplique'], { bajo: [] }),
};

const ONCE = new Set(['letrero', 'reloj', 'clima', 'diana', 'proyector', 'pizarra']);
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const WALLS = buildWalls();
const hit = (a, b, m = 0.02) => a[0] < b[1] - m && a[1] > b[0] + m && a[2] < b[3] - m && a[3] > b[2] + m;

/** Una planta: qué estorba, qué hay que poder alcanzar y dónde no se puede poner nada. */
function floorOf(b, lv) {
  const plan = PLANS[b.id][lv], solid = WALLS.filter((w) => w.b === b.id && (w.lv || 0) === lv && w.l).map((w) => w.l), keep = [], goals = [], door = ENTRANCES.find((e) => e.b === b.id);
  const loc = (p) => (b.f === 's' ? [p.x - b.cx, b.cz - p.z] : [b.cx - p.x, p.z - b.cz]), start = lv ? [b.lift[0] + Math.sign(b.lift[0]) * -0.9, b.lift[1]] : [door.x, 1];
  for (const q of plan.doors) { const [w, l] = q.axis === 'x' ? [q.hw + 0.12, 1.15] : [1.15, q.hw + 0.12]; keep.push([q.x - w, q.x + w, q.d - l, q.d + l]); goals.push(...[1, -1].map((s) => [q.x + (q.axis === 'd' ? 1.4 * s : 0), q.d + (q.axis === 'x' ? 1.4 * s : 0), 0.6]), ...[1, -1].map((s) => [q.x + (q.axis === 'd' ? 0.9 * s : 0), q.d + (q.axis === 'x' ? 0.9 * s : 0)])); }
  // a cada habitación se tiene que poder entrar de verdad, no solo asomarse
  for (const r of plan.rooms) goals.push([(r.x0 + r.x1) / 2, (r.d0 + r.d1) / 2, Math.max(0.7, Math.min(r.x1 - r.x0, r.d1 - r.d0) / 2 - 0.5)]);
  if (b.bunker) keep.push([-4.7, 4.7, 0, 13], [-7.5, 7.5, 9, 10.2], [-1.5, 1.5, 13, 30]); // la compuerta y el paso central, siempre libres
  if (!lv) keep.push([door.x - door.hw - 0.2, door.x + door.hw + 0.2, 0, 2.2]);
  if (b.lift) { const s = Math.sign(b.lift[0]), x = b.lift[0]; keep.push([Math.min(x - 1.2, x + 1.2, s * b.in), Math.max(x - 1.2, x + 1.2, s * b.in), b.lift[1] - 1, b.lift[1] + 1]); }
  for (const o of [...DEVICES, ...OBJECTIVES].filter((s) => s.b === b.id && (s.lv || 0) === lv)) { const [x, d] = o.at, q = o.shape ? 0.95 : 0.8; keep.push([x - q, x + q, d - q, d + q]); goals.push([x, d, 0.85]); }
  for (const s of SERVICES) if (s.b === b.id && !lv) { const [x, d] = s.at; keep.push([x - 0.7, x + 0.7, d - 0.7, d + 0.7]); goals.push([x, d, 0.6]); }
  const feet = lv ? [...GUARDS.filter((g) => g.lv === lv).flatMap((g) => g.pts.map(([x, z]) => ({ x, z }))), ...UPSTAIRS_CIVS.filter((c) => c.lv === lv)] : [...GUARDS.filter((g) => !g.lv).flatMap((g) => g.pts), ...CIVILIANS].map(([x, z]) => ({ x, z })).concat(PETS.beds, PETS.bowls, SPAWN);
  for (const p of feet) { const [x, d] = loc(p); if (Math.abs(x) < b.in && d > 0 && d < b.d) { keep.push([x - 0.72, x + 0.72, d - 0.72, d + 0.72]); goals.push([x, d, 0.3]); } }
  if (!lv) for (const p of PROPS) { const q = [loc({ x: p.x, z: p.z }), loc({ x: p.x + p.w, z: p.z + p.d })], r = [Math.min(q[0][0], q[1][0]), Math.max(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.max(q[0][1], q[1][1])]; if (r[1] > -b.in && r[0] < b.in && r[3] > 0 && r[2] < b.d) { solid.push(r); keep.push([r[0] - 0.3, r[1] + 0.3, r[2] - 0.3, r[3] + 0.3]); } }
  return { plan, solid, keep, goals, start };
}
/** ¿Se llega andando a todo? Inunda la planta con la misma rejilla que usa el juego. Devuelve cuántas cosas quedan aisladas. */
function walkable(b, f, items) {
  const area = (f.area ||= rectOf(b, -b.hw, b.hw, 0, b.d)), i0 = cellX(area.x), j0 = cellZ(area.z), w = cellX(area.x + area.w) - i0 + 1, h = cellZ(area.z + area.d) - j0 + 1, g = new Uint8Array(w * h), world = (r) => rectOf(b, ...r);
  const mark = (s) => { for (let j = Math.max(0, cellZ(s.z - 0.34) - j0); j <= Math.min(h - 1, cellZ(s.z + s.d + 0.34) - j0); j++) for (let i = Math.max(0, cellX(s.x - 0.34) - i0); i <= Math.min(w - 1, cellX(s.x + s.w + 0.34) - i0); i++) if (hits(s, X0 + (i + i0 + 0.5) * CELL, Z0 + (j + j0 + 0.5) * CELL, 0.34)) g[j * w + i] = 1; };
  if (!f.ready) { for (const r of f.solid) mark(world(r)); f.ready = g.slice(); f.at = f.goals.map(([x, d, r = 0.8]) => ({ ...at(b, x, d), r })); f.from = at(b, ...f.start); } else g.set(f.ready);
  for (const r of items) mark(world(r));
  const q = [], see = (i, j) => { if (i >= 0 && j >= 0 && i < w && j < h && !g[j * w + i]) { g[j * w + i] = 2; q.push([i, j]); } }, si = cellX(f.from.x) - i0, sj = cellZ(f.from.z) - j0; for (const [a, c] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) see(si + a, sj + c);
  for (let n = 0; n < q.length; n++) { const [i, j] = q[n]; see(i + 1, j); see(i - 1, j); see(i, j + 1); see(i, j - 1); }
  const cut = f.at.filter((p) => { for (let j = cellZ(p.z - p.r) - j0; j <= cellZ(p.z + p.r) - j0; j++) for (let i = cellX(p.x - p.r) - i0; i <= cellX(p.x + p.r) - i0; i++) if (i >= 0 && j >= 0 && i < w && j < h && g[j * w + i] === 2) return false; return true; }); f.lost ??= new Set(cut); return cut.filter((p) => !f.lost.has(p)).length;
}
const SOLO = new Set(['cama', 'tele', 'chimenea', 'acuario', 'cola', 'cocina', 'nevera', 'vater', 'ducha', 'banera', 'tocador', 'sofa']), CORNER = new Set(['planta', 'lampara', 'jarron', 'cactus', 'estatua', 'columna']);
/** Amuebla como lo haría una persona: primero los conjuntos, cada uno en la mejor pared, y después cada pieza suelta en el hueco más holgado. */
function arrange(b, f, room, t, { used, put, place, out }) {
  const { x0, x1, d0, d1 } = room, W = x1 - x0, L = d1 - d0, cx = (x0 + x1) / 2, cd = (d0 + d1) / 2, mine = () => out.filter((o) => o.r === f.plan.rooms.indexOf(room)), count = (k) => mine().filter((o) => o.kind === k).length;
  const walls = [{ r: 0, o: (s) => [x0 + s, d1], lat: [1, 0], into: [0, -1], len: W, deep: L }, { r: 3, o: (s) => [x1, d1 - s], lat: [0, -1], into: [-1, 0], len: L, deep: W }, { r: 1, o: (s) => [x0, d0 + s], lat: [0, 1], into: [1, 0], len: L, deep: W }, { r: 2, o: (s) => [x1 - s, d0], lat: [-1, 0], into: [0, 1], len: W, deep: L, street: d0 < 1 }];
  const doors = f.plan.doors.filter((q) => q.x > x0 - 0.5 && q.x < x1 + 0.5 && q.d > d0 - 0.5 && q.d < d1 + 0.5), onWall = (w) => doors.filter((q) => (w.r % 2 ? q.axis === 'd' && Math.abs(q.x - w.o(0)[0]) < 0.5 : q.axis === 'x' && Math.abs(q.d - w.o(0)[1]) < 0.5)).length, gap = room.hueco;
  const rect = (kind, x, d, rot) => { const [w, l] = SIZE[kind], q = rot % 2, hw = (q ? l : w) / 2, hl = (q ? w : l) / 2; return [x - hw, x + hw, d - hl, d + hl]; };
  const fits = (kind, r, mates) => { if (r[0] < x0 - 0.02 || r[1] > x1 + 0.02 || r[2] < d0 - 0.02 || r[3] > d1 + 0.02) return false; if (!SIZE[kind][2]) return !f.solid.some((c) => hit(r, c, 0.3)) && !mine().some((o) => !o.h && !o.hang && hit(r, rect(o.kind, ...o.at, o.rot))); return !(f.keep.some((c) => hit(r, c)) || f.solid.some((c) => hit(r, c)) || used.some((c) => hit(r, c)) || mates.some((c) => hit(r, c)) || (gap && hit(r, gap))); };
  const base = () => walkable(b, f, used);
  /** Prueba un conjunto en un punto: qué piezas caben. Si falla una imprescindible, nada. */
  const trial = (g, list, [ox, od], w) => { const ok = [], mates = []; for (const [kind, s, q, dr, extra] of list) { if (extra && !g.repite && SOLO.has(kind) && count(kind)) continue; const x = ox + w.lat[0] * s + w.into[0] * q, d = od + w.lat[1] * s + w.into[1] * q, rot = (w.r + dr) % 4, r = rect(kind, x, d, rot); if (!fits(kind, r, mates) || (w.street && SIZE[kind][2] > 1.25 && q < 0.8)) { if (extra) continue; return null; } ok.push([kind, x, d, rot, r]); if (SIZE[kind][2]) mates.push(r); } return ok; };
  const commit = (ok) => { const solid = ok.filter(([k]) => SIZE[k][2]), before = base(); let keep = ok; if (walkable(b, f, [...used, ...solid.map((q) => q[4])]) > before) { return false; } for (const [kind, x, d, rot, r] of keep) { if (SIZE[kind][2]) used.push(r); put(kind, x, d, rot, room, { h: SIZE[kind][2], ...rectOf(b, ...r) }); } return true; };
  for (const name of t.grupos) {
    const g = GRUPOS[name], tries = [];
    if (g.pared) { if (!g.repite && g.pared.some(([k, , , , extra]) => !extra && SOLO.has(k) && count(k))) continue; for (const w of walls) for (let s = 0.6; s < w.len - 0.5; s += 0.2) { const ok = trial(g, g.pared, w.o(s), w); if (!ok) continue; const full = ok.length / g.pared.length, face = g.frente ? g.frente.find((k) => !(SOLO.has(k) && count(k)) && fits(k, rect(k, ...spot(walls.find((q) => q.r === (w.r + 2) % 4), w.len - s, k), (w.r + 2) % 4), ok.map((q) => q[4]))) : null; tries.push({ ok, w, s, face, v: full * 5 - Math.abs(s - w.len / 2) * 0.55 - onWall(w) * 1.6 + (face ? 2.2 : 0) + Math.min(w.deep, 7) * 0.12 - (w.street ? 1.5 : 0) }); } }
    else for (const r of [0, 1]) { const w = walls.find((q) => q.r === r); for (let x = x0 + 0.9; x < x1 - 0.8; x += 0.3) for (let d = d0 + 0.9; d < d1 - 0.8; d += 0.3) { const ok = trial(g, g.isla, [x, d], w); if (!ok) continue; const box = ok.reduce((m, q) => [Math.min(m[0], q[4][0]), Math.max(m[1], q[4][1]), Math.min(m[2], q[4][2]), Math.max(m[3], q[4][3])], [99, -99, 99, -99]), air = Math.min(box[0] - x0, x1 - box[1], box[2] - d0, d1 - box[3], ...used.map((c) => Math.max(box[0] - c[1], c[0] - box[1], box[2] - c[3], c[2] - box[3]))); if (air < 0.55) continue; tries.push({ ok, v: ok.length + Math.min(air, 1.2) * 2 - Math.hypot(x - cx, d - cd) * 0.15 }); } }
    tries.sort((p, q) => q.v - p.v); for (const q of tries.slice(0, 14)) if (commit(q.ok)) { if (q.face) { const w = walls.find((v) => v.r === (q.w.r + 2) % 4); for (const e of [0, 0.3, -0.3, 0.6, -0.6]) { const [x, d] = spot(w, q.w.len - q.s + e, q.face); if (place(q.face, x, d, w.r, room)) break; } } break; }
  }
  /** Suelta: el centro del tramo libre más largo; plantas y estatuas, a los rincones. */
  const left = {}; for (const k of t.pared) left[k] = (left[k] || 0) + 1;
  for (const kind of t.pared) {
    if (SOLO.has(kind) && count(kind)) continue; let best = null; const [w0, , h] = SIZE[kind];
    for (const w of walls) { if (w.street && h > 1.25 && !t.bajo.includes(kind)) continue; let from = null; const close = (s) => { if (from === null) return; const len = s - from, corner = CORNER.has(kind), v = corner ? (from < w0 / 2 + 0.3 || s > w.len - w0 / 2 - 0.3 ? 3 : 1) + rnd() * 0.5 : Math.min(len, 5) + rnd() * 0.6 - onWall(w) * 0.3, at = corner ? (from < w0 / 2 + 0.3 ? from : s - 0.1) : (from + s - 0.1) / 2; if (!best || v > best.v) best = { v, w, s: at }; from = null; }; for (let s = w0 / 2 + 0.04; s <= w.len - w0 / 2; s += 0.1) { if (fits(kind, rect(kind, ...spot(w, s, kind), w.r), [])) from ??= s; else close(s); } close(w.len - w0 / 2 + 0.1); }
    if (best) place(kind, ...spot(best.w, best.s, kind), best.w.r, room);
  }
  // en el centro, lo que pida la habitación
  for (const kind of t.centro) { let best = null; for (let x = x0 + 0.8; x < x1 - 0.7; x += 0.35) for (let d = d0 + 0.8; d < d1 - 0.7; d += 0.35) for (const rot of [0, 1]) { const r = rect(kind, x, d, rot); if (!fits(kind, r, [])) continue; const air = Math.min(r[0] - x0, x1 - r[1], r[2] - d0, d1 - r[3], ...used.map((c) => Math.max(r[0] - c[1], c[0] - r[1], r[2] - c[3], c[2] - r[3]))); if (air > 0.7 && (!best || air > best.v)) best = { v: air, x, d, rot }; } if (best) place(kind, best.x, best.d, best.rot, room); }
}
const spot = (w, s, kind) => { const [x, d] = w.o(s), q = SIZE[kind][1] / 2 + 0.01; return [x + w.into[0] * q, d + w.into[1] * q]; };
function decorate(b, lv) {
  const f = floorOf(b, lv), out = [], used = [], base = walkable(b, f, []), put = (kind, x, d, rot, room, o = {}) => out.push({ kind, b: b.id, lv, at: [x, d], rot, item: true, h: 0, room: room.type, r: f.plan.rooms.indexOf(room), ...o });
  /** Coloca una pieza si cabe, no tapa nada y se sigue pudiendo pasar. */
  const place = (kind, x, d, rot, room, air = 0) => {
    const [w, l, h] = SIZE[kind], q = rot % 2, hw = (q ? l : w) / 2, hl = (q ? w : l) / 2, r = [x - hw, x + hw, d - hl, d + hl];
    if (r[0] < room.x0 - 0.02 || r[1] > room.x1 + 0.02 || r[2] < room.d0 - 0.02 || r[3] > room.d1 + 0.02) return false;
    if (!h) { if (f.solid.some((s) => hit(r, s, 0.4))) return false; put(kind, x, d, rot, room, rectOf(b, ...r)); return true; }
    const wide = [r[0] - air, r[1] + air, r[2] - air, r[3] + air];
    if (f.keep.some((c) => hit(r, c)) || f.solid.some((c) => hit(r, c)) || used.some((c) => hit(wide, c))) return false;
    if (walkable(b, f, [...used, r]) > base) return false;
    used.push(r); put(kind, x, d, rot, room, { h, ...rectOf(b, ...r) }); return true;
  };
  for (const room of f.plan.rooms) {
    const t = ROOMS[room.type], { x0, x1, d0, d1 } = room, W = x1 - x0, L = d1 - d0; if (!t || room.type === 'montacoches') continue;
    for (const [kind, x, d, rot] of t.fijo?.(x0, x1, d0, d1) || []) if (!HANG[kind]) place(kind, Math.max(x0 + 0.3, Math.min(x1 - 0.3, x)), d, rot, room);
    // las cuatro paredes, sin huecos: [recorrido, giro del mueble, posición]. La que da a la calle solo lleva muebles bajos.
    const sides = [[W, 0, (s, l) => [x0 + s, d1 - l / 2], false], [L, 3, (s, l) => [x1 - l / 2, d1 - s], false], [L, 1, (s, l) => [x0 + l / 2, d0 + s], false], [W, 2, (s, l) => [x1 - s, d0 + l / 2], d0 < 1]];
    const tally = {}, spent = (kind, list) => !MUCHOS.has(kind) && (tally[kind] || 0) >= Math.max(1, list.filter((q) => q === kind).length) * (W * L > 75 ? 2 : 1);
    if (t.grupos) arrange(b, f, room, t, { used, put, place, out }); else {
    let n = Math.floor(rnd() * 3);
    if (room.type !== 'pasillo') for (const [len, rot, pos, street] of sides) {
      const list = street ? t.bajo : t.pared; let s = 0.04, fails = 0;
      while (s < len - 0.3 && list.length) {
        let done = false;
        for (let k = 0; k < list.length && !done; k++) { const kind = list[(n + k) % list.length], [w, l] = SIZE[kind]; if (s + w > len || spent(kind, list)) continue; const [x, d] = pos(s + w / 2, l); if (place(kind, x, d, rot, room)) { tally[kind] = (tally[kind] || 0) + 1; done = true; n += k + 1; s += w + 0.05 + rnd() * 0.12; } }
        if (!done && !fails && (tally.planta || 0) < 3 && s + 0.7 <= len && place('planta', ...pos(s + 0.35, 0.7), rot, room)) { tally.planta = (tally.planta || 0) + 1; fails++; s += 0.8; done = true; }
        if (!done) s += 0.2;
      }
    }
    // en medio, filas ordenadas: primero lo grande en el centro y lo demás en cuadrícula, todo mirando al mismo lado
    const rug = t.centro.find((k) => !SIZE[k][2]), mids = t.centro.filter((k) => SIZE[k][2]), big = mids.filter((k, i) => SIZE[k][0] * SIZE[k][1] > 7 && mids.indexOf(k) === i), turn = W >= L ? 0 : 1, cx = (x0 + x1) / 2, cd = (d0 + d1) / 2;
    for (const kind of big) { let done = false; for (const [e, g] of [[0, 0], [0, 0.6], [0, -0.6], [0.8, 0], [-0.8, 0], [1.6, 0], [-1.6, 0]]) for (const r of [turn, 1 - turn]) if (!done && place(kind, cx + e, cd + g, r, room, 0.8)) done = true; }
    const rest = mids.filter((k) => !big.includes(k)), kinds = [...new Set(rest)];
    if (kinds.length) {
      const cw = Math.max(...kinds.map((k) => SIZE[k][0])) + 1, cl = Math.max(...kinds.map((k) => SIZE[k][1])) + 1, edge = 1.35, nx = Math.max(1, Math.floor((W - edge * 2 + 1) / cw)), nd = Math.max(1, Math.floor((L - edge * 2 + 1) / cl)), cells = [], had = {};
      for (let j = 0; j < nd; j++) for (let i = 0; i < nx; i++) cells.push([x0 + edge - 0.5 + ((i + 0.5) * (W - edge * 2 + 1)) / nx, d0 + edge - 0.5 + ((j + 0.5) * (L - edge * 2 + 1)) / nd]);
      const quota = (k) => (FILAS.has(k) ? 99 : rest.filter((q) => q === k).length), share = kinds.map((k) => Math.max(1, Math.round((cells.length * rest.filter((q) => q === k).length) / rest.length))); let at = 0;
      for (const [x, d] of cells) { for (let q = 0; q < kinds.length; q++) { const kind = kinds[(at + q) % kinds.length]; if ((had[kind] || 0) >= Math.min(quota(kind), q ? 99 : share[(at + q) % kinds.length])) continue; if (place(kind, x, d, turn && SIZE[kind][0] > SIZE[kind][1] ? 0 : 0, room, 0.4)) { had[kind] = (had[kind] || 0) + 1; break; } } if ((had[kinds[at]] || 0) >= share[at] && at < kinds.length - 1) at++; }
    }
    if (rug) place(rug, cx, cd, W > L ? 0 : 1, room);
    }
    // lo que cuelga, en los tramos de pared que queden libres por encima
    let m = Math.floor(rnd() * 4); const once = new Set();
    if (t.cuelga.length) for (const [len, rot, pos, street] of sides) { if (street) continue; for (let s = 0.7; s < len - 0.6;) { let kind = t.cuelga[m % t.cuelga.length]; for (let q = 0; q < 4 && ONCE.has(kind) && once.has(kind); q++) kind = t.cuelga[++m % t.cuelga.length]; if (ONCE.has(kind) && once.has(kind)) { s += 1; m++; continue; } const [w] = SIZE[kind], y = HANG[kind], [x, d] = pos(s + w / 2, 0), q = rot % 2, r = [x - (q ? 0.15 : w / 2), x + (q ? 0.15 : w / 2), d - (q ? w / 2 : 0.15), d + (q ? w / 2 : 0.15)]; m++; if (s + w > len - 0.3) { s += 0.6; continue; }
      const blocked = (room.paso && hit(r, [room.paso[0] - 0.2, room.paso[1] + 0.2, room.hueco[2] - 0.5, room.hueco[3] + 0.5])) || f.plan.doors.some((o) => hit(r, [o.x - (o.axis === 'x' ? o.hw + 0.2 : 0.4), o.x + (o.axis === 'x' ? o.hw + 0.2 : 0.4), o.d - (o.axis === 'd' ? o.hw + 0.2 : 0.4), o.d + (o.axis === 'd' ? o.hw + 0.2 : 0.4)])) || [...DEVICES].some((o) => o.b === b.id && (o.lv || 0) === lv && hit(r, [o.at[0] - 1, o.at[0] + 1, o.at[1] - 1, o.at[1] + 1])) || out.some((o) => o.h > y - 0.55 && hit(r, [o.at[0] - SIZE[o.kind][o.rot % 2 ? 1 : 0] / 2, o.at[0] + SIZE[o.kind][o.rot % 2 ? 1 : 0] / 2, o.at[1] - SIZE[o.kind][o.rot % 2 ? 0 : 1] / 2, o.at[1] + SIZE[o.kind][o.rot % 2 ? 0 : 1] / 2]));
      if (blocked) { s += 0.5; continue; } put(kind, x, d, rot, room, { hang: y }); once.add(kind); s += w + 0.7 + rnd() * 0.5; } }
  }
  return out;
}
/** El casco antiguo, entero desde el principio. */
export const FURNITURE = CLASSIC.flatMap((b) => b.levels.flatMap((_, lv) => decorate(b, lv)));
const done = new Map();
/** Muebles de una planta. Los locales nuevos se amueblan la primera vez que hacen falta, siempre igual. */
export function furnitureOf(b, lv) {
  const key = b.id + lv; if (done.has(key)) return done.get(key);
  if (b.far) { seed = 11; for (const c of key) seed = (seed * 31 + c.charCodeAt(0)) % 2147483646; seed += 1; }
  done.set(key, b.far ? decorate(b, lv) : FURNITURE.filter((o) => o.b === b.id && o.lv === lv)); return done.get(key);
}

