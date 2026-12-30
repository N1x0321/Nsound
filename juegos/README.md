# Atrapa la letra (prototipo)

Juego para móvil: suena una canción de YouTube y falta una palabra de la letra sincronizada (de [LRCLIB](https://lrclib.net)).

Las canciones del menú salen de YouTube Music: `node scripts/ytmusic.mjs` (también al publicar).

```bash
npm install
npm run dev    # en el PC
npm test
```

Está publicado en https://n1x0321.github.io/Nsound/juegos/ (se actualiza solo al llegar cambios a `main`).

## Publicar en Vercel (opcional)

1. En vercel.com: **Add New → Project** y elige el repositorio `Nsound`.
2. En **Root Directory**, elige `juegos`. Vercel detecta Vite solo.
3. **Deploy**. Cada `git push` a una rama crea una versión de prueba.
