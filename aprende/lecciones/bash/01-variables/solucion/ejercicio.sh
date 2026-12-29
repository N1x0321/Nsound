#!/usr/bin/env bash
# Uso: bash ejercicio.sh [nombre] [canción]

nombre="${1:-mundo}"
cancion="${2:-silencio}"

echo "Hola, $nombre"
echo "Suena: $cancion"
echo "Letras: ${#cancion}"
