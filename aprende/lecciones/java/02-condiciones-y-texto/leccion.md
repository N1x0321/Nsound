# Condiciones y texto

```java
if (nota >= 5) {
    return "aprobado";
} else {
    return "suspenso";
}
```

&& es «y», || es «o», ! es «no». Si con el primer lado ya basta, Java no mira el segundo.
Por eso esto es seguro aunque texto sea null:

```java
if (texto != null && texto.length() > 3) { … }
```

## switch para elegir entre valores

```java
String dia = switch (numero) {
    case 6, 7 -> "fin de semana";
    case 1, 2, 3, 4, 5 -> "laborable";
    default -> "no existe";
};                              // ojo al ; del final
```

## Comparar textos

Los String se comparan con equals, NUNCA con ==.
«==» pregunta si son el mismo objeto en memoria. «equals» pregunta si dicen lo mismo.

```java
"Queen".equals(artista)              // true si dicen lo mismo
"queen".equalsIgnoreCase(artista)    // sin distinguir mayúsculas
"  Queen ".strip()                   // "Queen": sin espacios en los extremos
"   ".isBlank()                      // true: vacío o solo espacios
```

## null

null significa «no hay objeto». Llamar a un método sobre null lanza NullPointerException.
Compruébalo siempre antes.

## Tu tarea

- valoracion(estrellas): 1 y 2 "mala", 3 "normal", 4 y 5 "buena". Cualquier otro, "no válida".
- mismoTitulo(a, b): true si dicen lo mismo sin contar mayúsculas ni espacios en los extremos. Si alguno es null, false.
- tituloLimpio(texto): sin espacios en los extremos. Si es null o está en blanco, "Sin título".
