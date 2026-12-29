#!/usr/bin/env bash
# Uso: bash ejercicio.sh [-n] [-d carpeta] archivo…
set -euo pipefail

uso() {
  echo "Uso: ejercicio.sh [-n] [-d carpeta] archivo…" >&2
  exit 2
}

destino="copias"
simular=0

while getopts "nd:" opcion; do
  case "$opcion" in
    n) simular=1 ;;
    d) destino="$OPTARG" ;;
    *) uso ;;
  esac
done
shift $((OPTIND - 1))

if [[ $# -eq 0 ]]; then
  uso
fi

# Primero se comprueba todo; así nunca queda el trabajo a medias.
for archivo in "$@"; do
  if [[ ! -f "$archivo" ]]; then
    echo "Error: no existe $archivo" >&2
    exit 1
  fi
done

if [[ $simular -eq 0 ]]; then
  mkdir -p "$destino"
fi

for archivo in "$@"; do
  nombre=$(basename "$archivo")
  echo "$nombre -> $destino/$nombre.bak"
  if [[ $simular -eq 0 ]]; then
    cp "$archivo" "$destino/$nombre.bak"
  fi
done
