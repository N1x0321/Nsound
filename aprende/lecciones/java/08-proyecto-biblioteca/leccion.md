# Proyecto: tu biblioteca de música

Un programa completo: lee un archivo, lo entiende, calcula y enseña el resultado.

```text
$ java Biblioteca.java canciones.txt
4 canciones, 16:37
Daft Punk: One More Time
Queen: Innuendo
Rosalia: Malamente, Saoko
```

## El archivo

Una canción por línea, con el formato título;artista;m:ss. Lo que no encaja se ignora:

- líneas vacías y comentarios que empiezan por #
- líneas que no tienen exactamente tres partes
- duraciones que no tienen la forma m:ss

## Lo que debes escribir en Biblioteca.java

- cargar(archivo): lee el archivo y devuelve la lista de canciones. Quita los espacios sobrantes de cada parte.
- resumen(canciones): "4 canciones, 16:37". Con una sola, "1 canción, 2:17".
- masLarga(canciones): la más larga, dentro de un Optional. Si no hay canciones, Optional.empty().
- titulosPorArtista(canciones): por cada artista, sus títulos. Artistas y títulos en orden alfabético.
- main(args): imprime el resumen y una línea por artista. Sin argumentos, imprime «Uso: java Biblioteca.java <archivo>».

## Piezas nuevas

```java
List<String> lineas = Files.readAllLines(archivo);       // puede lanzar IOException

"3:05".matches("\\d+:[0-5]\\d")                          // true: tiene forma de m:ss
Integer.parseInt("05")                                   // 5

Map<String, List<String>> mapa = new TreeMap<>();        // claves ordenadas
mapa.computeIfAbsent("Queen", k -> new ArrayList<>())    // si no hay lista, la crea
    .add("Innuendo");

Optional<Cancion> larga = canciones.stream()             // Optional: puede haber algo o no
        .max(Comparator.comparingInt(Cancion::segundos));
larga.isPresent();
```

## Cómo atacarlo

Escribe y prueba en este orden: cargar → resumen → masLarga → titulosPorArtista → main.
Las pruebas van en el mismo orden.

## Para ir más allá

- Añade una opción para buscar por título.
- Guarda la biblioteca ordenada en otro archivo con Files.write.
