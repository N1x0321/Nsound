/** Cuenta las palabras que recibe. Ya está hecho: no hace falta tocarlo. */
public class Contador {
    public static void main(String[] args) {
        if (args.length == 0) {
            System.err.println("Dame algún texto");
            System.exit(3);
        }
        int palabras = 0;
        for (String texto : args) {
            if (!texto.isBlank()) {
                palabras += texto.strip().split("\\s+").length;
            }
        }
        System.out.println("Datos: " + args.length + ", palabras: " + palabras);
    }
}
