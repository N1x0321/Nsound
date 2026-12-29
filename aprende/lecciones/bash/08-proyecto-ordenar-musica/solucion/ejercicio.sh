#!/usr/bin/env bash
# Uso: bash ejercicio.sh [-n] <carpeta>
set -euo pipefail

uso() {
  echo "Uso: ejercicio.sh [-n] <carpeta>" >&2
  exit 2
}

simular=0
while getopts "n" opcion; do
  case "$opcion" in
    n) simular=1 ;;
    *) uso ;;
  esac
done
shift $((OPTIND - 1))

[[ $# -eq 1 ]] || uso
carpeta="$1"

if [[ ! -d "$carpeta" ]]; then
  echo "Error: no existe $carpeta" >&2
  exit 1
fi

movidos=0
for ruta in "$carpeta"/*; do
  [[ -f "$ruta" ]] || continue   # salta subcarpetas (y el «*» si no hay nada)
  archivo=$(basename "$ruta")

  if [[ "$archivo" != *" - "* ]]; then
    echo "Sin ordenar: $archivo"
    continue
  fi

  artista="${archivo%% - *}"
  destino="$artista/${archivo#* - }"

  if [[ -e "$carpeta/$destino" ]]; then
    echo "Ya existe: $destino"
    continue
  fi

  echo "$archivo -> $destino"
  if [[ $simular -eq 0 ]]; then
    mkdir -p "$carpeta/$artista"
    mv "$ruta" "$carpeta/$destino"
  fi
  movidos=$((movidos + 1))
done

echo "Movidos: $movidos"
