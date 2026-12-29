import java.util.*;

class Ejercicio {

    record Cancion(String titulo, String artista, int segundos) {}

    static List<String> artistas(List<Cancion> canciones) {
        return canciones.stream()
                .map(c -> c.artista())
                .distinct()
                .sorted()
                .toList();
    }

    static Map<String, Integer> vecesPorArtista(List<Cancion> canciones) {
        Map<String, Integer> veces = new HashMap<>();
        for (Cancion c : canciones) {
            veces.put(c.artista(), veces.getOrDefault(c.artista(), 0) + 1);
        }
        return veces;
    }

    static List<String> titulosLargos(List<Cancion> canciones, int minimo) {
        return canciones.stream()
                .filter(c -> c.segundos() >= minimo)
                .map(c -> c.titulo())
                .toList();
    }
}
