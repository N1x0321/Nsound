class Prueba {
    public static void main(String[] args) {
        Comprueba.igual("duracion(185)", "3:05", () -> Ejercicio.duracion(185));
        Comprueba.igual("duracion(59) empieza por 0", "0:59", () -> Ejercicio.duracion(59));
        Comprueba.igual("duracion(600)", "10:00", () -> Ejercicio.duracion(600));
        Comprueba.igual("minutos(90) conserva los decimales", 1.5, () -> Ejercicio.minutos(90));
        Comprueba.igual("minutos(0)", 0.0, () -> Ejercicio.minutos(0));
        Comprueba.igual("esLarga(601)", true, () -> Ejercicio.esLarga(601));
        Comprueba.igual("esLarga(600): 10 minutos justos no es larga", false, () -> Ejercicio.esLarga(600));
        Comprueba.fin();
    }
}
