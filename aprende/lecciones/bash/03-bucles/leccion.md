# Bucles

«for» recorre una lista. «while» repite mientras una orden vaya bien.

```bash
for archivo in *.mp3; do
  echo "Tengo $archivo"
done

for ((i = 1; i <= 3; i++)); do
  echo "Vuelta $i"
done
```

Las cuentas van dentro de $(( )): total=$((total + 1))

## Leer un archivo línea a línea

Esta es la forma correcta. Apréndetela tal cual:

```bash
while IFS= read -r linea || [[ -n "$linea" ]]; do
  echo "Leo: $linea"
done < lista.txt
```

- IFS= conserva los espacios del principio y del final.
- -r deja las barras \ como están.
- || [[ -n "$linea" ]] salva la última línea si el archivo no acaba en salto de línea.

## La trampa del while con tubería

```bash
total=0
cat lista.txt | while read -r l; do total=$((total + 1)); done
echo "$total"     # 0: detrás de | el bucle corre en otro proceso y sus cambios se pierden
```

Por eso el archivo entra por el final, con «done < archivo».
Dentro de un bucle, «continue» salta a la vuelta siguiente y «break» sale.

## Tu tarea

ejercicio.sh recibe un archivo con una canción por línea. Numéralas y cuenta el total:

```text
1. La Flaca
2. Clandestino
Total: 2
```

Sáltate las líneas vacías y las que empiezan por #.
