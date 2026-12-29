import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Optional;

class Prueba {
    public static void main(String[] args) throws Exception {
        Path archivo = Files.createTempFile("biblioteca", ".txt");
        try {
            Files.writeString(archivo, """
                    # comentario
                    Saoko;Rosalia;2:17
                    One More Time;Daft Punk;5:20

                    Malamente; Rosalia ;2:30
                    Innuendo;Queen;6:30
                    esta linea no vale
                    Mal;Medida;5:99
                    Le;Sobran;1:00;partes
                    """);
            probar(archivo);
        } finally {
            Files.delete(archivo);
        }
        Comprueba.fin();
    }

    private static void probar(Path archivo) {
        var saoko = new Biblioteca.Cancion("Saoko", "Rosalia", 137);
        var oneMoreTime = new Biblioteca.Cancion("One More Time", "Daft Punk", 320);
        var malamente = new Biblioteca.Cancion("Malamente", "Rosalia", 150);
        var innuendo = new Biblioteca.Cancion("Innuendo", "Queen", 390);
        var todas = List.of(saoko, oneMoreTime, malamente, innuendo);

        Comprueba.igual("cargar lee las buenas e ignora el resto", todas, () -> Biblioteca.cargar(archivo));
        Comprueba.igual("resumen de varias", "4 canciones, 16:37", () -> Biblioteca.resumen(todas));
        Comprueba.igual("resumen de una sola", "1 canción, 2:17", () -> Biblioteca.resumen(List.of(saoko)));
        Comprueba.igual("resumen sin canciones", "0 canciones, 0:00", () -> Biblioteca.resumen(List.of()));
        Comprueba.igual("masLarga", Optional.of(innuendo), () -> Biblioteca.masLarga(todas));
        Comprueba.igual("masLarga sin canciones", Optional.empty(), () -> Biblioteca.masLarga(List.of()));
        Comprueba.igual("titulosPorArtista agrupa y ordena los títulos",
                Map.of("Rosalia", List.of("Malamente", "Saoko"), "Daft Punk", List.of("One More Time"), "Queen", List.of("Innuendo")),
                () -> Biblioteca.titulosPorArtista(todas));
        Comprueba.igual("titulosPorArtista ordena los artistas", List.of("Daft Punk", "Queen", "Rosalia"),
                () -> List.copyOf(Biblioteca.titulosPorArtista(todas).keySet()));
        Comprueba.igual("main imprime el informe",
                List.of("4 canciones, 16:37", "Daft Punk: One More Time", "Queen: Innuendo", "Rosalia: Malamente, Saoko"),
                () -> salidaDeMain(archivo.toString()));
        Comprueba.igual("main sin argumentos explica el uso", List.of("Uso: java Biblioteca.java <archivo>"),
                () -> salidaDeMain());
    }

    /** Ejecuta main y recoge lo que imprime. */
    private static List<String> salidaDeMain(String... args) throws Exception {
        PrintStream original = System.out;
        ByteArrayOutputStream capturado = new ByteArrayOutputStream();
        System.setOut(new PrintStream(capturado, true, StandardCharsets.UTF_8));
        try {
            Biblioteca.main(args);
        } finally {
            System.setOut(original);
        }
        return capturado.toString(StandardCharsets.UTF_8).lines().toList();
    }
}
