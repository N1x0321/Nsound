# Condiciones y códigos de salida

Cada orden termina con un número: 0 si fue bien y cualquier otro si falló.
«if» no pregunta por verdadero o falso: ejecuta una orden y mira ese número.

```bash
if grep -q "Queen" lista.txt; then
  echo "Hay Queen"
fi

grep -q "Queen" lista.txt
echo $?                   # 0 si estaba, 1 si no, 2 si no pudo leer el archivo
```

Para comparar se usa [[ … ]], con espacios por dentro:

```bash
if [[ $# -eq 0 ]]; then echo "No me has dado nada"; fi    # $# = cuántos datos
if [[ -z "$texto" ]]; then echo "Texto vacío"; fi
if [[ "$a" == "$b" ]]; then echo "Iguales"; fi
```

- Archivos: -e existe, -f es un archivo, -d es una carpeta, -s existe y no está vacío.
- Números: -eq igual, -ne distinto, -lt menor, -gt mayor.
- Con «elif» y «else» encadenas casos. Gana el primero que se cumple.

## Terminar bien

«exit 1» acaba el script avisando de que algo falló.
Los errores se escriben en otra salida, la de errores: echo "Falta algo" >&2

## Tu tarea

ejercicio.sh recibe una ruta y dice qué es:

- Una carpeta: imprime «carpeta».
- Un archivo sin contenido: «vacío».
- Un archivo con contenido: «archivo».
- No existe: «no existe», y termina con código 1.
- No le han dado nada: escribe «Uso: ejercicio.sh <ruta>» en la salida de errores y termina con código 2.
