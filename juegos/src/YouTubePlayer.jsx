import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

let api;
function loadApi() {
  api ??= new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve();
    window.onYouTubeIframeAPIReady = resolve;
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => {
      api = undefined;
      s.remove();
      reject(new Error('No se pudo cargar YouTube'));
    };
    document.head.appendChild(s);
  });
  return api;
}

/** Reproductor oficial, siempre visible (lo exigen las normas de YouTube). */
export default forwardRef(function YouTubePlayer({ id, onReady, onState, onError }, ref) {
  const box = useRef(null);
  const player = useRef(null);
  const handlers = useRef({});
  handlers.current = { onReady, onState, onError };

  useImperativeHandle(ref, () => ({
    time: () => player.current?.getCurrentTime?.() ?? 0,
    duration: () => player.current?.getDuration?.() ?? 0,
    play: () => {
      player.current?.unMute?.();
      player.current?.playVideo?.();
    },
    mute: (on) => (on ? player.current?.mute?.() : player.current?.unMute?.()),
    pause: () => player.current?.pauseVideo?.(),
    restart: () => {
      player.current?.seekTo?.(0, true);
      player.current?.playVideo?.();
    },
  }), []);

  useEffect(() => {
    let dead = false;
    loadApi().then(() => {
      if (dead) return;
      const target = document.createElement('div');
      box.current.appendChild(target);
      player.current = new window.YT.Player(target, {
        width: '100%',
        height: '100%',
        videoId: id,
        // Sin barra de avance ni teclado: rebobinar permitiría oír la palabra y contestar
        playerVars: { controls: 0, disablekb: 1, playsinline: 1, rel: 0, origin: window.location.origin },
        events: {
          onReady: (e) => handlers.current.onReady({ ...e.target.getVideoData(), duration: e.target.getDuration() }),
          onStateChange: (e) => handlers.current.onState(e.data),
          onError: () => handlers.current.onError('Ese vídeo no se puede reproducir aquí. Prueba con otro enlace.'),
        },
      });
    }).catch((e) => !dead && handlers.current.onError(e.message));
    return () => {
      dead = true;
      player.current?.destroy?.();
      player.current = null;
      if (box.current) box.current.innerHTML = '';
    };
  }, [id]);

  return <div className="video" ref={box} />;
});
