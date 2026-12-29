# Bucles y arrays

Un array guarda varios valores del mismo tipo. Su tamaño no cambia nunca.

```java
int[] duraciones = {185, 240, 200};
duraciones[0]                        // 185: se empieza a contar en 0
duraciones.length                    // 3: sin paréntesis
duraciones[duraciones.length - 1]    // 200: el último
String[] nombres = new String[3];    // tres huecos con null
```

## Dos formas de recorrerlo

```java
for (int duracion : duraciones) {               // solo me interesa cada valor
    System.out.println(duracion);
}

for (int i = 0; i < duraciones.length; i++) {   // también necesito la posición
    System.out.println(i + ": " + duraciones[i]);
}
```

La condición es «i < length», no «i <= length». Con <= te pasas de largo y salta ArrayIndexOutOfBoundsException.

## El patrón del acumulador

Casi todos los bucles son iguales: preparas una variable, la actualizas en cada vuelta y la devuelves al final.

```java
int cuantas = 0;
for (int d : duraciones) {
    if (d > 190) {
        cuantas++;
    }
}
return cuantas;
```

## Partir un texto

```java
String[] palabras = "Daft Punk".split(" ");   // {"Daft", "Punk"}
"Daft".charAt(0)                              // 'D' (un char, con comillas simples)
```

## Tu tarea

- suma(numeros): la suma de todos.
- mayor(numeros): el más grande. Si el array está vacío, 0. Ojo: puede haber negativos.
- iniciales("daft punk"): "DP", en mayúsculas.
- alReves(textos): un array NUEVO con el orden invertido, sin cambiar el original.
