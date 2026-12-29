import java.util.*;

class Ejercicio {

    record Cancion(String titulo, String artista, int segundos) {}

    static List<String> artistas(List<Cancion> canciones) {
        return List.of(); // TODO
    }

    static Map<String, Integer> vecesPorArtista(List<Cancion> canciones) {
        Map<String, Integer> veces = new HashMap<>();
        // TODO
        return veces;
    }

    static List<String> titulosLargos(List<Cancion> canciones, int minimo) {
        return List.of(); // TODO
    }
}
