class Prueba {
    public static void main(String[] args) {
        Comprueba.igual("valoracion(1)", "mala", () -> Ejercicio.valoracion(1));
        Comprueba.igual("valoracion(3)", "normal", () -> Ejercicio.valoracion(3));
        Comprueba.igual("valoracion(5)", "buena", () -> Ejercicio.valoracion(5));
        Comprueba.igual("valoracion(0)", "no válida", () -> Ejercicio.valoracion(0));

        String copia = new String("Saoko");
        Comprueba.igual("mismoTitulo con dos objetos distintos", true, () -> Ejercicio.mismoTitulo("Saoko", copia));
        Comprueba.igual("mismoTitulo sin mirar mayúsculas ni espacios", true, () -> Ejercicio.mismoTitulo(" SAOKO ", "saoko"));
        Comprueba.igual("mismoTitulo con títulos distintos", false, () -> Ejercicio.mismoTitulo("Saoko", "Despechá"));
        Comprueba.igual("mismoTitulo(null, null)", false, () -> Ejercicio.mismoTitulo(null, null));
        Comprueba.igual("mismoTitulo(\"Saoko\", null)", false, () -> Ejercicio.mismoTitulo("Saoko", null));

        Comprueba.igual("tituloLimpio quita espacios de los extremos", "La Flaca", () -> Ejercicio.tituloLimpio("  La Flaca "));
        Comprueba.igual("tituloLimpio en blanco", "Sin título", () -> Ejercicio.tituloLimpio("   "));
        Comprueba.igual("tituloLimpio(null)", "Sin título", () -> Ejercicio.tituloLimpio(null));
        Comprueba.fin();
    }
}
