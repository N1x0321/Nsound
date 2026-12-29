import java.util.ArrayList;
import java.util.List;

class Cola {
    private final List<Reproducible> pendientes = new ArrayList<>();

    void anadir(Reproducible elemento) {
        if (elemento == null) {
            throw new IllegalArgumentException("No se puede añadir null a la cola");
        }
        pendientes.add(elemento);
    }

    Reproducible siguiente() {
        if (pendientes.isEmpty()) {
            throw new ColaVaciaException();
        }
        return pendientes.remove(0); // remove saca el elemento y además lo devuelve
    }

    int segundosTotales() {
        int total = 0;
        for (Reproducible elemento : pendientes) {
            total += elemento.segundos(); // da igual si es Tema o Podcast
        }
        return total;
    }
}
