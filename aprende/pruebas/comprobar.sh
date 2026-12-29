#!/usr/bin/env bash
# Comprueba el propio curso: cada solución pasa, cada punto de partida falla y el material está bien formado.
# Uso: bash aprende/pruebas/comprobar.sh
set -uo pipefail

RAIZ=$(cd "$(dirname "$0")/.." && pwd)
ZONA=$(mktemp -d) || exit 1
trap 'rm -rf "$ZONA"' EXIT
NUCLEOS=$(getconf _NPROCESSORS_ONLN 2> /dev/null || echo 2)

# revisar <bash/01-…> <solucion|inicio>
revisar() {
  local trabajo=$ZONA/$2 id=$1 codigo
  trabajo=$trabajo/${id%%/*}-${id#*/}
  mkdir -p "$trabajo/$id" && cp "$RAIZ/lecciones/$id/$2/"* "$trabajo/$id/"
  APRENDE_TRABAJO=$trabajo "$BASH" "$RAIZ/aprende.sh" probar "${id%%/*}" "${id#*/}" > "$trabajo/salida.txt" 2>&1
  codigo=$?
  if [ "$2" = solucion ] && [ "$codigo" -ne 0 ]; then
    echo "✘ $id: la solución no pasa"; cat "$trabajo/salida.txt"
  elif [ "$2" = inicio ] && { [ "$codigo" -eq 0 ] || ! grep -q '✘' "$trabajo/salida.txt"; }; then
    echo "✘ $id: el punto de partida debería compilar y fallar alguna prueba"; cat "$trabajo/salida.txt"
  else
    echo "✔ $id ($2)"
  fi
}

# fragmento <archivo de adivina/>
fragmento() {
  local salida
  case "$1" in *.java) salida=$(java "$1" 2> /dev/null) ;; *) salida=$("$BASH" "$1" 2> /dev/null) ;; esac
  # Una línea vacía cierra la respuesta, así que ningún fragmento puede imprimirla.
  if [ -z "$salida" ] || grep -q '^$' <<< "$salida"; then
    echo "✘ $1: no imprime nada o imprime una línea vacía"
  elif [ ! -s "${1%.*}.txt" ]; then
    echo "✘ $1: falta su explicación"
  else
    echo "✔ ${1#"$RAIZ"/}"
  fi
}

export -f revisar fragmento
export RAIZ ZONA

# shellcheck disable=SC2016 # $1 lo sustituye cada proceso hijo
{
  for dir in "$RAIZ"/lecciones/*/*/; do
    id=${dir#"$RAIZ"/lecciones/}
    printf 'revisar %s solucion\nrevisar %s inicio\n' "${id%/}" "${id%/}"
  done
  for archivo in "$RAIZ"/adivina/*/*.sh "$RAIZ"/adivina/*/*.java; do
    printf 'fragmento %q\n' "$archivo"
  done
} | tr '\n' '\0' | xargs -0 -n 1 -P "$NUCLEOS" "$BASH" -c 'eval "$1"' _ > "$ZONA/resultado.txt" 2>&1

awk -F '\t' '
  NF != 3 || $1 == "" || $2 == "" || $3 == "" { print "✘ " FILENAME ":" FNR ": hacen falta 3 columnas separadas por tabulador"; mal = 1 }
  visto[$1]++ { print "✘ " FILENAME ":" FNR ": identificador repetido " $1; mal = 1 }
  END { if (!mal) print "✔ tarjetas (" NR ")" }' "$RAIZ"/tarjetas/*.tsv >> "$ZONA/resultado.txt"

sort "$ZONA/resultado.txt" | grep '^✔'
if grep -v '^✔' "$ZONA/resultado.txt"; then
  exit 1
fi
echo "Todo correcto."
