# Caza el error

El código compila, pero hace lo que no debe. Los cuatro fallos son de los más repetidos en Java.

## Leer una excepción

```text
Exception in thread "main" java.lang.ArrayIndexOutOfBoundsException: Index 3 out of bounds for length 3
    at Ejercicio.mayor(Ejercicio.java:12)
    at Prueba.main(Prueba.java:8)
```

1. Qué pasó: pedí la posición 3 en un array de 3, y la última es la 2.
2. Dónde: la primera línea «at» que sea código TUYO. Aquí, la 12 de Ejercicio.java.
3. Quién lo llamó: las líneas siguientes.

## El método

1. Reproduce el fallo con el ejemplo más pequeño.
2. Escribe qué crees que pasa ANTES de tocar nada.
3. Cambia UNA sola cosa y vuelve a probar.
4. Cuando funcione, explica en voz alta por qué fallaba.

Imprimir valores intermedios con System.out.println es un método perfectamente válido.

## Tu tarea

Cada método de Ejercicio.java tiene un error. El comentario de encima dice lo que debería hacer:

- contar(titulos, buscado): cuántas veces aparece.
- media(segundos): la media, con decimales. De un array vacío, 0.
- ultimas(titulos, cuantas): los últimos títulos. Si pides más de los que hay, todos.
- quitarCortas(segundos, minimo): borra de la propia lista las que duran menos del mínimo.
