#!/usr/bin/env bash
# Uso: bash ejercicio.sh <carpeta>
# Cambia espacios por guiones bajos en los .mp3 de la carpeta.

carpeta=$1
cambiados=0

ls $carpeta/*.mp3 | while read archivo; do
  nombre=$(basename $archivo)
  nuevo=$(echo $nombre | tr ' ' '_')
  if [ $nombre != $nuevo ]; then
    mv $archivo $carpeta/$nuevo
    cambiados=$((cambiados + 1))
  fi
done

if [ $cambiados > 0 ]; then
  echo "Cambiados: $cambiados"
else
  echo "Nada que cambiar"
fi
