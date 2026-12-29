# Clases y objetos

Una clase es el molde. Un objeto es cada cosa que fabricas con él.

```java
class Contador {
    private final String nombre;    // final: no cambia después de crearse
    private int veces;              // un int sin valor empieza en 0

    Contador(String nombre) {       // constructor: se llama igual que la clase
        this.nombre = nombre;       // this.nombre es el campo; nombre, el dato recibido
    }

    void sumar() {
        veces++;
    }

    int getVeces() {
        return veces;
    }
}
```

```java
Contador visitas = new Contador("visitas");
visitas.sumar();
visitas.getVeces();    // 1
```

## Por qué «private»

Si los campos son privados, nadie de fuera puede poner veces en -50.
El objeto cuida sus datos y solo ofrece las acciones que tienen sentido.

## static o no

- Sin static: el método pertenece a cada objeto y usa sus campos. Se llama con objeto.metodo().
- Con static: pertenece a la clase y no tiene «this». Se llama con Clase.metodo().

## toString

Es el texto que sale al imprimir un objeto. Sin él verías algo como Contador@1b6d3586.
@Override pide al compilador que compruebe que de verdad estás sustituyendo un método que ya existía.

```java
@Override
public String toString() {
    return nombre + ": " + veces;
}
```

## Tu tarea

Escribe la clase Cancion:

- Se crea con new Cancion("Saoko", 137). Guarda título y segundos en campos privados.
- getTitulo(), getSegundos() y getReproducciones(), que empieza en 0.
- reproducir() suma una reproducción.
- toString() devuelve "Saoko (2:17)".
