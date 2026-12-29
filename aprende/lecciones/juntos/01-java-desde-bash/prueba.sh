source "$LIB/comprueba.sh"

# Trabaja sobre una copia en una ruta con espacios y anota cada vez que se compila.
mkdir -p "$ZONA/mi carpeta" "$ZONA/atajos"
cp "$CODIGO/ejercicio.sh" "$CODIGO/Contador.java" "$ZONA/mi carpeta/"
CODIGO="$ZONA/mi carpeta"
JAVAC_REAL=$(command -v javac)
export JAVAC_REAL ANOTACIONES="$ZONA/compilaciones"
: > "$ANOTACIONES"
printf '#!/usr/bin/env bash\necho compilado >> "$ANOTACIONES"\nexec "$JAVAC_REAL" "$@"\n' > "$ZONA/atajos/javac"
chmod +x "$ZONA/atajos/javac"
PATH="$ZONA/atajos:$PATH"
compilaciones() { echo "$(($(wc -l < "$ANOTACIONES")))"; }

cd "$ZONA" || exit 1
ejecuta "hola mundo" "  adiós  "
igual "funciona desde otra carpeta y respeta los espacios" "Datos: 2, palabras: 3" "$SALIDA"
igual "deja las clases junto al script" "sí" "$([ -e "$CODIGO/clases/Contador.class" ] && echo sí || echo no)"
igual "la primera vez compila" 1 "$(compilaciones)"

ejecuta uno
igual "la segunda vez no compila" 1 "$(compilaciones)"
igual "y sigue funcionando" "Datos: 1, palabras: 1" "$SALIDA"

touch -t 203001010000 "$CODIGO/Contador.java"
ejecuta uno
igual "si cambia Contador.java, vuelve a compilar" 2 "$(compilaciones)"

ejecuta
igual "termina con el mismo código que Java" 3 "$ESTADO_SALIDA"
fin
