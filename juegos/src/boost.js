// El rayo del logo como mejora: se carga acertando y se activa tocándolo.
export const CHARGE = { ritmo: 20, letra: 3 }; // aciertos para llenarlo
export const BOOST_SECONDS = 8; // «Al ritmo»: puntos ×2 y la canción no se calla

/** «Atrapa la letra»: deja la buena y la mitad de las falsas, sin cambiar el orden. */
export function halve(options, answer) {
  let wrong = Math.floor(options.length / 2) - 1;
  return options.filter((o) => o === answer || wrong-- > 0);
}
