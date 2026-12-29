class Cancion {
    private final String titulo;
    private final int segundos;
    private int reproducciones; // no es final: cambia cada vez que suena

    Cancion(String titulo, int segundos) {
        this.titulo = titulo;
        this.segundos = segundos;
    }

    String getTitulo() {
        return titulo;
    }

    int getSegundos() {
        return segundos;
    }

    int getReproducciones() {
        return reproducciones;
    }

    void reproducir() {
        reproducciones++;
    }

    @Override
    public String toString() {
        return String.format("%s (%d:%02d)", titulo, segundos / 60, segundos % 60);
    }
}
