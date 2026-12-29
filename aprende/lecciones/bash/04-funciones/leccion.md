# Funciones

Una función es una orden que inventas tú. Recibe sus datos en $1, $2… igual que un script.

```bash
saludar() {
  local nombre="$1"       # local: solo existe dentro de la función
  echo "Hola, $nombre"
}

saludar Ana
mensaje=$(saludar Leo)    # $( ) guarda lo que imprime
```

## Dos formas de responder

- Para devolver un TEXTO, usa echo y recógelo con $( ).
- Para responder SÍ o NO, usa return 0 (sí) o return 1 (no) y pregúntalo con if.

```bash
es_mp3() {
  [[ "$1" == *.mp3 ]]     # la última orden decide el código de la función
}

if es_mp3 "tema.mp3"; then echo "Sí"; fi
```

«return» no sirve para devolver textos ni números grandes: solo admite de 0 a 255.

## Herramientas para la tarea

```bash
tiempo="3:05"
echo "${tiempo%%:*}"      # 3    quita desde el primer :
echo "${tiempo##*:}"      # 05   quita hasta el último :
echo $((10#05 + 1))       # 6    10# obliga a leerlo en base diez
printf '%d:%02d\n' 5 7    # 5:07 %02d rellena con ceros
[[ "$tiempo" =~ ^[0-9]+:[0-5][0-9]$ ]] && echo "Tiene forma de m:ss"
```

Cuidado: para Bash un número que empieza por 0 está en octal, y 08 y 09 dan error. Por eso el 10#.

Para recorrer todos los datos recibidos: for x in "$@"; do … done

## Tu tarea

ejercicio.sh recibe duraciones y las suma:

```text
$ bash ejercicio.sh 3:05 2:08
5:13
```

- Completa las funciones es_valida, a_segundos y a_texto.
- Si una duración no tiene la forma m:ss, escribe «Ignoro: X» en la salida de errores y sigue con las demás.
- Sin datos, imprime 0:00.
