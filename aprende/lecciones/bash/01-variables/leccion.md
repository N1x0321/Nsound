# Variables y comillas

Un script es un archivo de texto con órdenes. La primera línea dice quién lo ejecuta.

```bash
#!/usr/bin/env bash
cancion="La Flaca"        # sin espacios alrededor del =
echo "Suena $cancion"     # Suena La Flaca
echo 'Suena $cancion'     # Suena $cancion   (las simples no sustituyen nada)
echo "${#cancion}"        # 8                (cuántos caracteres tiene)
```

Lo que escribes detrás del nombre del script llega en $1, $2, $3…
Si falta un dato, puedes poner uno por defecto:

```bash
nombre="${1:-mundo}"      # $1 o, si no hay o está vacío, «mundo»
```

## La regla de oro

Escribe SIEMPRE las variables entre comillas dobles: "$variable".
Sin comillas, Bash parte el texto por los espacios y convierte los * en nombres de archivos.

## Tu tarea

Haz que ejercicio.sh reciba un nombre y una canción e imprima tres líneas:

```text
$ bash ejercicio.sh Ana "La Flaca"
Hola, Ana
Suena: La Flaca
Letras: 8
```

- Si falta el nombre, usa «mundo». Si falta la canción, usa «silencio».
- «Letras» es la longitud de la canción, contando los espacios.
