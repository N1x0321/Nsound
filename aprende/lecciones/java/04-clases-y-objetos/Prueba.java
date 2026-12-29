import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.util.Arrays;

class Prueba {
    public static void main(String[] args) {
        Cancion saoko = new Cancion("Saoko", 137);
        Cancion flaca = new Cancion("La Flaca", 245);

        Comprueba.igual("guarda el título", "Saoko", saoko::getTitulo);
        Comprueba.igual("guarda los segundos", 137, saoko::getSegundos);
        Comprueba.igual("empieza sin reproducciones", 0, saoko::getReproducciones);
        Comprueba.igual("reproducir() suma una cada vez", 2, () -> {
            saoko.reproducir();
            saoko.reproducir();
            return saoko.getReproducciones();
        });
        Comprueba.igual("cada canción lleva su propia cuenta", 0, flaca::getReproducciones);
        Comprueba.igual("cada canción tiene su propio título", "Saoko", saoko::getTitulo);
        Comprueba.igual("toString()", "Saoko (2:17)", saoko::toString);
        Comprueba.igual("toString() rellena con ceros", "La Flaca (4:05)", flaca::toString);

        Field[] campos = Cancion.class.getDeclaredFields();
        Comprueba.igual("hay campos y todos son privados", true, () -> campos.length > 0
                && Arrays.stream(campos).allMatch(campo -> Modifier.isPrivate(campo.getModifiers())));
        Comprueba.fin();
    }
}
