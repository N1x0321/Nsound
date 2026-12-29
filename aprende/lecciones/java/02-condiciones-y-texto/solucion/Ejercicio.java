class Ejercicio {

    static String valoracion(int estrellas) {
        return switch (estrellas) {
            case 1, 2 -> "mala";
            case 3 -> "normal";
            case 4, 5 -> "buena";
            default -> "no válida";
        };
    }

    static boolean mismoTitulo(String a, String b) {
        if (a == null || b == null) {
            return false;
        }
        return a.strip().equalsIgnoreCase(b.strip());
    }

    static String tituloLimpio(String texto) {
        if (texto == null || texto.isBlank()) { // null primero: si no, isBlank fallaría
            return "Sin título";
        }
        return texto.strip();
    }
}
