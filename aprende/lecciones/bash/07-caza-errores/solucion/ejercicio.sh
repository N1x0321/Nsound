#!/usr/bin/env bash
# Uso: bash ejercicio.sh <carpeta>
# Cambia espacios por guiones bajos en los .mp3 de la carpeta.

carpeta="$1"
cambiados=0

# Error 1: faltaban las comillas en todas las variables.
# Error 2: «ls | while» corre en otro proceso y el contador se perdía. Un for lo evita.
for archivo in "$carpeta"/*.mp3; do
  # Error 3: si no hay ningún .mp3, el patrón se queda tal cual («carpeta/*.mp3»).
  [[ -e "$archivo" ]] || continue
  nombre=$(basename "$archivo")
  nuevo=$(echo "$nombre" | tr ' ' '_')
  if [[ "$nombre" != "$nuevo" ]]; then
    mv "$archivo" "$carpeta/$nuevo"
    cambiados=$((cambiados + 1))
  fi
done

# Error 4: dentro de [ ] el > no compara: crea un archivo llamado «0». Para números, -gt.
if [[ $cambiados -gt 0 ]]; then
  echo "Cambiados: $cambiados"
else
  echo "Nada que cambiar"
fi
