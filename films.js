// =====================================================================
// Timer traction — films (intro et victoire de boss, ouverture du mode spatial, grands moments)
// window.TTFilms. Facultatif : sans ce fichier, ou si une vidéo manque, l'appli marche comme avant.
//
// Une vidéo de films/ (décor, musique) + des éléments ajoutés en direct par-dessus : planète, noms,
// chiffres. Leur place (en % de l'image) et leur moment (en s) suivent films/src/scenes.py.
// =====================================================================
(() => {
  'use strict';

  const LOAD_MAX = 2500; // au-delà, on renonce au film : ne jamais faire attendre
  // parts : { slot: contenu attendu, at / until: secondes, x / y / size: % de la largeur ou de la hauteur }
  const FILMS = {
    arrivee: { end: 4.5, parts: [
      { slot: 'planet', at: 1.93, x: 50, y: 38.9, size: 32.7, pop: true },
      { slot: 'title', at: 2.8, y: 77.5, size: 9.5 },
      { slot: 'sub', at: 3.05, y: 89, size: 3.6, tone: 'danger' }] },
    victoire: { end: 5, parts: [
      { slot: 'planet', at: 0, until: 1.5, x: 69.27, y: 50, size: 33.5 },
      { slot: 'planet', at: 1.56, x: 50, y: 36.1, size: 33.5 },
      { slot: 'kicker', at: 2.3, y: 68.5, size: 4.2, tone: 'gold' },
      { slot: 'title', at: 2.5, y: 80.5, size: 9.5 },
      { slot: 'sub', at: 2.8, y: 92.5, size: 3.2, tone: 'go' }] },
    ouverture: { end: 15, parts: [] },
    seances: { end: 4.5, parts: [
      { slot: 'title', at: 1.95, y: 69, size: 20, tone: 'gold' },
      { slot: 'sub', at: 2.25, y: 90, size: 6 }] },
    flamme: { end: 4.5, parts: [
      { slot: 'title', at: 1.8, y: 58, size: 12, tone: 'ink' },
      { slot: 'sub', at: 2.25, y: 92.5, size: 5.4 }] },
    etoiles: { end: 4.5, parts: [
      { slot: 'title', at: 1.75, y: 71, size: 8 },
      { slot: 'sub', at: 2.25, y: 85, size: 4.6, tone: 'gold' }] },
  };

  let TT = null;
  let running = 0;           // films demandés et pas encore finis (chargement compris)
  let chain = Promise.resolve();
  let cached = null;         // { id, video } : prochain film probable, chargé d'avance

  const reduced = () => !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const enabled = () => !!TT && TT.store.get('tt.ui', {}).films !== false;
  const allowed = () => enabled() && !reduced() && typeof HTMLDialogElement === 'function';
  function setEnabled(on) {
    TT.store.set('tt.ui', { ...TT.store.get('tt.ui', {}), films: on });
  }

  function load(id) {
    const video = document.createElement('video');
    video.playsInline = true;
    video.preload = 'auto';
    video.volume = .7;
    video.src = `films/${id}.mp4`;
    return video;
  }
  // Charge d'avance (écran d'un combat) pour que le film parte tout de suite
  function prepare(id) {
    if (!allowed() || !FILMS[id] || cached?.id === id) return;
    cached = { id, video: load(id) };
  }
  const ready = video => new Promise(done => {
    if (video.error) return done(false);
    if (video.readyState >= 3) return done(true);
    const timer = setTimeout(() => done(false), LOAD_MAX);
    const end = ok => () => { clearTimeout(timer); done(ok); };
    video.addEventListener('canplay', end(true), { once: true });
    video.addEventListener('error', end(false), { once: true });
  });

  function partHtml(p, data) {
    const value = data[p.slot];
    if (!value) return '';
    const place = `left:${p.x ?? 50}%;top:${p.y}%;`;
    return p.slot === 'planet'
      ? `<div class="film-part film-planet${p.pop ? ' pop' : ''}" style="${place}width:${p.size}%">${value}</div>` // SVG de game-art.js
      : `<div class="film-part film-text ${p.tone || ''}" style="${place}--size:${p.size}">${TT.escapeHtml(value)}</div>`;
  }

  // Un long nom rétrécit pour tenir sur une ligne
  function fit(stage) {
    for (const el of stage.querySelectorAll('.film-text')) {
      const max = stage.clientWidth * .92;
      if (el.scrollWidth > max) el.style.setProperty('--size', parseFloat(el.style.getPropertyValue('--size')) * max / el.scrollWidth);
    }
  }

  async function show(id, data) {
    const film = FILMS[id], from = location.hash;
    if (!film || !allowed()) return false;
    const video = cached?.id === id && !cached.video.error ? cached.video : load(id);
    cached = null;
    if (!await ready(video) || location.hash !== from) { video.removeAttribute('src'); return false; }

    const parts = film.parts.filter(p => data[p.slot]);
    const box = document.createElement('dialog');
    box.className = 'film';
    box.setAttribute('aria-label', [data.kicker, data.title, data.sub].filter(Boolean).join(' · ') || 'Film');
    box.innerHTML = `<div class="film-stage">${parts.map(p => partHtml(p, data)).join('')}</div>` +
      '<button type="button" class="film-skip">Passer ⏭</button>';
    const stage = box.firstElementChild, nodes = [...stage.children];
    stage.prepend(video);
    document.body.append(box);
    box.showModal();
    box.querySelector('.film-skip').focus({ preventScroll: true });
    fit(stage);

    return new Promise(done => {
      let raf = null, last = Date.now(), seen = -1, over = false;
      const close = () => {
        if (over) return;
        over = true;
        clearInterval(watch);
        cancelAnimationFrame(raf);
        removeEventListener('hashchange', close);
        video.pause();
        video.removeAttribute('src');
        video.load();
        if (box.open) box.close();
        box.remove();
        done(true);
      };
      // Les éléments suivent l'heure de la vidéo, jamais une horloge à part
      const sync = () => {
        const t = video.currentTime;
        parts.forEach((p, i) => nodes[i].classList.toggle('on', t >= p.at && t < (p.until ?? film.end - .4)));
      };
      const frame = () => { if (over) return; sync(); raf = requestAnimationFrame(frame); };
      // Vidéo bloquée (réseau coupé) : on rend la main au bout de 3 s sans progrès
      const watch = setInterval(() => {
        sync();
        if (video.currentTime !== seen) { seen = video.currentTime; last = Date.now(); }
        else if (Date.now() - last > 3000) close();
      }, 250);
      box.querySelector('.film-skip').addEventListener('click', close);
      box.addEventListener('cancel', e => { e.preventDefault(); close(); });      // Échap
      box.addEventListener('keydown', e => e.stopPropagation());                   // Espace ne pilote pas la séance derrière
      addEventListener('hashchange', close);
      video.addEventListener('ended', close);
      video.addEventListener('error', close);
      frame();
      // Son refusé par le navigateur (aucun clic encore) : film muet plutôt que rien
      video.play().catch(() => { if (over) return; video.muted = true; video.play().catch(close); });
    });
  }

  // Joue un film (à la suite de ceux déjà demandés). Promesse : true s'il a été montré, false sinon.
  function play(id, data = {}) {
    if (!allowed()) return Promise.resolve(false);
    running++;
    const job = chain.then(() => show(id, data)).catch(e => { console.warn('[films]', e); return false; }).finally(() => { running--; });
    chain = job;
    return job;
  }

  window.TTFilms = { init(api) { TT = api; }, play, prepare, busy: () => running > 0, enabled, setEnabled, FILMS };
})();
