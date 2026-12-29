class Ejercicio {

    /** 185 → "3:05" */
    static String duracion(int segundos) {
        return String.format("%d:%02d", segundos / 60, segundos % 60);
    }

    /** 90 → 1.5 */
    static double minutos(int segundos) {
        return segundos / 60.0;
    }

    /** true si dura más de 10 minutos */
    static boolean esLarga(int segundos) {
        return segundos > 10 * 60; // una comparación ya es un boolean: no hace falta if
    }
}
