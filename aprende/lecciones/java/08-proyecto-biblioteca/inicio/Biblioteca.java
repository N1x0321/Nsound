import java.io.IOException;
import java.nio.file.*;
import java.util.*;

public class Biblioteca {

    record Cancion(String titulo, String artista, int segundos) {}

    static List<Cancion> cargar(Path archivo) throws IOException {
        return List.of(); // TODO
    }

    static String resumen(List<Cancion> canciones) {
        return ""; // TODO
    }

    static Optional<Cancion> masLarga(List<Cancion> canciones) {
        return Optional.empty(); // TODO
    }

    static Map<String, List<String>> titulosPorArtista(List<Cancion> canciones) {
        return Map.of(); // TODO
    }

    public static void main(String[] args) throws IOException {
        // TODO
    }
}
