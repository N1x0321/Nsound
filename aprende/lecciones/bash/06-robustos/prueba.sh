source "$LIB/comprueba.sh"
cd "$ZONA" || exit 1
mkdir "mis cosas"
echo "uno" > "notas.txt"
echo "dos" > "mis cosas/lista de temas.txt"

ejecuta -n notas.txt
igual "-n dice lo que haría" "notas.txt -> copias/notas.txt.bak" "$SALIDA"
igual "-n no crea nada" "no" "$([ -e copias ] && echo sí || echo no)"

ejecuta notas.txt
igual "copia en «copias» si no se dice otra cosa" "uno" "$(cat copias/notas.txt.bak 2>&1)"

ejecuta -d "otra carpeta" notas.txt "mis cosas/lista de temas.txt"
igual "acepta -d y varios archivos" \
  $'notas.txt -> otra carpeta/notas.txt.bak\nlista de temas.txt -> otra carpeta/lista de temas.txt.bak' "$SALIDA"
igual "funciona con espacios en los nombres" "dos" "$(cat "otra carpeta/lista de temas.txt.bak" 2>&1)"
igual "no toca los originales" "uno" "$(cat notas.txt 2>&1)"

ejecuta -d tercera notas.txt fantasma.txt
igual "si falta un archivo, lo dice" "Error: no existe fantasma.txt" "$ERRORES"
igual "si falta un archivo, termina con código 1" 1 "$ESTADO_SALIDA"
igual "si falta un archivo, no copia ninguno" "no" "$([ -e tercera/notas.txt.bak ] && echo sí || echo no)"

ejecuta
igual "sin archivos termina con código 2" 2 "$ESTADO_SALIDA"
contiene "sin archivos explica el uso" "Uso:" "$ERRORES"
ejecuta -z notas.txt
igual "una opción desconocida termina con código 2" 2 "$ESTADO_SALIDA"
fin
