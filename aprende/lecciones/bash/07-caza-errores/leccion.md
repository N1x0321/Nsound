# Caza el error

Leer y arreglar código ajeno enseña tanto como escribirlo. Aquí el programa ya está hecho, pero falla.

## Tus herramientas

```bash
bash -n script.sh        # revisa la sintaxis sin ejecutar nada
bash -x script.sh        # enseña cada orden ya sustituida, justo antes de ejecutarla
shellcheck script.sh     # detecta los fallos típicos (hay que instalarlo)
```

También puedes meter en medio: declare -p variable >&2   (enseña su valor exacto)

## El método

1. Reproduce el fallo con el ejemplo más pequeño que puedas.
2. Escribe qué crees que pasa ANTES de tocar nada.
3. Cambia UNA sola cosa y vuelve a probar.
4. Cuando funcione, di en voz alta por qué fallaba.

## Tu tarea

ejercicio.sh debería cambiar los espacios por guiones bajos en los .mp3 de una carpeta, y decir cuántos ha cambiado:

```text
$ bash ejercicio.sh "mi musica"
Cambiados: 2
```

Si no hay nada que cambiar, imprime «Nada que cambiar».
Tiene cuatro errores. Todos salen en lecciones anteriores, menos uno.

Haz las pruebas a mano en una carpeta de mentira, no en la de tu música.
