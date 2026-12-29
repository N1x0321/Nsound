class Tema implements Reproducible {
    private final String titulo;
    private final int segundos;

    Tema(String titulo, int segundos) {
        this.titulo = titulo;
        this.segundos = segundos;
    }

    @Override
    public String titulo() {
        return titulo;
    }

    @Override
    public int segundos() {
        return segundos;
    }
}
