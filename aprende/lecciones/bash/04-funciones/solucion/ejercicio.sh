#!/usr/bin/env bash
# Uso: bash ejercicio.sh m:ss [m:ss…]

# Responde sí (0) si $1 tiene la forma m:ss
es_valida() {
  [[ "$1" =~ ^[0-9]+:[0-5][0-9]$ ]]
}

# Imprime los segundos de una duración: 3:05 → 185
a_segundos() {
  local minutos="${1%%:*}"
  local segundos="${1##*:}"
  echo $((10#$minutos * 60 + 10#$segundos))
}

# Imprime una duración a partir de segundos: 185 → 3:05
a_texto() {
  printf '%d:%02d\n' $(($1 / 60)) $(($1 % 60))
}

total=0
for duracion in "$@"; do
  if ! es_valida "$duracion"; then
    echo "Ignoro: $duracion" >&2
    continue
  fi
  total=$((total + $(a_segundos "$duracion")))
done

a_texto "$total"
