# Tuberías y texto

La barra | conecta órdenes: lo que imprime una entra en la siguiente.
Cada pieza hace una sola cosa, y juntas resuelven problemas enormes.

```bash
cut -d ';' -f 1      # se queda con la columna 1, separando por ;
grep "Queen"         # solo las líneas que contienen Queen  (-v: las que no)
sort                 # ordena  (-n números, -r al revés)
uniq -c              # junta líneas SEGUIDAS iguales y las cuenta
head -n 3            # las 3 primeras
tail -n +2           # desde la línea 2 (se salta la cabecera)
tr 'a-z' 'A-Z'       # cambia unos caracteres por otros
wc -l                # cuenta líneas
```

## El ranking, un clásico

```bash
sort nombres.txt | uniq -c | sort -rn | head -n 3
```

Hace falta ordenar antes de uniq, porque solo junta líneas que están seguidas.

## Construir una tubería sin perderse

Ejecuta la primera orden y mira el resultado. Añade la segunda y vuelve a mirar.
Nunca escribas la tubería entera de golpe.

## Ordenar por varias columnas

«sort -k1,1nr -k2» ordena por la columna 1 como número y de mayor a menor. Si empatan, por el resto en orden alfabético.

## Tu tarea

escuchas.csv tiene una cabecera y tres columnas: artista;cancion;minutos.
ejercicio.sh recibe ese archivo e imprime los 3 artistas más escuchados:

```text
4 Rosalia
3 Daft Punk
2 Aitana
```

- Si empatan, por orden alfabético.
- Cada línea empieza por el número, sin espacios delante (uniq -c los añade: quítalos).

Prueba con: bash ejercicio.sh escuchas.csv
