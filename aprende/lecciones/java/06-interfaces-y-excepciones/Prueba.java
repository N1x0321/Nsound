import java.util.List;

class Prueba {
    public static void main(String[] args) {
        Tema tema = new Tema("Saoko", 137);
        Object podcast = new Podcast("Historia del rock", 3600);

        Comprueba.igual("Tema: título y segundos", List.of("Saoko", 137), () -> List.of(tema.titulo(), tema.segundos()));
        Comprueba.igual("Podcast implementa Reproducible", true, () -> podcast instanceof Reproducible);
        if (!(podcast instanceof Reproducible programa)) {
            Comprueba.fin();
            return;
        }
        Comprueba.igual("Podcast: título y segundos", List.of("Podcast: Historia del rock", 3600),
                () -> List.of(programa.titulo(), programa.segundos()));

        Cola cola = new Cola();
        cola.anadir(tema);
        cola.anadir(programa);
        Comprueba.igual("la cola suma los dos tipos", 3737, cola::segundosTotales);
        Comprueba.igual("sale primero el que entró primero", "Saoko", () -> cola.siguiente().titulo());
        Comprueba.igual("al salir, deja de contar", 3600, cola::segundosTotales);
        Comprueba.igual("después sale el segundo", "Podcast: Historia del rock", () -> cola.siguiente().titulo());

        String mensaje = Comprueba.lanza("una cola vacía lanza ColaVaciaException", ColaVaciaException.class, cola::siguiente);
        Comprueba.igual("el mensaje de la excepción", "No queda nada por sonar", () -> mensaje);
        Comprueba.lanza("añadir null lanza IllegalArgumentException", IllegalArgumentException.class, () -> cola.anadir(null));
        Comprueba.fin();
    }
}
