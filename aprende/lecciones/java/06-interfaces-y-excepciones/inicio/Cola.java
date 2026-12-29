import java.util.ArrayList;
import java.util.List;

class Cola {
    private final List<Reproducible> pendientes = new ArrayList<>();

    void anadir(Reproducible elemento) {
        // TODO: rechaza null
        pendientes.add(elemento);
    }

    Reproducible siguiente() {
        // TODO: ¿y si está vacía?
        return pendientes.get(0); // TODO: además de mirarlo, hay que sacarlo
    }

    int segundosTotales() {
        return 0; // TODO
    }
}
