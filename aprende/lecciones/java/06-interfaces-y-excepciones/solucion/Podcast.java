class Podcast implements Reproducible {
    private final String titulo;
    private final int segundos;

    Podcast(String titulo, int segundos) {
        this.titulo = titulo;
        this.segundos = segundos;
    }

    @Override
    public String titulo() {
        return "Podcast: " + titulo;
    }

    @Override
    public int segundos() {
        return segundos;
    }
}
