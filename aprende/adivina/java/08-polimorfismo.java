class Adivina {
    static class Audio {
        String nombre() { return "audio"; }
        void sonar() { System.out.println("Suena " + nombre()); }
    }

    static class Podcast extends Audio {
        @Override
        String nombre() { return "podcast"; }
    }

    public static void main(String[] args) {
        Audio a = new Podcast();
        a.sonar();
    }
}
