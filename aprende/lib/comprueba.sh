# shellcheck shell=bash disable=SC2034 # SALIDA y compañía las usan las pruebas
# Ayudas para las pruebas de Bash. Cada prueba.sh hace: source "$LIB/comprueba.sh"
# $CODIGO es la carpeta con el ejercicio.

fallos=0
ZONA=$(mktemp -d) || exit 1
trap 'rm -rf "$ZONA"' EXIT

# Ejecuta el script del ejercicio y deja el resultado en SALIDA, ERRORES y ESTADO_SALIDA.
ejecuta() {
  local limite=()
  # macOS no trae «timeout»; ahí un bucle infinito se corta con Ctrl+C.
  command -v timeout > /dev/null 2>&1 && limite=(timeout --foreground 10)
  SALIDA=$(${limite[@]+"${limite[@]}"} "$BASH" "$CODIGO/ejercicio.sh" "$@" 2> "$ZONA/.errores")
  ESTADO_SALIDA=$?
  ERRORES=$(cat "$ZONA/.errores")
  rm -f "$ZONA/.errores"
  if [ "$ESTADO_SALIDA" -eq 124 ]; then
    echo "  ✘ tu script tarda demasiado: ¿hay un bucle que nunca termina?"
    exit 1
  fi
}

bien() { printf '  ✔ %s\n' "$1"; }

mal() { # descripción esperado obtenido
  fallos=$((fallos + 1))
  printf '  ✘ %s\n' "$1"
  printf '      esperaba: %s\n' "$(sangrar "$2")"
  printf '      ha salido: %s\n' "$(sangrar "$3")"
  [ -n "${ERRORES:-}" ] && printf '      mensajes de error: %s\n' "$(sangrar "$(printf '%s\n' "$ERRORES" | head -n 3)")"
  return 0
}

sangrar() {
  case "$1" in
    '') printf '(nada)' ;;
    *$'\n'*) printf '\n'; printf '%s\n' "$1" | sed 's/^/        │ /' ;;
    *) printf '«%s»' "$1" ;;
  esac
}

igual() { if [ "$2" = "$3" ]; then bien "$1"; else mal "$1" "$2" "$3"; fi; }

contiene() { case "$3" in *"$2"*) bien "$1" ;; *) mal "$1" "algo que contenga «$2»" "$3" ;; esac; }

fin() { [ "$fallos" -eq 0 ]; exit; }
