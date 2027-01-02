// Qué hay en cada habitación. Cada tipo dice qué va contra la pared, qué va en medio y qué cuelga;
// el decorador lo reparte sin dejar paredes vacías y comprueba que se puede andar hasta todo.
import { at, rectOf, CLASSIC } from './edificios.js';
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
  lobby: T('mosaico', 'marmol', 'artesonado', 'arana', ['sofa', 'acuario', 'aparador', 'estatua', 'librero', 'cola', 'cajero', 'planta', 'espera'], ['alfombra', 'sillon', 'mesita', 'sillon', 'jarron', 'columna', 'puf'], ['cuadro', 'aplique', 'cuadros', 'reloj'], { fijo: (x0, x1, a, z) => [['recepcion', x0 + 7.4, z - 1.2, 0], ['carrito', x1 - 1, a + 2.4, 3], ['carrito', x1 - 1, a + 4.4, 3]], bajo: ['planta', 'sillon', 'jarron'] }),
  rellano: T('moqueta', 'noble', 'liso', 'arana', ['aparador', 'espera', 'sofa', 'estatua', 'vending', 'planta', 'acuario'], ['alfombra', 'sillon', 'mesita', 'jarron', 'carrito'], ['cuadro', 'aplique', 'cuadros', 'reloj'], { bajo: ['sofa', 'planta', 'sillon'] }),
  habitacion: T('moqueta', 'papel', 'liso', 'plafon', ['mesilla', 'cama', 'mesilla', 'tele', 'armario', 'ducha', 'lavabo', 'vater', 'comoda', 'toallas', 'sillon'], ['puf'], ['cuadro', 'aplique', 'espejopared'], { bajo: ['comoda', 'sillon', 'planta'] }),
  maletas: T('epoxi', 'panel', 'placas', 'tubo', ['maletas', 'estante', 'taquillas', 'cajas', 'escritorio', 'archivador'], ['carrito', 'maletas'], ['reloj', 'pizarra', 'clima']),
  comedor: T('tarima', 'papel', 'artesonado', 'colgante', ['aparador', 'botellero', 'vitrina', 'acuario', 'librero', 'chimenea', 'planta'], ['mesarest', 'mesarest', 'mesarest', 'jarron'], ['cuadro', 'aplique', 'cuadros'], { bajo: ['aparador', 'planta', 'jarron'] }),
  comedorgrande: T('tarima', 'ladrillo', 'vigas', 'colgante', ['brasa', 'botellero', 'aparador', 'vitrina', 'acuario', 'espera', 'barril'], ['mesarest', 'mesarest', 'mesarest', 'mesarest', 'mesabar', 'columna'], ['cuadro', 'neon', 'aplique', 'balda', 'cuadros'], { fijo: (x0, x1, a, z) => [['barra', x0 + 6.4, z - 2, 0]], bajo: ['planta', 'barril', 'jarron'] }),
  cocinagrande: T('damero', 'azulejo', 'placas', 'tubo', ['cocina', 'nevera', 'alacena', 'cocina', 'brasa', 'nevera', 'lavadero', 'estante'], ['isla', 'isla', 'mesatrabajo'], ['balda', 'reloj', 'clima'], { bajo: ['lavadero', 'planta'] }),
  super: T('damero', 'panel', 'placas', 'tubo', ['refrescos', 'refrescos', 'congelador', 'estanteria', 'fruta', 'cajero', 'vending', 'nevera'], ['gondola', 'gondola', 'fruta', 'gondola', 'congelador', 'gondola'], ['letrero', 'pizarra', 'reloj', 'clima', 'balda'], { fijo: (x0, x1, a) => [['lineacaja', x0 + 2, a + 2.4, 0], ['lineacaja', x0 + 4.8, a + 2.4, 0], ['lineacaja', x1 - 2, a + 2.4, 0]], bajo: ['fruta', 'planta', 'carrito'] }),
  urgencias: T('mosaico', 'panel', 'placas', 'tubo', ['espera', 'vending', 'agua', 'archivador', 'espera', 'lavadero', 'planta'], ['espera', 'camilla', 'espera', 'columna'], ['reloj', 'letrero', 'tvpared', 'clima', 'cuadro'], { fijo: (x0, x1, a, z) => [['mostrador', x1 - 5.4, a + 3.6, 0]], bajo: ['espera', 'planta'] }),
  esperaclinica: T('mosaico', 'panel', 'placas', 'tubo', ['espera', 'agua', 'vending', 'librero', 'espera', 'planta'], ['espera', 'mostrador', 'mesita', 'espera'], ['cuadro', 'reloj', 'tvpared', 'clima'], { bajo: ['espera', 'planta'] }),
  consulta: T('mosaico', 'azulejo', 'placas', 'tubo', ['camilla', 'archivador', 'lavadero', 'escritorio', 'vitrina', 'bascula', 'estanteria'], ['silla'], ['reloj', 'cuadro', 'pizarra', 'clima']),
  quirofano: T('mosaico', 'azulejo', 'placas', 'tubo', ['lavadero', 'vitrina', 'monitores', 'camilla', 'rack', 'estanteria', 'archivador'], ['quirofanomesa', 'camilla'], ['reloj', 'clima', 'tvpared']),
  barberia: T('damero', 'liston', 'vigas', 'colgante', ['barbera', 'barbera', 'barbera', 'barbera', 'espera', 'refrescos', 'vinilos', 'zapatero', 'arcade'], ['barbero', 'barbero', 'barbero', 'barbero', 'billar', 'sillon'], ['espejopared', 'neon', 'discos', 'cuadros', 'reloj'], { fijo: (x0) => [['caja', x0 + 1.4, 2.6, 1]], bajo: ['espera', 'planta'] }),
  gimnasiogrande: T('epoxi', 'ladrillo', 'vigas', 'tubo', ['mancuernas', 'espejo', 'pesas', 'agua', 'mancuernas', 'taquillas', 'refrescos', 'espejo'], ['ring', 'cinta', 'cinta', 'pesas', 'bicicleta', 'saco', 'cinta', 'bicicleta', 'pesas', 'saco'], ['tvpared', 'espejopared', 'neon', 'reloj', 'letrero'], { fijo: (x0, x1, a) => [['mostrador', x1 - 2.6, a + 2, 0]], bajo: ['bicicleta', 'agua', 'planta'] }),
  recreativos: T('moqueta', 'negro', 'negro', 'riel', ['arcade', 'arcade', 'gancho', 'arcade', 'vending', 'baile', 'arcade', 'refrescos', 'arcade'], ['hockey', 'simulador', 'futbolin', 'billar', 'simulador', 'hockey', 'mesabar', 'futbolin'], ['neon', 'tvpared', 'letrero', 'neon'], { fijo: (x0, x1, a) => [['caja', x0 + 1.4, a + 1.8, 1]], bajo: ['gancho', 'puf', 'arcade'] }),
  atencion: T('mosaico', 'panel', 'placas', 'tubo', ['espera', 'archivador', 'vending', 'agua', 'taquillas', 'impresora', 'planta'], ['espera', 'cubiculo', 'escritorio', 'columna'], ['reloj', 'pizarra', 'letrero', 'tvpared', 'cuadros'], { fijo: (x0, x1, a, z) => [['mostrador', x1 - 5.4, a + 3.8, 0]], bajo: ['espera', 'planta'] }),
  celdas: T('epoxi', 'hormigon', 'vigas', 'tubo', ['litera', 'vater', 'litera', 'lavadero', 'litera', 'archivador', 'taquillas'], ['reja', 'reja', 'escritorio'], ['reloj', 'letrero', 'clima']),
  boutique: T('tarima', 'marmol', 'liso', 'riel', ['ropa', 'murotenis', 'espejo', 'ropa', 'zapatero', 'maniqui', 'ropa', 'probador', 'vitrina'], ['mesaexpo', 'maniqui', 'ropa', 'mesaexpo', 'joyero', 'maniqui', 'puf'], ['espejopared', 'neon', 'cuadro', 'aplique'], { fijo: (x0, x1, a) => [['caja', x1 - 1.6, a + 2, 3]], bajo: ['maniqui', 'maniqui', 'planta', 'jarron'] }),
  museo: T('mosaico', 'marmol', 'artesonado', 'riel', ['obra', 'vitrina', 'estatua', 'obra', 'joyero', 'obra', 'vitrina'], ['dinosaurio', 'peana', 'estatua', 'columna', 'banca', 'peana', 'busto', 'banca'], ['cuadro', 'cuadros', 'aplique'], { fijo: (x0, x1, a) => [['mostrador', x0 + 3, a + 1.8, 2]], bajo: ['estatua', 'jarron', 'busto'] }),
  galeria: T('tarima', 'yeso', 'liso', 'riel', ['obra', 'estatua', 'obra', 'vitrina', 'obra', 'busto'], ['peana', 'banca', 'estatua', 'busto'], ['cuadro', 'cuadros', 'cuadro'], { bajo: ['estatua', 'jarron', 'planta'] }),
  tallergrande: T('epoxi', 'ladrillo', 'vigas', 'tubo', ['bancotaller', 'ruedas', 'herramientas', 'pinturas', 'compresor', 'bidones', 'prensa', 'taquillas', 'soldar', 'refrescos'], ['motor', 'llantas', 'grua', 'diagnosis', 'cajas', 'moto', 'motor'], ['panelh', 'neon', 'reloj', 'letrero'], { fijo: (x0, x1, a) => [['elevador', x0 + 3, a + 5.6, 0], ['elevador', x1 - 3, a + 5.6, 0]], bajo: ['llantas', 'bidones', 'moto'] }),
  // ---- mansiones
  musica: T('tarima', 'noble', 'artesonado', 'arana', ['guitarras', 'vinilos', 'sofa', 'sintes', 'librero', 'arpa', 'chimenea', 'aparador', 'botelleropared'], ['alfombra', 'cola', 'bateria', 'sillon', 'mesita', 'arpa'], ['discos', 'cuadro', 'aplique', 'cuadros'], { bajo: ['sofa', 'planta', 'jarron'] }),
  fiesta: T('tarima', 'liston', 'negro', 'riel', ['sofa', 'altavoz', 'botellero', 'sofa', 'acuario', 'altavoz', 'refrescos', 'vitrina'], ['dj', 'mesabar', 'billar', 'mesabar', 'gogo', 'puf', 'futbolin'], ['neon', 'tvpared', 'discos', 'neon'], { bajo: ['sofa', 'planta', 'puf'] }),
  cine: T('moqueta', 'acolchado', 'negro', 'riel', ['altavoz', 'refrescos', 'aparador', 'altavoz', 'vinilos', 'estanteria'], ['butacas', 'butacas', 'puf', 'butacas'], ['proyector', 'neon', 'cuadros'], { bajo: ['puf', 'altavoz', 'planta'] }),
  spa: T('mosaico', 'azulejo', 'liso', 'plafon', ['ducha', 'toallas', 'lavabo', 'sofa', 'planta', 'espejo', 'vitrina'], ['jacuzzi', 'camilla', 'planta'], ['espejopared', 'aplique', 'cuadro'], { bajo: ['planta', 'toallas', 'jarron'] }),
  vinos: T('tarima', 'ladrillo', 'vigas', 'colgante', ['botelleropared', 'barril', 'botelleropared', 'barril', 'botellero', 'aparador'], ['mesabar', 'barril', 'barril'], ['cuadro', 'aplique', 'balda'], { bajo: ['barril', 'planta'] }),
  infantil: T('moqueta', 'papel', 'liso', 'plafon', ['cuna', 'juguetes', 'armario', 'litera', 'juguetes', 'estanteria', 'comoda'], ['alfombra', 'tobogan', 'puf', 'puf'], ['cuadros', 'balda', 'cuadro'], { bajo: ['juguetes', 'puf', 'planta'] }),
  estudiocasa: T('moqueta', 'liston', 'liso', 'riel', ['librero', 'gamer', 'telescopio', 'trofeos', 'sintes', 'estanteria'], ['alfombra', 'sillon', 'telescopio', 'puf'], ['discos', 'pizarra', 'neon', 'cuadros'], { bajo: ['telescopio', 'planta', 'puf'] }),
  // ---- HQ
  garaje: T('epoxi', 'hormigon', 'vigas', 'tubo', ['bancotaller', 'ruedas', 'herramientas', 'compresor', 'taquillas', 'pinturas', 'bidones', 'zapatero', 'arcade', 'refrescos', 'vending', 'estanteria'], [], ['neon', 'panelh', 'tvpared', 'discos'], { fijo: (x0, x1, a, z) => [['alfombra', x0 + 3.1, a + 3, 0], ['esquinero', x0 + 2.4, a + 3.1, 2], ['tele', x0 + 2.4, a + 0.9, 2], ['mesita', x0 + 3.1, a + 4.3, 0], ['billar', x1 - 3.3, a + 3.2, 1], ['mesabar', x1 - 5.6, a + 1.3, 0], ['dj', 0, z - 0.7, 0], ['altavoz', -2.1, z - 0.5, 0], ['altavoz', 2.1, z - 0.5, 0], ['moto', x1 - 1.6, z - 2.6, 0], ['motor', x0 + 3.4, z - 2, 1], ['grua', x0 + 1.9, z - 4, 0]] }),
  gaming: T('moqueta', 'liston', 'negro', 'riel', ['arcade', 'gancho', 'vinilos', 'vitrina', 'vending', 'estanteria', 'baile'], ['futbolin', 'puf', 'hockey', 'puf'], ['neon', 'discos', 'tvpared', 'balda', 'acustico'], { fijo: (x0, x1, a) => [['gamer', x0 + 2.6, a + 1, 2], ['gamer', x0 + 4.9, a + 1, 2], ['simulador', x0 + 7.4, a + 1.4, 2], ['proyector', x1, a + 3.4, 3], ['esquinero', x1 - 3.4, a + 3.8, 1], ['alfombra', x1 - 2.4, a + 3.9, 1]], bajo: ['gamer', 'puf', 'planta'] }),
  planes: T('tarima', 'hormigon', 'vigas', 'colgante', ['archivador', 'monitores', 'rack', 'estanteria', 'municion', 'escritorio', 'cajas'], ['puf', 'sillon'], ['pizarra', 'tvpared', 'balda', 'cuadros', 'panelh'], { fijo: (x0, x1, a) => [['mesaplanes', (x0 + x1) / 2, a + 3.4, 0], ['silla', (x0 + x1) / 2 - 2, a + 3.4, 1], ['silla', (x0 + x1) / 2 + 2, a + 3.4, 3]], bajo: ['escritorio', 'archivador', 'aparador', 'planta'] }),
  armeria: T('epoxi', 'hormigon', 'negro', 'riel', ['armas', 'municion', 'taquillas', 'armas', 'cajas', 'cajones'], ['mesatrabajo'], ['panelh', 'letrero'], { bajo: ['municion', 'cajas'] }),
  servidores: T('epoxi', 'panel', 'negro', 'tubo', ['rack', 'rack', 'rack', 'rack', 'monitores', 'archivador'], ['rack', 'rack'], ['clima', 'pizarra', 'letrero']),
  // ---- trabajo
  oficina: T('moqueta', 'panel', 'placas', 'tubo', ['archivador', 'impresora', 'librero', 'agua', 'planta', 'aparador', 'espera'], ['cubiculo', 'cubiculo', 'cubiculo', 'cubiculo', 'cubiculo', 'reunion'], ['pizarra', 'reloj', 'cuadro', 'clima', 'balda'], { bajo: ['escritorio', 'archivador', 'planta', 'aparador', 'espera'] }),
  reuniones: T('moqueta', 'panel', 'placas', 'riel', ['aparador', 'agua', 'planta', 'librero', 'estatua'], ['reunion'], ['pizarra', 'tvpared', 'cuadros', 'reloj'], { bajo: ['aparador', 'planta', 'espera'] }),
  direccion: T('tarima', 'noble', 'artesonado', 'arana', ['librero', 'vitrina', 'chimenea', 'librero', 'trofeos', 'aparador', 'estatua', 'acuario'], ['alfombra', 'sillon', 'mesita', 'sillon'], ['cuadro', 'cuadros', 'aplique', 'reloj'], { fijo: (x0, x1, a, z) => [['escritorio', (x0 + x1) / 2, z - 2.3, 0], ['silla', (x0 + x1) / 2, z - 1.35, 0]] }),
  despacho: T('tarima', 'noble', 'artesonado', 'arana', ['librero', 'aparador', 'vitrina', 'chimenea', 'librero', 'estatua'], ['alfombra', 'escritorio', 'sillon', 'puf'], ['cuadro', 'aplique', 'cuadros', 'reloj'], { bajo: ['aparador', 'planta', 'comoda'] }),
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
  nsound: T('', 'liston', 'negro', 'riel', ['vinilos', 'vinilos', 'sintes', 'vitrina', 'guitarras', 'cafetera', 'sofa'], ['alfombra', 'mesita', 'sillon', 'sillon', 'puf', 'consola'], ['discos', 'neon', 'acustico', 'cuadros'], { bajo: ['vinilos', 'sofa', 'planta'] }),
  pista: T('', 'negro', 'truss', 'truss', ['altavoz', 'reservado', 'altavoz', 'reservado', 'arcade', 'botellero'], ['gogo', 'mesabar', 'mesabar', 'gogo'], ['neon', 'tvpared'], { bajo: ['mesabar', 'puf'], fijo: (x0, x1, a, z) => [['dj', 0, z - 0.7, 0], ['altavoz', -2, z - 0.55, 0], ['altavoz', 2, z - 0.55, 0], ['barra', x0 + 3.7, z - 1.6, 0], ['botellero', x0 + 3.7, z - 0.25, 0]] }),
  juego: T('', 'noble', 'artesonado', 'arana', ['tragaperras', 'tragaperras', 'tragaperras', 'tragaperras', 'tragaperras', 'tragaperras', 'columna', 'vitrina'], ['ruleta', 'blackjack', 'poker', 'blackjack', 'ruleta', 'poker'], ['aplique', 'cuadro', 'tvpared', 'neon'], { bajo: ['tragaperras', 'planta', 'jarron'], fijo: (x0, x1, a, z) => [['cajafichas', 0, z - 0.6, 0], ['barra', x0 + 4.9, z - 1.6, 0], ['botellero', x0 + 4.9, z - 0.25, 0]] }),
  joyas: T('', 'noble', 'artesonado', 'arana', ['vitrina', 'joyero', 'espejo', 'vitrina', 'joyero', 'aparador', 'estatua', 'vitrina'], ['joyero', 'busto', 'joyero', 'sillon', 'busto', 'joyero', 'mesita'], ['aplique', 'cuadro', 'espejopared', 'reloj'], { bajo: ['busto', 'planta', 'jarron', 'joyero'] }),
  portal: T('', 'marmol', 'artesonado', 'arana', ['mostrador', 'espera', 'estatua', 'chimenea', 'planta', 'sofa', 'aparador', 'acuario', 'librero'], ['alfombra', 'sillon', 'mesita', 'sillon', 'columna', 'jarron'], ['cuadro', 'reloj', 'aplique', 'espejopared'], { bajo: ['planta', 'aparador', 'jarron'] }),
  espera: T('moqueta', 'noble', 'artesonado', 'arana', ['sofa', 'aparador', 'acuario', 'librero', 'estatua', 'mostrador', 'planta'], ['alfombra', 'sillon', 'mesita', 'sillon', 'jarron', 'puf'], ['cuadro', 'aplique', 'cuadros', 'reloj'], { bajo: ['planta', 'aparador', 'sillon'] }),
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
  salon: T('tarima', 'papel', 'artesonado', 'arana', ['sofa', 'librero', 'chimenea', 'aparador', 'tele', 'vitrina', 'acuario', 'estatua', 'cola'], ['alfombra', 'esquinero', 'mesita', 'sillon', 'puf', 'jarron', 'comedor'], ['cuadro', 'cuadros', 'aplique', 'reloj', 'balda'], { bajo: ['sofa', 'aparador', 'planta', 'jarron'] }),
  loft: T('tarima', 'ladrillo', 'vigas', 'colgante', ['cocina', 'nevera', 'alacena', 'librero', 'vinilos', 'aparador', 'planta'], ['isla', 'comedor', 'alfombra', 'esquinero', 'mesita', 'puf'], ['cuadros', 'balda', 'neon', 'tvpared'], { bajo: ['sofa', 'planta', 'vinilos', 'sillon'] }),
  cocina: T('damero', 'azulejo', 'placas', 'colgante', ['cocina', 'alacena', 'nevera', 'cafetera', 'cocina', 'aparador', 'botellero'], ['isla', 'comedor', 'mesarest'], ['balda', 'reloj', 'cuadro'], { bajo: ['cafetera', 'aparador', 'planta'] }),
  dormitorio: T('tarima', 'papel', 'liso', 'plafon', ['mesilla', 'cama', 'mesilla', 'armario', 'comoda', 'sillon', 'librero', 'tocador', 'planta'], ['alfombra', 'puf'], ['cuadro', 'aplique', 'balda', 'espejopared']),
  suite: T('moqueta', 'noble', 'artesonado', 'arana', ['mesilla', 'cama', 'mesilla', 'chimenea', 'tocador', 'armario', 'estatua', 'sillon'], ['alfombra', 'jacuzzi', 'puf'], ['cuadro', 'aplique', 'espejopared', 'cuadros']),
  vestidor: T('moqueta', 'liston', 'liso', 'riel', ['ropa', 'zapatero', 'armario', 'ropa', 'espejo', 'zapatero', 'tocador', 'comoda'], ['alfombra', 'puf', 'mesaexpo'], ['espejopared', 'aplique']),
  descanso: T('tarima', 'papel', 'liso', 'colgante', ['sofa', 'cafetera', 'nevera', 'librero', 'vinilos', 'arcade', 'planta'], ['alfombra', 'mesita', 'sillon', 'puf'], ['cuadros', 'tvpared', 'neon', 'balda']),
  biblioteca: T('tarima', 'noble', 'artesonado', 'arana', ['librero', 'librero', 'chimenea', 'librero', 'librero', 'aparador'], ['alfombra', 'sillon', 'mesita', 'sillon'], ['aplique', 'cuadro'], { bajo: ['sillon', 'aparador', 'planta'] }),
  bano: T('mosaico', 'azulejo', 'placas', 'plafon', ['lavabo', 'vater', 'ducha', 'toallas', 'banera', 'lavabo', 'vater', 'planta'], ['puf'], ['espejopared', 'letrero']),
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
  for (const q of plan.doors) { const [w, l] = q.axis === 'x' ? [q.hw + 0.12, 1.15] : [1.15, q.hw + 0.12]; keep.push([q.x - w, q.x + w, q.d - l, q.d + l]); goals.push([q.x + (q.axis === 'd' ? 0.9 : 0), q.d + (q.axis === 'x' ? 0.9 : 0)], [q.x - (q.axis === 'd' ? 0.9 : 0), q.d - (q.axis === 'x' ? 0.9 : 0)]); }
  if (!lv) keep.push([door.x - door.hw - 0.2, door.x + door.hw + 0.2, 0, 2.2]);
  if (b.lift) { const s = Math.sign(b.lift[0]), x = b.lift[0]; keep.push([Math.min(x - 1.2, x + 1.2, s * b.in), Math.max(x - 1.2, x + 1.2, s * b.in), b.lift[1] - 1, b.lift[1] + 1]); }
  for (const o of [...DEVICES, ...OBJECTIVES].filter((s) => s.b === b.id && (s.lv || 0) === lv)) { const [x, d] = o.at, q = o.shape ? 0.95 : 0.8; keep.push([x - q, x + q, d - q, d + q]); goals.push([x, d, 1.35]); }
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
  return f.at.filter((p) => { for (let j = cellZ(p.z - p.r) - j0; j <= cellZ(p.z + p.r) - j0; j++) for (let i = cellX(p.x - p.r) - i0; i <= cellX(p.x + p.r) - i0; i++) if (i >= 0 && j >= 0 && i < w && j < h && g[j * w + i] === 2) return false; return true; }).length;
}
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
    const t = ROOMS[room.type], { x0, x1, d0, d1 } = room, W = x1 - x0, L = d1 - d0; if (!t) continue;
    for (const [kind, x, d, rot] of t.fijo?.(x0, x1, d0, d1) || []) if (!HANG[kind]) place(kind, Math.max(x0 + 0.3, Math.min(x1 - 0.3, x)), d, rot, room);
    // las cuatro paredes, sin huecos: [recorrido, giro del mueble, posición]. La que da a la calle solo lleva muebles bajos.
    const sides = [[W, 0, (s, l) => [x0 + s, d1 - l / 2], false], [L, 3, (s, l) => [x1 - l / 2, d1 - s], false], [L, 1, (s, l) => [x0 + l / 2, d0 + s], false], [W, 2, (s, l) => [x1 - s, d0 + l / 2], d0 < 1]];
    let n = Math.floor(rnd() * 3);
    if (room.type !== 'pasillo') for (const [len, rot, pos, street] of sides) {
      const list = street ? t.bajo : t.pared; let s = 0.04, fails = 0;
      while (s < len - 0.3 && list.length) {
        let done = false;
        for (let k = 0; k < list.length && !done; k++) { const kind = list[(n + k) % list.length], [w, l] = SIZE[kind]; if (s + w > len) continue; const [x, d] = pos(s + w / 2, l); if (place(kind, x, d, rot, room)) { done = true; n += k + 1; s += w + 0.05 + rnd() * 0.12; } }
        if (!done) { for (const kind of ['planta', 'lampara', 'jarron', 'cactus']) { const [w, l] = SIZE[kind]; if (++fails < 9 && s + w <= len && (fails % 2) && place(kind, ...pos(s + w / 2, l), rot, room)) { s += w; done = true; break; } } }
        if (!done) s += 0.2;
      }
    }
    // islas en el centro, dejando un metro de paso alrededor
    const spots = []; for (let x = x0 + 0.8; x < x1 - 0.7; x += 0.45) for (let d = d0 + 0.8; d < d1 - 0.7; d += 0.45) spots.push([x, d, Math.hypot(x - (x0 + x1) / 2, d - (d0 + d1) / 2) + rnd() * 2.4]); spots.sort((p, q) => p[2] - q[2]);
    let rug = null; const isle = (kind, air) => { for (const [x, d] of spots) { const rot = Math.floor(rnd() * 4); if (place(kind, x, d, rot, room, air)) { if (rug) { place(rug, x, d, rot, room); rug = null; } return true; } } return false; };
    for (const kind of t.centro) { if (!SIZE[kind][2]) { rug = kind; continue; } isle(kind, 0.82); }
    // las salas grandes siguen llenándose mientras quepa algo
    if (W * L > 60) for (let k = 0, miss = 0; k < 30 && miss < t.centro.length; k++) { const kind = t.centro[k % t.centro.length]; if (!SIZE[kind][2] || ['consola', 'grua', 'columna'].includes(kind)) { miss++; continue; } isle(kind, 1) ? (miss = 0) : miss++; }
    if (rug) place(rug, (x0 + x1) / 2, (d0 + d1) / 2, W > L ? 0 : 1, room);
    // lo que cuelga, en los tramos de pared que queden libres por encima
    let m = Math.floor(rnd() * 4); const once = new Set();
    for (const [len, rot, pos, street] of sides) { if (street) continue; for (let s = 0.7; s < len - 0.6;) { let kind = t.cuelga[m % t.cuelga.length]; for (let q = 0; q < 4 && ONCE.has(kind) && once.has(kind); q++) kind = t.cuelga[++m % t.cuelga.length]; if (ONCE.has(kind) && once.has(kind)) { s += 1; m++; continue; } const [w] = SIZE[kind], y = HANG[kind], [x, d] = pos(s + w / 2, 0), q = rot % 2, r = [x - (q ? 0.15 : w / 2), x + (q ? 0.15 : w / 2), d - (q ? w / 2 : 0.15), d + (q ? w / 2 : 0.15)]; m++; if (s + w > len - 0.3) { s += 0.6; continue; }
      const blocked = f.plan.doors.some((o) => hit(r, [o.x - (o.axis === 'x' ? o.hw + 0.2 : 0.4), o.x + (o.axis === 'x' ? o.hw + 0.2 : 0.4), o.d - (o.axis === 'd' ? o.hw + 0.2 : 0.4), o.d + (o.axis === 'd' ? o.hw + 0.2 : 0.4)])) || [...DEVICES].some((o) => o.b === b.id && (o.lv || 0) === lv && hit(r, [o.at[0] - 1, o.at[0] + 1, o.at[1] - 1, o.at[1] + 1])) || out.some((o) => o.h > y - 0.55 && hit(r, [o.at[0] - SIZE[o.kind][o.rot % 2 ? 1 : 0] / 2, o.at[0] + SIZE[o.kind][o.rot % 2 ? 1 : 0] / 2, o.at[1] - SIZE[o.kind][o.rot % 2 ? 0 : 1] / 2, o.at[1] + SIZE[o.kind][o.rot % 2 ? 0 : 1] / 2]));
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

