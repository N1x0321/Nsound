---
name: Nsound
description: Reproductor gratuito de música y vídeo (Windows, Android, iPhone) con el reproductor oficial de YouTube. Interfaz oscura por defecto, con un color de acento que cada estilo cambia.
colors:
  # Base (estilo «Nsound», el predeterminado). Los colores salen de los pinceles de la app; los demás estilos solo cambian fondo y acento.
  bg: "#0b0c10"
  surface: "#14161d"
  text: "#f2f2f4"
  muted: "#a0a0aa"
  accent: "#ff4d62"
  accent-dark: "#d6233f"
  blue: "#3b82f6"
  on-accent: "#ffffff"
  line: "rgba(255, 255, 255, 0.09)"
styles:
  # estilo: [fondo, acento]
  nsound: ["#0b0c10", "#ff4d62"]
  neon: ["#07060d", "#ff2bd6"]
  oceano: ["#05111b", "#2dd4bf"]
  atardecer: ["#130b0d", "#ff8a3d"]
  amoled: ["#000000", "#ff4d62"]
  claro: ["#f4f5f8", "#e11d48"]
  clasico: ["#121214", "#ff6b6b"]
typography:
  family: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
  base-size: "15px"
  line-height: 1.4
radii:
  card: "14px"
  hero: "26px"
  button: "8px"
  chip: "999px"
  player-bar: "22px"
---

# Diseño de Nsound

Estas son las reglas que una IA debe seguir al tocar la interfaz. Los colores y medidas de arriba son los reales de la app (`app/src/css/` y `LS.LOOKS` en `app/src/js/00-core.js`; en Windows, `Themes.cs`).

## Idea general
Un reproductor limpio y oscuro, centrado en la música y las carátulas. La interfaz es **una sola página web compartida** (`app/`) que usan Android, iPhone, el navegador y la demo. **Windows tiene su propia interfaz** (WinUI), con los mismos estilos y colores. Un cambio de diseño en la web no llega a Windows solo.

## Colores
- **Acento por estilo.** Hay 7 estilos fijos más «Automático» (el color sale de la carátula) y, solo en Windows, «Tu color».
- **El texto sobre el acento no es siempre blanco.** Con un acento claro (amarillo, verde claro, turquesa) el texto de los botones debe ser **oscuro**. En Windows esto ya se calcula (`Themes.ReadableOn`): contraste mínimo **4,5** para el texto y **3** del acento sobre el fondo. En la web, usar siempre la variable `--on` y no escribir `#fff` a mano.
- Fondos oscuros, tarjetas un poco más claras (`--surface`, `--surface2`). El estilo «Claro» invierte fondo y texto.
- Nada de colores nuevos sueltos: usar las variables `--bg`, `--surface`, `--text`, `--muted`, `--accent`, `--line`.

## Tipografía
La del sistema (`system-ui`), sin fuentes que descargar. Tamaño base 15 px. Los títulos de sección son gruesos y cortos.

## Componentes
- **Tarjetas** de canción o vídeo: miniatura, título (2 líneas como máximo, con «…») y artista debajo.
- **Banner de novedades** en Inicio: grande, con una diagonal de color y puntos para pasar de uno a otro. Justo debajo van **«Artistas más escuchados»** (círculos con foto) y después **«Éxitos del momento»**.
- **«Reproduciendo»**: carátula grande, barra de progreso y **cinco botones en fila: aleatorio, anterior, reproducir, siguiente, repetir**. Tienen que caber en **360 px de ancho** (separación de 10 px). Aleatorio y repetir se apagan en gris y, activos, toman el color del acento; repetir muestra un «1» cuando repite la canción.
- **Botones principales** (`primary`): color de acento, texto `--on`. Los secundarios y los chips, fondo `--surface2`.
- **Apartados que no deben mostrarse** donde no funcionan: el ecualizador está en mantenimiento en móvil y navegador (solo Windows).

## Reglas
- **Móvil primero.** Zonas táctiles de al menos 44 px. Probar a 360 px y a 390 px de ancho.
- **Accesibilidad:** contraste mínimo 4,5 para el texto normal; todo botón con icono lleva `aria-label`.
- **Iconos propios en SVG** (`app/src/js/00-icons.js`): no usar símbolos de texto como ⏮ o ⏸, porque iOS los dibuja como emojis de colores.
- **Respeta «reducir movimiento»:** las animaciones y el pulso de la pantalla Reproduciendo se apagan solos.
- **Avisos cortos y claros,** sin detalles técnicos dentro de la app. Los motivos largos van a la documentación.
- El vídeo de YouTube **nunca se oculta ni se tapa**: se minimiza o se muestra. No cambiar eso.

## Lo que no se hace
- No añadir colores fuera de los estilos, ni texto blanco a mano sobre un acento claro.
- No dejar un botón fuera de la pantalla en 360 px (ya pasó con aleatorio y repetir).
- No mostrar funciones que no están disponibles en ese sistema sin explicarlo.
