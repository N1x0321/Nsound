# Pantallas de la app para la guía 3D

Las pantallas de Nsound que enseña `site/guia/` salen de la propia app: se abre `app/dist/index.html` con canciones **inventadas** y se fotografía.
Cuando cambie la interfaz:

```
cd tools/guia && npm install && npm run pantallas
```

- iPhone, Android y Mac: es la interfaz de `app/` a la medida de cada pantalla.
- Windows: la app es nativa (WinUI) y no se puede abrir aquí. `windows.html` es una réplica de `MainWindow.xaml`: si cambia allí, cámbiala aquí.
- Sale todo en `site/guia/app/`: las imágenes y `zonas.js`, que dice dónde está cada botón.
- Hace falta Playwright con Chromium (`npm install --no-save playwright && npx playwright install chromium` si no lo tienes).
- Las portadas son recortes de los fondos de Nsound. No pongas canciones, artistas ni portadas reales: esta web es pública.
