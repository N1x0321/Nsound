#!/usr/bin/env bash
# Uso: bash ejercicio.sh <ruta>

ruta="$1"

# TODO: ¿y si no me han dado ninguna ruta?

if [[ -d "$ruta" ]]; then
  echo "carpeta"
fi
# TODO: los demás casos
