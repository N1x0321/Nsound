source "$LIB/comprueba.sh"

ejecuta 3:05 2:08
igual "suma dos duraciones" "5:13" "$SALIDA"
ejecuta 0:09 0:08
igual "entiende 08 y 09 (no son octales)" "0:17" "$SALIDA"
ejecuta 59:59 0:01
igual "pasa de segundos a minutos" "60:00" "$SALIDA"
ejecuta
igual "sin datos da 0:00" "0:00" "$SALIDA"
ejecuta 1:00 hola 2:75 0:30
igual "ignora las que no valen" "1:30" "$SALIDA"
igual "avisa en la salida de errores" $'Ignoro: hola\nIgnoro: 2:75' "$ERRORES"
fin
