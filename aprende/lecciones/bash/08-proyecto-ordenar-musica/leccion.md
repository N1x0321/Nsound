# Proyecto: ordena tu música

Junta todo lo anterior en una herramienta que puedes usar de verdad.

ejercicio.sh recibe una carpeta con archivos llamados «Artista - Título.ext» y crea una carpeta por artista:

```text
Queen - Radio Ga Ga.mp3    →    Queen/Radio Ga Ga.mp3
```

## Lo que debe hacer

- Imprimir una línea por archivo movido: «Queen - Radio Ga Ga.mp3 -> Queen/Radio Ga Ga.mp3».
- Si el nombre no tiene « - », dejarlo donde está e imprimir «Sin ordenar: X».
- NUNCA pisar un archivo: si el destino ya existe, no moverlo e imprimir «Ya existe: Queen/Radio Ga Ga.mp3».
- Ignorar las subcarpetas.
- Terminar siempre con «Movidos: N».
- Con -n, imprimir exactamente lo mismo, pero sin mover ni crear nada.
- Si no se da carpeta: mensaje de uso en la salida de errores y código 2.
- Si la carpeta no existe: «Error: no existe X» en la salida de errores y código 1.

## Una pieza nueva

```bash
nombre="Jay-Z - Empire - Live.mp3"
echo "${nombre%% - *}"     # Jay-Z               quita desde el primer « - »
echo "${nombre#* - }"      # Empire - Live.mp3   quita hasta el primer « - »
```

## Cómo atacarlo

Hazlo por partes y prueba después de cada una:
opciones y errores → recorrer archivos → separar artista y título → modo -n → mover → no pisar.

## Para ir más allá

- Añade -d para ordenar en otra carpeta.
- Añade -u para deshacer lo último, guardando un registro de los cambios.
