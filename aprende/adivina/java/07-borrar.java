import java.util.*;

class Adivina {
    public static void main(String[] args) {
        List<Integer> n = new ArrayList<>(List.of(5, 1, 2));
        n.remove(1);
        System.out.println(n);
        n.remove(Integer.valueOf(5));
        System.out.println(n);
    }
}
