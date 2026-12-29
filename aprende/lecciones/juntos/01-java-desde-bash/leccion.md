# Lanza un programa Java desde Bash

Así funcionan por dentro Maven, Gradle y muchas aplicaciones: un script prepara todo y arranca Java.
Haz antes la ruta de Bash hasta la lección 6 y la de Java hasta la 3.

## Compilar y ejecutar a mano

```bash
javac -d clases Contador.java           # compila y deja los .class en la carpeta clases
java -cp clases Contador "hola mundo"   # -cp dice dónde buscar las clases
```

## Encontrar tus propios archivos

El script puede lanzarse desde cualquier carpeta. Esta línea averigua dónde vive él:

```bash
aqui=$(cd "$(dirname "$0")" && pwd)
```

## Compilar solo si hace falta

```bash
if [[ ! -e "$destino" || "$origen" -nt "$destino" ]]; then    # -nt: más nuevo que
  echo "Hay que compilar"
fi
```

## Pasarlo todo tal cual

- "$@" entrega todos los datos recibidos, cada uno en su sitio y con sus espacios.
- «exec orden» sustituye el script por esa orden. Así, su código de salida es el del script.

## Tu tarea

Contador.java ya está hecho: cuenta las palabras que recibe y, sin datos, termina con código 3.
Escribe ejercicio.sh para que:

- Funcione desde cualquier carpeta, aunque la ruta tenga espacios.
- Compile en una carpeta «clases» situada junto al script, y solo si falta la clase o si Contador.java es más nuevo.
- Pase a Java todos los datos recibidos y termine con el mismo código que Java.
