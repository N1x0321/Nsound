import java.io.IOException;
import java.nio.file.*;
import java.util.*;

public class Biblioteca {

    record Cancion(String titulo, String artista, int segundos) {}

    static List<Cancion> cargar(Path archivo) throws IOException {
        List<Cancion> canciones = new ArrayList<>();
        for (String linea : Files.readAllLines(archivo)) {
            if (linea.isBlank() || linea.startsWith("#")) {
                continue;
            }
            String[] partes = linea.split(";", -1); // -1: no descarta las partes vacías del final
            if (partes.length != 3 || !partes[2].strip().matches("\\d+:[0-5]\\d")) {
                continue;
            }
            canciones.add(new Cancion(partes[0].strip(), partes[1].strip(), aSegundos(partes[2].strip())));
        }
        return canciones;
    }

    private static int aSegundos(String duracion) {
        String[] partes = duracion.split(":");
        return Integer.parseInt(partes[0]) * 60 + Integer.parseInt(partes[1]);
    }

    static String resumen(List<Cancion> canciones) {
        int total = canciones.stream().mapToInt(Cancion::segundos).sum();
        String nombre = canciones.size() == 1 ? "canción" : "canciones";
        return String.format("%d %s, %d:%02d", canciones.size(), nombre, total / 60, total % 60);
    }

    static Optional<Cancion> masLarga(List<Cancion> canciones) {
        return canciones.stream().max(Comparator.comparingInt(Cancion::segundos));
    }

    static Map<String, List<String>> titulosPorArtista(List<Cancion> canciones) {
        Map<String, List<String>> mapa = new TreeMap<>();
        for (Cancion c : canciones) {
            mapa.computeIfAbsent(c.artista(), k -> new ArrayList<>()).add(c.titulo());
        }
        for (List<String> titulos : mapa.values()) {
            Collections.sort(titulos);
        }
        return mapa;
    }

    public static void main(String[] args) throws IOException {
        if (args.length == 0) {
            System.out.println("Uso: java Biblioteca.java <archivo>");
            return;
        }
        List<Cancion> canciones = cargar(Path.of(args[0]));
        System.out.println(resumen(canciones));
        titulosPorArtista(canciones).forEach(
                (artista, titulos) -> System.out.println(artista + ": " + String.join(", ", titulos)));
    }
}
