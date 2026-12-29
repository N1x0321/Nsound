class Prueba {
    public static void main(String[] args) {
        Comprueba.igual("suma de {185, 240, 200}", 625, () -> Ejercicio.suma(new int[] {185, 240, 200}));
        Comprueba.igual("suma de un array vacío", 0, () -> Ejercicio.suma(new int[0]));
        Comprueba.igual("mayor de {3, 9, 4}", 9, () -> Ejercicio.mayor(new int[] {3, 9, 4}));
        Comprueba.igual("mayor cuando todos son negativos", -2, () -> Ejercicio.mayor(new int[] {-5, -2, -9}));
        Comprueba.igual("mayor de un array vacío", 0, () -> Ejercicio.mayor(new int[0]));
        Comprueba.igual("iniciales(\"daft punk\")", "DP", () -> Ejercicio.iniciales("daft punk"));
        Comprueba.igual("iniciales(\"Queen\")", "Q", () -> Ejercicio.iniciales("Queen"));

        String[] original = {"a", "b", "c"};
        Comprueba.igual("alReves de {a, b, c}", new String[] {"c", "b", "a"}, () -> Ejercicio.alReves(original));
        Comprueba.igual("alReves no cambia el original", new String[] {"a", "b", "c"}, () -> original);
        Comprueba.fin();
    }
}
