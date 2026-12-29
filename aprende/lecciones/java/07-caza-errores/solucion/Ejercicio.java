import java.util.*;

class Ejercicio {

    /** Cuántas veces aparece el título buscado. */
    static int contar(String[] titulos, String buscado) {
        int veces = 0;
        for (String titulo : titulos) {
            if (titulo.equals(buscado)) { // == miraba si eran el mismo objeto
                veces++;
            }
        }
        return veces;
    }

    /** La media con decimales. De un array vacío, 0. */
    static double media(int[] segundos) {
        if (segundos.length == 0) { // sin esto, se dividía entre 0
            return 0;
        }
        int total = 0;
        for (int s : segundos) {
            total += s;
        }
        return (double) total / segundos.length; // int entre int perdía los decimales
    }

    /** Los últimos títulos, en su orden. Si se piden más de los que hay, todos. */
    static List<String> ultimas(String[] titulos, int cuantas) {
        List<String> resultado = new ArrayList<>();
        int inicio = Math.max(0, titulos.length - cuantas); // podía salir negativo
        for (int i = inicio; i < titulos.length; i++) { // con <= se pasaba de largo
            resultado.add(titulos[i]);
        }
        return resultado;
    }

    /** Borra de la lista las que duran menos del mínimo. */
    static void quitarCortas(List<Integer> segundos, int minimo) {
        segundos.removeIf(s -> s < minimo); // no se puede borrar de una lista mientras un for-each la recorre
    }
}
