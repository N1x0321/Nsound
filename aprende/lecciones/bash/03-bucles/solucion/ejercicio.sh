#!/usr/bin/env bash
# Uso: bash ejercicio.sh <archivo>

total=0

while IFS= read -r linea || [[ -n "$linea" ]]; do
  if [[ -z "$linea" || "$linea" == "#"* ]]; then
    continue
  fi
  total=$((total + 1))
  echo "$total. $linea"
done < "$1"

echo "Total: $total"
