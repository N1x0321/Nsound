class ColaVaciaException extends RuntimeException {
    ColaVaciaException() {
        super("No queda nada por sonar");
    }
}
