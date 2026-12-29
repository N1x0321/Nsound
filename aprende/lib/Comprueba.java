import java.io.FileDescriptor;
import java.io.FileOutputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Objects;
import java.util.concurrent.Callable;

/** Ayudas para las pruebas de Java: un JUnit diminuto, sin instalar nada. */
final class Comprueba {
    interface Accion {
        void ejecutar() throws Exception;
    }

    private static final PrintStream SALIDA =
            new PrintStream(new FileOutputStream(FileDescriptor.out), true, StandardCharsets.UTF_8);
    private static int fallos = 0;

    private Comprueba() {}

    /** Compara el resultado de un método con lo que se espera. */
    static void igual(String que, Object esperado, Callable<?> codigo) {
        try {
            Object obtenido = codigo.call();
            if (Objects.deepEquals(esperado, obtenido)) {
                bien(que);
            } else {
                mal(que, texto(esperado), texto(obtenido));
            }
        } catch (Throwable error) {
            mal(que, texto(esperado), donde(error));
        }
    }

    /** Comprueba que el código lanza justo ese tipo de excepción y devuelve su mensaje. */
    static String lanza(String que, Class<? extends Throwable> tipo, Accion codigo) {
        try {
            codigo.ejecutar();
            mal(que, "una excepción " + tipo.getSimpleName(), "ninguna excepción");
        } catch (Throwable error) {
            if (tipo.isInstance(error)) {
                bien(que);
                return error.getMessage();
            }
            mal(que, "una excepción " + tipo.getSimpleName(), donde(error));
        }
        return null;
    }

    static void fin() {
        System.exit(fallos == 0 ? 0 : 1);
    }

    private static void bien(String que) {
        SALIDA.println("  ✔ " + que);
    }

    private static void mal(String que, String esperado, String obtenido) {
        fallos++;
        SALIDA.println("  ✘ " + que);
        SALIDA.println("      esperaba:  " + esperado);
        SALIDA.println("      ha salido: " + obtenido);
    }

    /** Resume una excepción y señala la línea del ejercicio donde saltó. */
    private static String donde(Throwable error) {
        for (StackTraceElement paso : error.getStackTrace()) {
            String clase = paso.getClassName();
            boolean esTuyo = !clase.contains(".") && !clase.startsWith("Prueba") && !clase.startsWith("Comprueba");
            if (esTuyo) {
                return error + " en " + paso.getFileName() + ":" + paso.getLineNumber();
            }
        }
        return error.toString();
    }

    private static String texto(Object valor) {
        if (valor instanceof String s) {
            return "«" + s + "»";
        }
        if (valor instanceof int[] numeros) {
            return Arrays.toString(numeros);
        }
        if (valor instanceof Object[] varios) {
            return Arrays.deepToString(varios);
        }
        return String.valueOf(valor);
    }
}
