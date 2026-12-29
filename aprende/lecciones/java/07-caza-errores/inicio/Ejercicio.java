import java.util.*;

class Ejercicio {

    /** Cuántas veces aparece el título buscado. */
    static int contar(String[] titulos, String buscado) {
        int veces = 0;
        for (String titulo : titulos) {
            if (titulo == buscado) {
                veces++;
            }
        }
        return veces;
    }

    /** La media con decimales. De un array vacío, 0. */
    static double media(int[] segundos) {
        int total = 0;
        for (int s : segundos) {
            total += s;
        }
        return total / segundos.length;
    }

    /** Los últimos títulos, en su orden. Si se piden más de los que hay, todos. */
    static List<String> ultimas(String[] titulos, int cuantas) {
        List<String> resultado = new ArrayList<>();
        for (int i = titulos.length - cuantas; i <= titulos.length; i++) {
            resultado.add(titulos[i]);
        }
        return resultado;
    }

    /** Borra de la lista las que duran menos del mínimo. */
    static void quitarCortas(List<Integer> segundos, int minimo) {
        for (Integer s : segundos) {
            if (s < minimo) {
                segundos.remove(s);
            }
        }
    }
}
