# Listas, mapas y streams

Un array no puede crecer. Una colección, sí.

```java
import java.util.*;

List<String> titulos = new ArrayList<>();
titulos.add("Saoko");
titulos.get(0);          // "Saoko"
titulos.size();          // 1

Map<String, Integer> escuchas = new HashMap<>();     // clave → valor
escuchas.put("Queen", 3);
escuchas.get("Queen");                               // 3
escuchas.getOrDefault("Muse", 0);                    // 0: no está, así que el valor por defecto
```

- List guarda el orden y permite repetidos.
- Set no permite repetidos.
- Map asocia cada clave con un valor.
- TreeSet y TreeMap, además, lo mantienen ordenado.

Dentro de < > van objetos, no tipos básicos: Integer en vez de int.

## Contar con un mapa

```java
for (String artista : artistas) {
    escuchas.put(artista, escuchas.getOrDefault(artista, 0) + 1);
}
```

## record: una clase de datos en una línea

```java
record Cancion(String titulo, String artista, int segundos) {}

Cancion c = new Cancion("Saoko", "Rosalía", 137);
c.titulo();              // sin «get»
```

Trae hechos el constructor, equals y toString, y no se puede modificar.

## Streams: una tubería, como en Bash

```java
List<String> cortas = canciones.stream()
        .filter(c -> c.segundos() < 180)     // quédate con las que cumplen
        .map(c -> c.titulo())                // de cada canción, su título
        .sorted()
        .toList();
```

«c -> …» es una lambda: una función sin nombre que recibe c.

## Tu tarea

- artistas(canciones): los artistas sin repetir y en orden alfabético.
- vecesPorArtista(canciones): cuántas canciones hay de cada artista.
- titulosLargos(canciones, minimo): los títulos que duran al menos «minimo» segundos, en el orden original.
