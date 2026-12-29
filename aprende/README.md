# Aprende Java y Bash practicando

Un entrenador para la terminal: lees poco, escribes código y él te lo corrige al momento.
Es independiente de la app Nsound: puedes borrar o mover esta carpeta sin afectarla.

```bash
cd aprende
./aprende.sh
```

Con eso sale el menú. Tu código y tu progreso se guardan en `mi-trabajo/`, solo en tu equipo.

## Qué necesitas

- **Bash**: ya lo tienes en Linux y macOS. En Windows, usa WSL o Git Bash.
- **JDK de Java 17 o posterior**, solo para la parte de Java. Si falta, el programa te dice cómo instalarlo.
- **Un editor**, por ejemplo VS Code.

## Los cuatro métodos

| Método | Orden | Qué entrenas |
|---|---|---|
| **Escribir** hasta que pasen las pruebas | `leer` y `probar` | Resolver problemas tú solo |
| **Predecir** qué imprime un código | `adivina` | Entender lo que hace de verdad, no lo que parece |
| **Cazar errores** en un programa que falla | lección 7 de cada ruta | Leer código ajeno y depurar |
| **Recordar** con tarjetas que vuelven justo a tiempo | `repaso` | Que no se te olvide |

Las tarjetas que aciertas tardan cada vez más en volver: 1, 2, 4, 8 y 16 días. Las que fallas vuelven al día siguiente.

## Una sesión de unos 40 minutos

1. `./aprende.sh repaso`: contesta en voz alta antes de mirar.
2. `./aprende.sh leer`: escribe tú los ejemplos, sin copiar y pegar.
3. Haz el ejercicio y usa `./aprende.sh probar` después de cada cambio pequeño.
4. `./aprende.sh adivina`: cinco códigos para terminar.

Tres reglas que marcan la diferencia:

- **Atáscate un rato** antes de pedir una pista. Si a los 15 minutos sigues igual, usa `./aprende.sh pista`.
- **Compara siempre** con `./aprende.sh solucion` al terminar, aunque te haya salido.
- **Rehaz** a la semana lo que te costó: `./aprende.sh reiniciar bash 4`. Lo que tenías se guarda aparte.

## La ruta

| | Bash | Java |
|---|---|---|
| 1 | Variables y comillas | Tipos y métodos |
| 2 | Condiciones y códigos de salida | Condiciones y texto |
| 3 | Bucles | Bucles y arrays |
| 4 | Funciones | Clases y objetos |
| 5 | Tuberías y texto | Listas, mapas y streams |
| 6 | Scripts robustos y con opciones | Interfaces y excepciones |
| 7 | Caza el error | Caza el error |
| 8 | **Proyecto:** ordena tu música | **Proyecto:** tu biblioteca de música |

Al final, `juntos 1` une las dos: un script de Bash que compila y lanza un programa Java.

Si empiezas de cero, haz primero Bash entero y después Java. Para ir directo a una lección: `./aprende.sh leer java 3`.

## Todas las órdenes

`./aprende.sh ayuda`

## Añadir material

- **Lección**: una carpeta en `lecciones/<ruta>/NN-nombre/` con `leccion.md`, `pistas.txt` (una por línea), `inicio/`, `solucion/` y `prueba.sh` o `Prueba.java`.
- **Tarjeta**: una línea en `tarjetas/*.tsv` con identificador, pregunta y respuesta, separados por tabulador.
- **Adivina**: un `.sh` o `.java` en `adivina/<ruta>/` y su explicación en un `.txt` con el mismo nombre.

Después, `./pruebas/comprobar.sh` revisa que cada solución pase, que cada punto de partida falle y que no falte nada.
