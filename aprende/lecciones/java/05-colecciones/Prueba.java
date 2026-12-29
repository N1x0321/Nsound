import java.util.List;
import java.util.Map;

class Prueba {
    public static void main(String[] args) {
        List<Ejercicio.Cancion> canciones = List.of(
                new Ejercicio.Cancion("Saoko", "Rosalía", 137),
                new Ejercicio.Cancion("One More Time", "Daft Punk", 320),
                new Ejercicio.Cancion("Malamente", "Rosalía", 150),
                new Ejercicio.Cancion("Innuendo", "Queen", 390));

        Comprueba.igual("artistas sin repetir y ordenados", List.of("Daft Punk", "Queen", "Rosalía"),
                () -> Ejercicio.artistas(canciones));
        Comprueba.igual("artistas de una lista vacía", List.of(), () -> Ejercicio.artistas(List.of()));
        Comprueba.igual("vecesPorArtista", Map.of("Rosalía", 2, "Daft Punk", 1, "Queen", 1),
                () -> Ejercicio.vecesPorArtista(canciones));
        Comprueba.igual("titulosLargos de 320 o más", List.of("One More Time", "Innuendo"),
                () -> Ejercicio.titulosLargos(canciones, 320));
        Comprueba.igual("titulosLargos cuando no hay ninguno", List.of(),
                () -> Ejercicio.titulosLargos(canciones, 9999));
        Comprueba.fin();
    }
}
