source "$LIB/comprueba.sh"

ejecuta Ana "La Flaca"
igual "saluda y cuenta las letras" $'Hola, Ana\nSuena: La Flaca\nLetras: 8' "$SALIDA"
ejecuta
igual "sin datos usa los valores por defecto" $'Hola, mundo\nSuena: silencio\nLetras: 8' "$SALIDA"
ejecuta "Ana María"
igual "acepta nombres con espacios" $'Hola, Ana María\nSuena: silencio\nLetras: 8' "$SALIDA"
ejecuta Leo "Uno   *   Dos"
igual "respeta los espacios y el * (¿has puesto comillas?)" $'Hola, Leo\nSuena: Uno   *   Dos\nLetras: 13' "$SALIDA"
fin
