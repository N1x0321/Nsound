# Scripts robustos y con opciones

Por defecto Bash sigue adelante aunque algo falle. Esta línea cambia eso:

```bash
set -euo pipefail
```

- -e termina si una orden falla (salvo dentro de if, && o ||).
- -u da error si usas una variable que no existe. Te salva de las erratas.
- -o pipefail hace que una tubería falle si falla cualquiera de sus piezas.

No es magia: comprueba tú lo importante y da mensajes claros.

## Archivos temporales que se borran solos

```bash
temporal=$(mktemp)
trap 'rm -f "$temporal"' EXIT     # se ejecuta al salir, pase lo que pase
```

## Opciones con getopts

```bash
ruidoso=0
salida="fin.txt"
while getopts "vo:" opcion; do    # o: con dos puntos, porque lleva un valor
  case "$opcion" in
    v) ruidoso=1 ;;
    o) salida="$OPTARG" ;;
    *) echo "Uso: script [-v] [-o archivo]" >&2; exit 2 ;;
  esac
done
shift $((OPTIND - 1))             # quita las opciones; en "$@" queda el resto
```

## Simular antes de hacer

Todo script que copia, mueve o borra agradece una opción -n que solo cuente lo que haría.

## Tu tarea

ejercicio.sh hace copias de seguridad:

```text
$ bash ejercicio.sh -d copias notas.txt
notas.txt -> copias/notas.txt.bak
```

- -d carpeta: dónde guardar (si no se dice, «copias»). Créala si no existe.
- -n: imprime lo mismo, pero no copia ni crea nada.
- Acepta varios archivos. Imprime el nombre sin su carpeta, como hace basename.
- Si alguno no existe: «Error: no existe X» en la salida de errores, código 1 y NO copies ninguno.
- Sin archivos, o con una opción desconocida: un mensaje de uso en la salida de errores y código 2.
