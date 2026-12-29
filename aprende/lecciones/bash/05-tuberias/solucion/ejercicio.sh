#!/usr/bin/env bash
# Uso: bash ejercicio.sh <archivo.csv>

tail -n +2 "$1" |      # sin la cabecera
  cut -d ';' -f 1 |    # solo el artista
  sort |               # juntos los iguales
  uniq -c |            # cuántas veces sale cada uno
  sort -k1,1nr -k2 |   # más escuchados primero; empates, alfabético
  head -n 3 |
  sed 's/^ *//'        # fuera los espacios de delante
