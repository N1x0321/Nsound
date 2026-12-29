#!/usr/bin/env bash
# Uso: bash ejercicio.sh <archivo>

total=0

while read -r linea; do
  # TODO: salta las líneas vacías y los comentarios
  # TODO: cuenta y numera
  echo "$linea"
done < "$1"

echo "Total: $total"
