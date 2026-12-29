#!/usr/bin/env bash
# Uso: bash ejercicio.sh [-n] [-d carpeta] archivo…
set -euo pipefail

uso() {
  echo "Uso: ejercicio.sh [-n] [-d carpeta] archivo…" >&2
  exit 2
}

destino="copias"
simular=0

# TODO: lee las opciones con getopts y quítalas con shift

# TODO: si no quedan archivos, llama a uso

# TODO: comprueba que existen TODOS antes de copiar ninguno

for archivo in "$@"; do
  nombre=$(basename "$archivo")
  echo "$nombre -> $destino/$nombre.bak"
  # TODO: copia, salvo que estemos simulando
done
