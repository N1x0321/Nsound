#!/usr/bin/env bash
# Uso: bash ejercicio.sh texto…
set -euo pipefail

aqui=$(cd "$(dirname "$0")" && pwd)
origen="$aqui/Contador.java"
clases="$aqui/clases"

if [[ ! -e "$clases/Contador.class" || "$origen" -nt "$clases/Contador.class" ]]; then
  javac -encoding UTF-8 -d "$clases" "$origen"
fi

exec java -cp "$clases" Contador "$@"
