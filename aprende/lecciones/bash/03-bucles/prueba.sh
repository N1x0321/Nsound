source "$LIB/comprueba.sh"

printf 'La Flaca\nClandestino\n' > "$ZONA/a.txt"
ejecuta "$ZONA/a.txt"
igual "numera las canciones" $'1. La Flaca\n2. Clandestino\nTotal: 2' "$SALIDA"

printf '# Mi lista\n\nLa Flaca\n\n# rock\nRadio Ga Ga\n' > "$ZONA/b.txt"
ejecuta "$ZONA/b.txt"
igual "salta líneas vacías y comentarios" $'1. La Flaca\n2. Radio Ga Ga\nTotal: 2' "$SALIDA"

printf 'Uno\nDos' > "$ZONA/c.txt"
ejecuta "$ZONA/c.txt"
igual "no pierde la última línea" $'1. Uno\n2. Dos\nTotal: 2' "$SALIDA"

printf 'AC\\DC en directo\nTema #1\n' > "$ZONA/d.txt"
ejecuta "$ZONA/d.txt"
igual "respeta las barras \\ y los # que van en medio" $'1. AC\\DC en directo\n2. Tema #1\nTotal: 2' "$SALIDA"

: > "$ZONA/e.txt"
ejecuta "$ZONA/e.txt"
igual "con un archivo vacío el total es 0" "Total: 0" "$SALIDA"
fin
