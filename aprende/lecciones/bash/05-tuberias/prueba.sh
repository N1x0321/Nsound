source "$LIB/comprueba.sh"
export LC_ALL=C

ejecuta "$CODIGO/escuchas.csv"
igual "saca los 3 más escuchados" $'4 Rosalia\n3 Daft Punk\n2 Aitana' "$SALIDA"

printf 'artista;cancion;minutos\nZoo;a;1\nBlur;b;1\nMuse;c;1\nAbba;d;1\n' > "$ZONA/empate.csv"
ejecuta "$ZONA/empate.csv"
igual "los empates van por orden alfabético" $'1 Abba\n1 Blur\n1 Muse' "$SALIDA"

{ echo 'artista;cancion;minutos'; for _ in 1 2 3 4 5 6 7 8 9 10 11; do echo 'Muse;x;1'; done; printf 'Blur;y;1\nBlur;z;1\n'; } > "$ZONA/once.csv"
ejecuta "$ZONA/once.csv"
igual "11 va antes que 2 (orden numérico)" $'11 Muse\n2 Blur' "$SALIDA"
fin
