#!/usr/bin/env bash
# Uso: bash ejercicio.sh m:ss [m:ss…]

# Responde sí (0) si $1 tiene la forma m:ss
es_valida() {
  return 0   # TODO
}

# Imprime los segundos de una duración: 3:05 → 185
a_segundos() {
  echo 0   # TODO
}

# Imprime una duración a partir de segundos: 185 → 3:05
a_texto() {
  echo "$1"   # TODO
}

total=0
for duracion in "$@"; do
  # TODO: avisa e ignora las que no valgan
  total=$((total + $(a_segundos "$duracion")))
done

a_texto "$total"
