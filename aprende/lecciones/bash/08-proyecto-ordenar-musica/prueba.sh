source "$LIB/comprueba.sh"
export LC_ALL=C
cd "$ZONA" || exit 1

crear() {
  rm -rf "mi musica"
  mkdir -p "mi musica/Abba" "mi musica/Queen"
  echo "viejo" > "mi musica/Queen/Innuendo.mp3"
  echo "nuevo" > "mi musica/Queen - Innuendo.mp3"
  echo "radio" > "mi musica/Queen - Radio Ga Ga.mp3"
  echo "empire" > "mi musica/Jay-Z - Empire - Live.mp3"
  echo "x" > "mi musica/grabacion.wav"
}
contenido() { (cd "mi musica" && find . -type f | sort); }

esperado='Jay-Z - Empire - Live.mp3 -> Jay-Z/Empire - Live.mp3
Ya existe: Queen/Innuendo.mp3
Queen - Radio Ga Ga.mp3 -> Queen/Radio Ga Ga.mp3
Sin ordenar: grabacion.wav
Movidos: 2'

crear
antes=$(contenido)
ejecuta -n "mi musica"
igual "-n cuenta lo que haría" "$esperado" "$SALIDA"
igual "-n no mueve nada" "$antes" "$(contenido)"
igual "-n no crea carpetas" "no" "$([ -e "mi musica/Jay-Z" ] && echo sí || echo no)"

ejecuta "mi musica"
igual "imprime lo que hace" "$esperado" "$SALIDA"
igual "mueve cada archivo a su sitio" \
  $'./Jay-Z/Empire - Live.mp3\n./Queen - Innuendo.mp3\n./Queen/Innuendo.mp3\n./Queen/Radio Ga Ga.mp3\n./grabacion.wav' "$(contenido)"
igual "no pisa los archivos que ya existían" "viejo" "$(cat "mi musica/Queen/Innuendo.mp3")"

mkdir vacia
ejecuta vacia
igual "una carpeta vacía no es un error" "Movidos: 0" "$SALIDA"
ejecuta
igual "sin carpeta termina con código 2" 2 "$ESTADO_SALIDA"
contiene "sin carpeta explica el uso" "Uso:" "$ERRORES"
ejecuta fantasma
igual "avisa si la carpeta no existe" "Error: no existe fantasma" "$ERRORES"
igual "si la carpeta no existe, termina con código 1" 1 "$ESTADO_SALIDA"
fin
