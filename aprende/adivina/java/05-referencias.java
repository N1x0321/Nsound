class Adivina {
    public static void main(String[] args) {
        int[] a = {1, 2, 3};
        int[] b = a;
        b[0] = 9;
        System.out.println(a[0]);
        int x = 1;
        int y = x;
        y = 9;
        System.out.println(x);
    }
}
