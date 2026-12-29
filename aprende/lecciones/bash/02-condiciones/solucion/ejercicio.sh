#!/usr/bin/env bash
# Uso: bash ejercicio.sh <ruta>

if [[ $# -eq 0 ]]; then
  echo "Uso: ejercicio.sh <ruta>" >&2
  exit 2
fi

ruta="$1"

if [[ -d "$ruta" ]]; then
  echo "carpeta"
elif [[ -s "$ruta" ]]; then   # existe y tiene algo dentro
  echo "archivo"
elif [[ -e "$ruta" ]]; then   # existe, pero ya sabemos que está vacío
  echo "vacío"
else
  echo "no existe"
  exit 1
fi
