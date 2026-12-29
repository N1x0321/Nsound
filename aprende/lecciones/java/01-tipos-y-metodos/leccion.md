# Tipos y métodos

En Java cada variable tiene un tipo, y el compilador vigila que lo respetes.

```java
int segundos = 185;            // números enteros
double nota = 4.5;             // números con decimales
boolean favorita = true;       // true o false
String titulo = "La Flaca";    // texto, siempre con comillas dobles
```

Un método recibe datos y devuelve un resultado:

```java
static int doble(int numero) {   // devuelve un int y recibe un int
    return numero * 2;
}
```

El tipo de delante dice qué devuelve. «void» significa que no devuelve nada.

## La trampa de la división

```java
7 / 2      // 3     entero entre entero da entero: se pierden los decimales
7 % 2      // 1     el resto de la división
7 / 2.0    // 3.5   basta con que uno de los dos tenga decimales
```

## Formar textos

```java
String.format("%d:%02d", 5, 7)   // "5:07"   %02d rellena con ceros hasta 2 cifras
```

## Cómo se ejecuta

Java se compila (javac) y luego se ejecuta (java). Aquí lo hace todo «./aprende.sh probar».
Para experimentar sin crear archivos, abre jshell, escribe Java y sal con /exit.

## Tu tarea

Completa en Ejercicio.java:

- duracion(185) devuelve "3:05".
- minutos(90) devuelve 1.5.
- esLarga(601) devuelve true: una canción es larga si pasa de 10 minutos.
