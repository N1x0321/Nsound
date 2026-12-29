# Interfaces y excepciones

Una interfaz es un contrato: dice QUÉ se puede hacer, no CÓMO.

```java
interface Figura {
    double area();
}

class Cuadrado implements Figura {
    private final double lado;

    Cuadrado(double lado) {
        this.lado = lado;
    }

    @Override
    public double area() {      // en una interfaz todo es public: aquí hay que escribirlo
        return lado * lado;
    }
}
```

Quien usa una Figura no necesita saber cuál es. Eso es el polimorfismo:

```java
List<Figura> figuras = List.of(new Cuadrado(2), new Circulo(1));
for (Figura f : figuras) {
    total += f.area();          // cada una calcula la suya
}
```

Si mañana creas Triangulo, este bucle no cambia.

## Excepciones: avisar de que algo va mal

```java
if (lado <= 0) {
    throw new IllegalArgumentException("Lado no válido: " + lado);
}
```

«throw» corta el método ahí mismo. Quien lo llamó puede reaccionar:

```java
try {
    new Cuadrado(-1);
} catch (IllegalArgumentException error) {
    System.out.println(error.getMessage());
}
```

- Captura solo lo que sepas resolver. Un catch vacío esconde el problema.
- Para crear la tuya: class MiError extends RuntimeException.

## Tu tarea

Reproducible.java es la interfaz y ya está hecha. Completa los otros archivos:

- Tema(titulo, segundos): titulo() devuelve el título tal cual.
- Podcast(titulo, segundos): titulo() le pone delante "Podcast: ".
- Cola.anadir(r): si r es null, lanza IllegalArgumentException.
- Cola.siguiente(): saca y devuelve el primero que entró. Si no hay, lanza ColaVaciaException con el mensaje "No queda nada por sonar".
- Cola.segundosTotales(): la suma de lo que queda en la cola.
