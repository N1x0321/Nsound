/* Reproductor unificado: YouTube (reproductor oficial incrustado, controlado por la app) y vídeo/audio HTML5 (catálogo libre). */
var LS = globalThis.LS = globalThis.LS || {};
(function (LS) {
  'use strict';

  const subs = {};
  const on = (evt, fn) => { (subs[evt] = subs[evt] || []).push(fn); };
  const emit = (evt, data) => (subs[evt] || []).forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } });

  let yt = null, ytReady = false, ytLoading = null, pendingId = null, pendingAt = 0, pendingPlay = true;
  let ytId = null;                     // vídeo cargado en el reproductor
  // Audio sin freno (prueba): un segundo reproductor de YouTube carga en silencio la canción que viene y se intercambia al cambiar de pista.
  // Solo con canciones (solo sonido), sin ecualizador y con el ajuste activado; en cualquier otro caso todo va como siempre.
  let yt2 = null, yt2Ready = false, yt2Loading = null;
  let gapless = false, lastAudioOnly = false;
  let standby = null;                  // { id, sawPlay, ready }: la canción cargada y en pausa en el segundo reproductor
  let mode = null;                     // 'yt' | 'html5' | null
  let volume = 80;
  let eq = { gains: new Array(10).fill(0), on: false };
  let eqLevel = false;                 // la página quiere el nivel del sonido (efecto de «Reproduciendo»)
  let eqHooked = false;                // el reproductor actual puede tener el sonido enganchado al ecualizador
  const st = { playing: false, time: 0, duration: 0 };
  const media = () => document.getElementById('html5');

  function setState(p) {
    Object.assign(st, p);
    emit('state', Object.assign({}, st));
  }

  // ---------- YouTube ----------
  function onYtState(e) {
    if (e.target !== yt) { standbyState(e); return; }          // evento del reproductor de reserva
    if (mode !== 'yt') return;
    if (e.data === 0) { setState({ playing: false }); emit('ended'); }
    else setState({ playing: e.data === 1 || e.data === 3 });
  }
  function onYtError(e) {
    if (e.target !== yt) { standby = null; return; }            // la reserva falló (p. ej. no se deja incrustar): se cargará normal
    if (mode === 'yt') emit('error', { code: e.data });
  }

  function ensureYT() {
    if (ytLoading) return ytLoading;
    ytLoading = new Promise((resolve, reject) => {
      const create = () => {
        const vars = { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 };
        if (/^https?:/.test(location.origin)) vars.origin = location.origin;
        yt = new YT.Player('yt', {
          width: '100%', height: '100%', playerVars: vars,
          events: {
            onReady: () => {
              ytReady = true;
              yt.setVolume(volume);
              postEq();
              if (pendingId) {
                const what = { videoId: pendingId, startSeconds: pendingAt };
                if (pendingPlay) yt.loadVideoById(what); else yt.cueVideoById(what);
                pendingId = null; pendingAt = 0; pendingPlay = true;
              }
              resolve();
            },
            onStateChange: onYtState,
            onError: onYtError,
          },
        });
      };
      if (window.YT && window.YT.Player) { create(); return; }
      window.onYouTubeIframeAPIReady = create;
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => { ytLoading = null; reject(new Error('No se pudo cargar el reproductor de YouTube')); };
      document.head.appendChild(s);
    });
    return ytLoading;
  }

  function ytFrame() {
    try { if (yt && typeof yt.getIframe === 'function') { const f = yt.getIframe(); if (f) return f; } } catch (e) { /* aún no creado */ }
    return document.querySelector('iframe#yt') || document.querySelector('#videoLayer iframe');
  }

  // ---------- Audio sin freno: segundo reproductor ----------
  const asStandby = (p, on) => { try { const f = p.getIframe(); if (f) f.classList.toggle('sb', on); } catch (e) { /* sin marco */ } };
  function standbyState(e) {
    if (!standby) return;
    if (!standby.ready && e.data === 1) { standby.sawPlay = true; try { e.target.pauseVideo(); e.target.seekTo(0, true); } catch (x) { /* ya parado */ } }   // arrancó sola: se deja en pausa
    else if (!standby.ready && e.data === 2 && standby.sawPlay) standby.ready = true;                                              // cargada y lista para cambiar
  }
  function ensureYT2() {
    if (yt2Ready) return Promise.resolve();
    if (yt2Loading) return yt2Loading;
    yt2Loading = ensureYT().then(() => new Promise((resolve, reject) => {
      const host = ytFrame();
      if (!host || !host.parentNode || !(window.YT && window.YT.Player)) { reject(new Error('sin reproductor')); return; }
      const slot = document.createElement('div'); slot.id = 'yt2';
      host.parentNode.insertBefore(slot, host.nextSibling);
      const vars = { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 };
      if (/^https?:/.test(location.origin)) vars.origin = location.origin;
      yt2 = new YT.Player('yt2', { width: '100%', height: '100%', playerVars: vars,
        events: { onReady: () => { yt2Ready = true; yt2.setVolume(volume); asStandby(yt2, true); resolve(); }, onStateChange: onYtState, onError: onYtError } });
    })).catch((e) => { yt2Loading = null; throw e; });
    return yt2Loading;
  }
  function cancelStandby() {
    standby = null;
    if (yt2 && yt2Ready) { try { yt2.mute(); yt2.stopVideo(); } catch (e) { /* ya parado */ } }
  }
  // En segundo plano (pantalla bloqueada o fuera de la app) iOS no deja arrancar un vídeo que estaba en pausa: solo sigue el que ya sonaba.
  // Por eso, con la página oculta no se precarga ni se cambia de reproductor: se usa el camino de siempre (loadVideoById en el que suena).
  const pageHidden = () => typeof document !== 'undefined' && !!document.hidden;
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden && standby) cancelStandby(); });
  // ¿Se puede cambiar ya a esta canción, que está cargada en pausa en el otro reproductor?
  const canSwap = (item, audioOnly) => !pageHidden() && LS.gaplessSwap({ on: gapless, audioOnly, isYt: item.src === 'yt', eqOn: eq.on, standbyId: standby && standby.id,
    standbyReady: !!(standby && standby.ready) && ytReady && yt2Ready, itemId: item.id });
  function swapIn() {
    const old = yt;
    try { old.pauseVideo(); old.mute(); } catch (e) { /* ya parado */ }
    yt = yt2; yt2 = old;
    asStandby(yt, false); asStandby(yt2, true);
    standby = null;
    try { yt.seekTo(0, true); yt.unMute(); yt.setVolume(volume); yt.playVideo(); } catch (e) { /* sin sonido: se verá en el estado */ }
    postEq();
  }

  // ---------- Ecualizador (eq.js se inyecta en el marco de YouTube; aquí solo se le envían órdenes) ----------
  function postEq() {
    const f = ytFrame();
    if (!f || !f.contentWindow) return;
    if (eq.on && eq.gains.some((g) => g !== 0)) eqHooked = true;
    f.contentWindow.postMessage({ lsEq: { gains: eq.gains, on: eq.on, level: eqLevel } }, '*');
  }

  // Un vídeo enganchado al ecualizador no se puede soltar: aunque esté apagado, su sonido seguiría pasando por el procesador de audio
  // (que el móvil puede cortar en segundo plano). Al apagarlo se rehace el reproductor por donde iba y queda como si nunca se hubiera usado.
  function releaseEq() {
    eqHooked = false;
    if (!yt || !ytReady) return;
    const resume = mode === 'yt' && ytId ? { id: ytId, at: yt.getCurrentTime() || 0, play: st.playing } : null;
    const old = ytFrame();
    if (!old || !old.parentNode) return;
    const slot = document.createElement('div');
    slot.id = 'yt';
    old.parentNode.insertBefore(slot, old);
    ytReady = false;
    try { yt.destroy(); } catch (e) { /* ya destruido */ }
    if (old.parentNode) old.parentNode.removeChild(old);
    yt = null; ytLoading = null;
    if (!resume) return;                     // se creará cuando se ponga la siguiente canción
    pendingId = resume.id; pendingAt = resume.at; pendingPlay = resume.play;
    ensureYT().catch((e) => emit('error', { code: 'api', message: e.message }));
  }

  window.addEventListener('message', (e) => { if (e.data && e.data.lsEqStatus) emit('eqstatus', e.data.lsEqStatus); });

  function eqStatus() {
    return new Promise((resolve) => {
      const f = ytFrame();
      if (!f || !f.contentWindow) { resolve(null); return; }
      let done = false;
      const finish = (v) => { if (!done) { done = true; resolve(v); } };
      on('eqstatus', finish);
      f.contentWindow.postMessage({ lsEqStatusReq: true }, '*');
      setTimeout(() => finish(null), 900);
    });
  }

  // ---------- HTML5 ----------
  function bindMedia() {
    const m = media();
    m.addEventListener('play', () => mode === 'html5' && setState({ playing: true }));
    m.addEventListener('pause', () => mode === 'html5' && setState({ playing: false }));
    m.addEventListener('ended', () => { if (mode === 'html5') { setState({ playing: false }); emit('ended'); } });
    m.addEventListener('error', () => { if (mode === 'html5') emit('error', { code: 'media' }); });
    m.addEventListener('timeupdate', () => mode === 'html5' && setState({ time: m.currentTime, duration: Number.isFinite(m.duration) ? m.duration : 0 }));
  }

  setInterval(() => {
    if (document.hidden) return;                       // con la app en segundo plano no se actualiza la pantalla
    if (mode !== 'yt' || !ytReady || !yt || typeof yt.getCurrentTime !== 'function') return;
    const t = yt.getCurrentTime(), d = yt.getDuration();
    setState({ time: Number.isFinite(t) ? t : 0, duration: Number.isFinite(d) && d > 0 ? d : st.duration });
  }, 500);

  // ---------- API ----------
  LS.Player = {
    on,
    init() { bindMedia(); },
    state: () => Object.assign({}, st),
    mode: () => mode,

    async load(item, opts) {
      const audioOnly = !!(opts && opts.audioOnly);
      const at = opts && opts.startAt > 0 ? Math.floor(opts.startAt) : 0;   // seguir donde se dejó
      lastAudioOnly = audioOnly;
      st.time = at; st.duration = item.duration || 0; st.playing = true;
      if (item.src === 'yt') {
        const m = media(); m.pause(); m.removeAttribute('src');
        mode = 'yt';
        ytId = item.id;
        setState({});
        if (!at && canSwap(item, audioOnly)) { swapIn(); return; }              // la canción ya estaba cargada: cambio sin esperar
        if (standby) cancelStandby();
        try { await ensureYT(); } catch (e) { emit('error', { code: 'api', message: e.message }); return; }
        // En solo audio se pide la imagen más pequeña (menos decodificación = menos calor y batería)
        // Vídeo: 720p (antes sin indicar, y tras escuchar música podía quedarse en la calidad mínima); solo audio: la más pequeña
        const quality = audioOnly ? 'tiny' : 'hd720';
        if (ytReady) yt.loadVideoById({ videoId: item.id, startSeconds: at, suggestedQuality: quality }); else { pendingId = item.id; pendingAt = at; pendingPlay = true; }
        if (ytReady && typeof yt.setPlaybackQuality === 'function') yt.setPlaybackQuality(quality);
        postEq();
      } else {
        if (yt && ytReady && typeof yt.stopVideo === 'function') yt.stopVideo();
        cancelStandby();
        mode = 'html5';
        const m = media();
        m.src = item.url; m.volume = volume / 100;
        if (at) m.addEventListener('loadedmetadata', () => { try { m.currentTime = at; } catch (e) { /* sin posición */ } }, { once: true });
        setState({});
        m.play().catch((e) => emit('error', { code: 'media', message: e.message }));
      }
    },

    play() { if (mode === 'yt' && ytReady) yt.playVideo(); else if (mode === 'html5') media().play(); },
    pause() { if (mode === 'yt' && ytReady) yt.pauseVideo(); else if (mode === 'html5') media().pause(); },
    toggle() { st.playing ? LS.Player.pause() : LS.Player.play(); },
    seek(t) {
      if (mode === 'yt' && ytReady) yt.seekTo(t, true);
      else if (mode === 'html5') media().currentTime = t;
      setState({ time: t });
    },
    setVolume(v) {
      volume = Math.max(0, Math.min(100, v));
      if (yt && ytReady) yt.setVolume(volume);
      if (yt2 && yt2Ready) yt2.setVolume(volume);
      media().volume = volume / 100;
    },
    // Solo en las apps (en un navegador no se puede entrar en el reproductor de YouTube). eq.js no toca el sonido hasta que hay algo que
    // procesar; apagarlo suelta el reproductor del todo.
    setEq(gains, enabled) {
      eq = { gains: gains.slice(), on: !!enabled && !LS.eqUnavailable() };
      if (eq.on) cancelStandby();                      // con el ecualizador el sonido pasa por el marco activo: sin reproductor de reserva
      if (!eq.on && eqHooked) releaseEq(); else postEq();
    },
    setEqLevel(on) {
      if (eqLevel === !!on) return;
      eqLevel = !!on;
      const f = ytFrame();
      if (f && f.contentWindow) f.contentWindow.postMessage({ lsEqLevel: eqLevel }, '*');
    },
    eqStatus,
    // Audio sin freno (prueba): activar/apagar y pedir que se cargue en silencio la canción que viene.
    setGapless(on) { gapless = !!on; if (!gapless) cancelStandby(); },
    gaplessOn: () => gapless,
    preload(item) {
      if (pageHidden() || !gapless || !item || mode !== 'yt' || !LS.gaplessWanted({ on: gapless, audioOnly: lastAudioOnly, isYt: item.src === 'yt', eqOn: eq.on })) return;
      if (standby && standby.id === item.id) return;
      ensureYT2().then(() => {
        if (!gapless || (standby && standby.id === item.id)) return;
        standby = { id: item.id, sawPlay: false, ready: false };
        yt2.mute();
        yt2.loadVideoById({ videoId: item.id, suggestedQuality: 'tiny' });
      }).catch(() => { standby = null; });
    },
    gaplessState: () => ({ on: gapless, standby: standby ? { id: standby.id, ready: standby.ready } : null }),
  };
})(LS);
if (typeof module !== 'undefined' && module.exports) module.exports = LS;
