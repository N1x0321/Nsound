class Ejercicio {

    static int suma(int[] numeros) {
        int total = 0;
        for (int numero : numeros) {
            total += numero;
        }
        return total;
    }

    static int mayor(int[] numeros) {
        if (numeros.length == 0) {
            return 0;
        }
        int mayor = numeros[0]; // no 0: si todos son negativos, 0 ganaría sin estar
        for (int numero : numeros) {
            if (numero > mayor) {
                mayor = numero;
            }
        }
        return mayor;
    }

    static String iniciales(String nombre) {
        String resultado = "";
        for (String palabra : nombre.split(" ")) {
            resultado += palabra.charAt(0);
        }
        return resultado.toUpperCase();
    }

    static String[] alReves(String[] textos) {
        String[] resultado = new String[textos.length];
        for (int i = 0; i < textos.length; i++) {
            resultado[i] = textos[textos.length - 1 - i];
        }
        return resultado;
    }
}
