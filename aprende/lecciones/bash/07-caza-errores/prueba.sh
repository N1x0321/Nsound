source "$LIB/comprueba.sh"
cd "$ZONA" || exit 1
mkdir "mi musica" lista vacia
touch "mi musica/radio ga ga.mp3" "mi musica/la flaca.mp3" "mi musica/saoko.mp3" "mi musica/no tocar.txt"
touch lista/ya_esta.mp3

ejecuta "mi musica"
igual "cuenta los que cambia" "Cambiados: 2" "$SALIDA"
igual "cambia solo los .mp3" $'la_flaca.mp3\nno tocar.txt\nradio_ga_ga.mp3\nsaoko.mp3' "$(cd "mi musica" && LC_ALL=C ls)"
ejecuta lista
igual "avisa si no hay nada que cambiar" "Nada que cambiar" "$SALIDA"
ejecuta vacia
igual "funciona con una carpeta sin .mp3" "Nada que cambiar" "$SALIDA"
igual "sin .mp3 no da mensajes de error" "" "$ERRORES"
igual "no deja archivos raros por ahí" $'lista\nmi musica\nvacia' "$(LC_ALL=C ls)"
fin
