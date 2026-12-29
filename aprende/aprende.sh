#!/usr/bin/env bash
# Entrenador de Java y Bash para la terminal. Ayuda: ./aprende.sh ayuda
# Funciona con Bash 3.2 (el de macOS): sin mapfile, sin arrays asociativos, sin ${x,,}.
# shellcheck disable=SC2119,SC2120 # el menú llama a las órdenes sin argumentos a propósito
set -uo pipefail

RAIZ=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
TRABAJO=${APRENDE_TRABAJO:-$RAIZ/mi-trabajo}
ESTADO=$TRABAJO/.progreso
RUTAS="bash java juntos"
JAVA_MINIMO=17
NUEVAS_POR_SESION=10
ADIVINA_POR_SESION=5

if [ -t 1 ] && [ -z "${NO_COLOR:-}" ]; then
  NEGRITA=$'\033[1m' TENUE=$'\033[2m' VERDE=$'\033[32m' ROJO=$'\033[31m' CIAN=$'\033[36m' FIN=$'\033[0m'
else
  NEGRITA='' TENUE='' VERDE='' ROJO='' CIAN='' FIN=''
fi

TEMPORAL=$(mktemp -d) || exit 1
trap 'rm -rf "$TEMPORAL"' EXIT

error() { printf '%s\n' "${ROJO}$*${FIN}" >&2; }
titulo() { printf '\n%s\n' "${NEGRITA}$*${FIN}"; }

# --- Lecciones -------------------------------------------------------------

# Lista los identificadores (bash/01-variables…) de una ruta o de todas.
lecciones() {
  local ruta dir
  for ruta in ${1:-$RUTAS}; do
    for dir in "$RAIZ/lecciones/$ruta"/*/; do
      [ -d "$dir" ] && printf '%s/%s\n' "$ruta" "$(basename "$dir")"
    done
  done
}

es_ruta() { case " $RUTAS " in *" $1 "*) return 0 ;; *) return 1 ;; esac; }

hecha() { grep -qxF "$1" "$ESTADO/hechas"; }

primera_pendiente() {
  local id
  while IFS= read -r id; do
    hecha "$id" || { printf '%s\n' "$id"; return 0; }
  done < <(lecciones "${1:-}")
  return 1
}

# Convierte lo que escribe la persona («bash 3», «bash/3», «java», nada) en un identificador.
resolver() {
  local pedido=${1:-} ruta numero id
  [ -n "${2:-}" ] && pedido="$1/$2"

  if [ -z "$pedido" ]; then
    if [ -s "$ESTADO/actual" ]; then cat "$ESTADO/actual"; else primera_pendiente; fi
    return
  fi

  ruta=${pedido%%/*}
  if ! es_ruta "$ruta"; then
    error "No conozco la ruta «$ruta». Hay: $RUTAS"
    return 1
  fi
  if [ "$pedido" = "$ruta" ]; then
    primera_pendiente "$ruta" || lecciones "$ruta" | tail -n 1
    return
  fi

  numero=${pedido#*/}
  numero=${numero%%-*}
  case "$numero" in '' | *[!0-9]*) error "Escribe un número de lección, por ejemplo: $ruta 1"; return 1 ;; esac
  numero=$(printf '%02d' "$((10#$numero))")
  id=$(lecciones "$ruta" | grep "^$ruta/$numero-")
  if [ -z "$id" ]; then
    error "No existe la lección $ruta/$numero. Mira la lista con: ./aprende.sh ruta $ruta"
    return 1
  fi
  printf '%s\n' "$id"
}

# Deja una copia del ejercicio en mi-trabajo/ sin pisar nunca lo que ya hayas escrito.
preparar() {
  local destino=$TRABAJO/$1
  [ -d "$destino" ] && return 0
  mkdir -p "$destino" && cp "$RAIZ/lecciones/$1/inicio/"* "$destino/"
}

nombre_visible() { head -n 1 "$RAIZ/lecciones/$1/leccion.md" | sed 's/^# *//'; }

mostrar_markdown() {
  local linea en_codigo=0
  while IFS= read -r linea || [ -n "$linea" ]; do
    case "$linea" in
      '```'*) en_codigo=$((1 - en_codigo)); continue ;;
    esac
    if [ "$en_codigo" -eq 1 ]; then
      printf '    %s\n' "${CIAN}$linea${FIN}"
    else
      case "$linea" in
        '#'*) printf '%s\n' "${NEGRITA}$(printf '%s' "$linea" | sed 's/^#* *//')${FIN}" ;;
        *) printf '%s\n' "$linea" ;;
      esac
    fi
  done < "$1"
}

cmd_leer() {
  local id
  id=$(resolver "$@") || { [ $# -eq 0 ] && felicitar; return 1; }
  # Sin argumentos y con la actual terminada, pasa sola a la siguiente.
  if [ $# -eq 0 ] && hecha "$id"; then
    id=$(primera_pendiente "${id%%/*}" || primera_pendiente) || { felicitar; return 0; }
  fi
  preparar "$id" || return 1
  printf '%s\n' "$id" > "$ESTADO/actual"

  printf '\n%s\n' "${TENUE}[$id]${FIN}"
  mostrar_markdown "$RAIZ/lecciones/$id/leccion.md"
  titulo "Edita estos archivos:"
  (cd "$TRABAJO/$id" && for f in *; do [ -f "$f" ] && printf '  %s\n' "$PWD/$f"; done)
  printf '\n%s\n' "Cuando lo tengas: ${NEGRITA}./aprende.sh probar${FIN}   ·   ¿Atascado? ${NEGRITA}./aprende.sh pista${FIN}"
}

felicitar() { titulo "¡Has terminado todas las lecciones! Mantén lo aprendido con: ./aprende.sh repaso"; }

# --- Corrección ------------------------------------------------------------

necesita_java() {
  local version
  if ! command -v javac > /dev/null 2>&1 || ! version=$(javac -version 2>&1 | sed -n 's/^javac \([0-9]*\).*/\1/p') || [ -z "$version" ]; then
    error "Falta el JDK de Java (versión $JAVA_MINIMO o posterior)."
    cat >&2 <<'AYUDA'
  Ubuntu, Debian o WSL:  sudo apt install default-jdk
  macOS:                 brew install openjdk   (y sigue lo que indica al terminar)
  Windows:               winget install Microsoft.OpenJDK.21
AYUDA
    return 1
  fi
  if [ "$version" -lt "$JAVA_MINIMO" ]; then
    error "Tienes Java $version y hace falta la versión $JAVA_MINIMO o posterior."
    return 1
  fi
}

# corregir <carpeta de la lección> <carpeta con el código>
corregir() {
  local leccion=$1 codigo=$2 clases codigo_salida limite=()
  if [ ! -f "$leccion/Prueba.java" ]; then
    CODIGO=$codigo LIB=$RAIZ/lib "$BASH" "$leccion/prueba.sh" < /dev/null
    return
  fi

  clases=$(mktemp -d "$TEMPORAL/clases.XXXXXX") || return 1
  if ! javac -encoding UTF-8 -Xlint:-options -d "$clases" \
    "$codigo"/*.java "$leccion/Prueba.java" "$RAIZ/lib/Comprueba.java" 2> "$TEMPORAL/javac.txt"; then
    printf '%s\n\n' "Todavía no compila. Empieza por el primer error (archivo:línea):"
    grep -v '^Picked up ' "$TEMPORAL/javac.txt" | head -n 20
    return 1
  fi
  # macOS no trae «timeout»; ahí un bucle infinito se corta con Ctrl+C.
  command -v timeout > /dev/null 2>&1 && limite=(timeout --foreground 20)
  ${limite[@]+"${limite[@]}"} java -cp "$clases" Prueba < /dev/null 2> "$TEMPORAL/java.txt"
  codigo_salida=$?
  grep -v '^Picked up ' "$TEMPORAL/java.txt" | head -n 15
  [ "$codigo_salida" -eq 124 ] && error "Ha tardado demasiado: ¿hay un bucle que nunca termina?"
  return "$codigo_salida"
}

cmd_probar() {
  local id
  id=$(resolver "$@") || return 1
  case "$id" in bash/*) ;; *) necesita_java || return 1 ;; esac
  preparar "$id" || return 1
  printf '%s\n' "$id" > "$ESTADO/actual"

  titulo "Probando $id"
  if corregir "$RAIZ/lecciones/$id" "$TRABAJO/$id"; then
    hecha "$id" || printf '%s\n' "$id" >> "$ESTADO/hechas"
    printf '\n%s\n' "${VERDE}¡Superada!${FIN} Compárala con ${NEGRITA}./aprende.sh solucion${FIN} y sigue con ${NEGRITA}./aprende.sh leer${FIN}"
  else
    printf '\n%s\n' "${ROJO}Aún no.${FIN} Ve a por el primer fallo, cambia una sola cosa y vuelve a probar."
    return 1
  fi
}

cmd_pista() {
  local id contador vistas total
  id=$(resolver "$@") || return 1
  contador=$ESTADO/pistas/${id%%/*}-${id#*/}
  vistas=$(cat "$contador" 2> /dev/null || echo 0)
  total=$(grep -c . "$RAIZ/lecciones/$id/pistas.txt")
  [ "$vistas" -lt "$total" ] && vistas=$((vistas + 1))
  printf '%s\n' "$vistas" > "$contador"

  titulo "Pistas de $id ($vistas de $total)"
  head -n "$vistas" "$RAIZ/lecciones/$id/pistas.txt" | sed 's/^/  · /'
}

cmd_solucion() {
  local id respuesta='' archivo
  id=$(resolver "$@") || return 1
  if ! hecha "$id"; then
    printf '%s' "Aún no has superado $id. ¿Ver la solución igualmente? [s/N] "
    read -r respuesta
    case "$respuesta" in [sS]*) ;; *) printf '\n%s\n' "Bien hecho. Prueba con: ./aprende.sh pista"; return 0 ;; esac
  fi
  for archivo in "$RAIZ/lecciones/$id/solucion/"*; do
    # Los archivos que ya venían hechos no aportan nada aquí.
    cmp -s "$archivo" "$RAIZ/lecciones/$id/inicio/$(basename "$archivo")" && continue
    titulo "$(basename "$archivo")"
    sed 's/^/    /' "$archivo"
  done
}

cmd_reiniciar() {
  local id guardado
  if [ $# -eq 0 ]; then error "Di qué lección, por ejemplo: ./aprende.sh reiniciar bash 1"; return 1; fi
  id=$(resolver "$@") || return 1
  if [ -d "$TRABAJO/$id" ]; then
    guardado=$TRABAJO/.papelera/$id-$(date +%Y%m%d-%H%M%S)-$$
    mkdir -p "$(dirname "$guardado")" && mv "$TRABAJO/$id" "$guardado" || return 1
    printf '%s\n' "Lo que tenías está en: $guardado"
  fi
  grep -vxF "$id" "$ESTADO/hechas" > "$TEMPORAL/hechas"
  cat "$TEMPORAL/hechas" > "$ESTADO/hechas"
  rm -f "$ESTADO/pistas/${id%%/*}-${id#*/}"
  preparar "$id" && printf '%s\n' "$id empieza de cero."
}

cmd_ruta() {
  local ruta id marca
  if [ -n "${1:-}" ] && ! es_ruta "$1"; then error "No conozco la ruta «$1». Hay: $RUTAS"; return 1; fi
  for ruta in ${1:-$RUTAS}; do
    titulo "$ruta"
    while IFS= read -r id; do
      if hecha "$id"; then marca="${VERDE}✔${FIN}"; else marca='·'; fi
      printf '  %s %-32s %s\n' "$marca" "$id" "$(nombre_visible "$id")"
    done < <(lecciones "$ruta")
  done
}

# --- Tarjetas con repaso espaciado (sistema Leitner) -----------------------
# Cada tarjeta vive en una caja. Si la sabes, sube y tarda más en volver; si no, vuelve a la 1.

hoy() { echo "$(($(date +%s) / 86400))"; }

dias_de_caja() {
  case "$1" in 1) echo 1 ;; 2) echo 2 ;; 3) echo 4 ;; 4) echo 8 ;; *) echo 16 ;; esac
}

barajar() {
  awk -v semilla="$RANDOM" 'BEGIN { srand(semilla) } { printf "%06d\t%s\n", rand() * 1000000, $0 }' | sort -n | cut -f 2-
}

guardar_tarjeta() { # id caja día
  awk -v id="$1" '$1 != id' "$ESTADO/tarjetas" > "$TEMPORAL/tarjetas"
  printf '%s %s %s\n' "$1" "$2" "$3" >> "$TEMPORAL/tarjetas"
  cat "$TEMPORAL/tarjetas" > "$ESTADO/tarjetas"
}

# Imprime «caja<TAB>id<TAB>pregunta<TAB>respuesta»: primero las que tocan hoy y luego algunas nuevas.
tarjetas_de_hoy() {
  local mazo
  for mazo in "$@"; do cat "$RAIZ/tarjetas/$mazo.tsv"; done | barajar |
    awk -F '\t' -v OFS='\t' -v estado="$ESTADO/tarjetas" -v hoy="$(hoy)" -v maximo="$NUEVAS_POR_SESION" '
      BEGIN {
        while ((getline linea < estado) > 0) { split(linea, c, " "); caja[c[1]] = c[2]; dia[c[1]] = c[3] }
      }
      $1 in caja { if (dia[$1] <= hoy) print caja[$1], $0; next }
      nuevas < maximo { pendiente[++nuevas] = $0 }
      END { for (i = 1; i <= nuevas; i++) print 0, pendiente[i] }'
}

mazos_pedidos() {
  case "${1:-}" in
    '') echo "bash java" ;;
    bash | java) echo "$1" ;;
    *) error "Elige «bash» o «java» (o nada, para mezclar los dos)."; return 1 ;;
  esac
}

cmd_repaso() {
  local mazos cola=() i=0 linea caja id pregunta respuesta tecla aciertos=0 falladas=' ' dia
  mazos=$(mazos_pedidos "${1:-}") || return 1
  # shellcheck disable=SC2086 # son una o dos palabras separadas a propósito
  while IFS= read -r linea; do cola+=("$linea"); done < <(tarjetas_de_hoy $mazos)
  if [ "${#cola[@]}" -eq 0 ]; then
    titulo "Hoy no te toca repasar nada. Vuelve mañana o sigue con: ./aprende.sh leer"
    return 0
  fi

  dia=$(hoy)
  titulo "Repaso: ${#cola[@]} tarjetas. Responde en voz alta ANTES de mirar."
  while [ "$i" -lt "${#cola[@]}" ]; do
    IFS=$'\t' read -r caja id pregunta respuesta <<< "${cola[$i]}"
    i=$((i + 1))
    printf '\n%s\n%s' "${NEGRITA}$pregunta${FIN}" "${TENUE}[Intro para ver la respuesta, q para salir] ${FIN}"
    read -r tecla || break
    [ "$tecla" = q ] && break
    printf '%s\n%s' "  ${CIAN}$respuesta${FIN}" "¿La sabías? [s/n] "
    read -r tecla || break
    case "$tecla" in
      [sS]*)
        case "$falladas" in
          *" $id "*) ;; # ya falló hoy: se queda en la caja 1
          *)
            [ "$caja" -lt 5 ] && caja=$((caja + 1))
            guardar_tarjeta "$id" "$caja" "$((dia + $(dias_de_caja "$caja")))"
            aciertos=$((aciertos + 1))
            ;;
        esac
        ;;
      q) break ;;
      *)
        guardar_tarjeta "$id" 1 "$((dia + 1))"
        case "$falladas" in *" $id "*) ;; *) falladas="$falladas$id " ;; esac
        cola+=("${cola[$((i - 1))]}") # vuelve a salir al final de esta sesión
        ;;
    esac
  done
  printf '\n%s\n' "A la primera: $aciertos. Las que fallaste vuelven mañana."
}

# --- Adivina la salida -----------------------------------------------------

ejecutar_fragmento() {
  case "$1" in
    *.java) java "$1" 2> /dev/null ;;
    *) "$BASH" "$1" 2> /dev/null ;;
  esac
}

# Elige unos cuantos al azar; primero los que aún no has acertado.
# (En su propia función: Bash 3.2 no entiende un «case» dentro de <( ).)
fragmentos_de_hoy() {
  local mazo archivo clave acertado
  for mazo in "$@"; do
    for archivo in "$RAIZ/adivina/$mazo"/*; do
      case "$archivo" in *.txt) continue ;; esac
      clave=$mazo/$(basename "$archivo")
      acertado=0
      grep -qxF "$clave" "$ESTADO/adivina" && acertado=1
      printf '%s\t%s\n' "$acertado" "$clave"
    done
  done | barajar | sort -s -n -k 1,1 | cut -f 2 | head -n "$ADIVINA_POR_SESION"
}

cmd_adivina() {
  local mazos archivo clave linea respuesta salida elegidos=() n=0 aciertos=0
  mazos=$(mazos_pedidos "${1:-}") || return 1
  case "$mazos" in
    *java*)
      if ! necesita_java; then
        [ "$mazos" = java ] && return 1
        mazos=bash
      fi
      ;;
  esac

  # shellcheck disable=SC2086 # son una o dos palabras separadas a propósito
  while IFS= read -r linea; do elegidos+=("$linea"); done < <(fragmentos_de_hoy $mazos)

  titulo "Adivina la salida: ejecuta el código en tu cabeza."
  for clave in "${elegidos[@]}"; do
    archivo=$RAIZ/adivina/$clave
    printf '\n%s\n' "${TENUE}── $clave ──${FIN}"
    sed "s/^/    /" "$archivo"
    printf '\n%s\n' "¿Qué imprime? (línea vacía para comprobar, q para salir)"
    respuesta=''
    while IFS= read -r linea && [ -n "$linea" ]; do
      [ "$linea" = q ] && break 2
      respuesta="$respuesta$linea"$'\n'
    done
    respuesta=${respuesta%$'\n'}
    salida=$(ejecutar_fragmento "$archivo")
    n=$((n + 1))
    if [ "$respuesta" = "$salida" ]; then
      printf '%s\n' "${VERDE}✔ ¡Exacto!${FIN}"
      aciertos=$((aciertos + 1))
      grep -qxF "$clave" "$ESTADO/adivina" || printf '%s\n' "$clave" >> "$ESTADO/adivina"
    else
      printf '%s\n' "${ROJO}✘ Imprime:${FIN}"
      printf '%s\n' "$salida" | sed 's/^/    /'
    fi
    sed 's/^/  → /' "${archivo%.*}.txt"
  done
  printf '\n%s\n' "Aciertos: $aciertos de $n"
}

# --- Progreso, menú y ayuda ------------------------------------------------

barra() { # hechas total
  local i salida='' llenas=0
  [ "$2" -gt 0 ] && llenas=$(($1 * 20 / $2))
  for ((i = 0; i < 20; i++)); do
    if [ "$i" -lt "$llenas" ]; then salida="$salida█"; else salida="$salida░"; fi
  done
  printf '%s %s/%s' "$salida" "$1" "$2"
}

cmd_progreso() {
  local ruta total hechas mazo
  titulo "Lecciones"
  for ruta in $RUTAS; do
    total=$(lecciones "$ruta" | grep -c .)
    hechas=$(grep -c "^$ruta/" "$ESTADO/hechas")
    printf '  %-8s %s\n' "$ruta" "$(barra "$hechas" "$total")"
  done
  titulo "Adivina la salida"
  for mazo in bash java; do
    total=$(find "$RAIZ/adivina/$mazo" -name '*.txt' | grep -c .)
    printf '  %-8s %s\n' "$mazo" "$(barra "$(grep -c "^$mazo/" "$ESTADO/adivina")" "$total")"
  done
  titulo "Tarjetas"
  awk -v hoy="$(hoy)" -v total="$(cat "$RAIZ"/tarjetas/*.tsv | grep -c .)" '
    { vistas++; if ($2 >= 4) sabidas++; if ($3 <= hoy) tocan++ }
    END { printf "  Vistas: %d de %d · Bien aprendidas: %d · Te tocan hoy: %d\n", vistas, total, sabidas, tocan }' "$ESTADO/tarjetas"
}

cmd_ayuda() {
  cat <<'AYUDA'
Aprende Java y Bash practicando en la terminal.

  ./aprende.sh                      Menú
  ./aprende.sh ruta [ruta]          Lista de lecciones y cuáles llevas hechas
  ./aprende.sh leer [ruta] [n]      Abre una lección (sin nada: la que toca)
  ./aprende.sh probar [ruta] [n]    Corrige tu ejercicio
  ./aprende.sh pista [ruta] [n]     Da una pista más
  ./aprende.sh solucion [ruta] [n]  Enseña una solución comentada
  ./aprende.sh adivina [ruta]       ¿Qué imprime este código?
  ./aprende.sh repaso [ruta]        Tarjetas de memoria con repaso espaciado
  ./aprende.sh progreso             Cómo vas
  ./aprende.sh reiniciar ruta n     Vuelve a empezar una lección (guarda lo que tenías)

Rutas: bash, java y juntos.   Ejemplo: ./aprende.sh leer java 3
AYUDA
}

menu() {
  local opcion
  while true; do
    titulo "Aprende Java y Bash"
    cat <<'OPCIONES'
  1) Lección que toca       4) Adivina la salida
  2) Probar mi ejercicio    5) Repasar tarjetas
  3) Pista                  6) Progreso y lecciones
  q) Salir
OPCIONES
    printf '> '
    read -r opcion || { echo; return 0; }
    case "$opcion" in
      1) cmd_leer ;;
      2) cmd_probar ;;
      3) cmd_pista ;;
      4) cmd_adivina ;;
      5) cmd_repaso ;;
      6) cmd_progreso; cmd_ruta ;;
      q | Q) return 0 ;;
      *) error "Escribe un número del 1 al 6, o q." ;;
    esac
  done
}

mkdir -p "$ESTADO/pistas" && touch "$ESTADO/hechas" "$ESTADO/tarjetas" "$ESTADO/adivina" || exit 1

orden=${1:-menu}
[ $# -gt 0 ] && shift
case "$orden" in
  menu) menu ;;
  leer | probar | pista | solucion | reiniciar | ruta | adivina | repaso | progreso) "cmd_$orden" "$@" ;;
  ayuda | -h | --help) cmd_ayuda ;;
  *) error "No conozco la orden «$orden»."; cmd_ayuda >&2; exit 2 ;;
esac
