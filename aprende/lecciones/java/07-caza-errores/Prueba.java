import java.util.ArrayList;
import java.util.List;

class Prueba {
    public static void main(String[] args) {
        String[] titulos = {"Saoko", "Innuendo", new String("Saoko")};
        Comprueba.igual("contar compara lo que dicen los textos", 2, () -> Ejercicio.contar(titulos, "Saoko"));

        Comprueba.igual("media de {3, 4}", 3.5, () -> Ejercicio.media(new int[] {3, 4}));
        Comprueba.igual("media de un array vacío", 0.0, () -> Ejercicio.media(new int[0]));

        String[] letras = {"a", "b", "c"};
        Comprueba.igual("las 2 últimas", List.of("b", "c"), () -> Ejercicio.ultimas(letras, 2));
        Comprueba.igual("ninguna", List.of(), () -> Ejercicio.ultimas(letras, 0));
        Comprueba.igual("pedir de más las devuelve todas", List.of("a", "b", "c"), () -> Ejercicio.ultimas(letras, 10));

        Comprueba.igual("quitarCortas borra varias seguidas", List.of(200, 300), () -> {
            List<Integer> segundos = new ArrayList<>(List.of(50, 60, 200, 70, 300));
            Ejercicio.quitarCortas(segundos, 180);
            return segundos;
        });
        Comprueba.fin();
    }
}
