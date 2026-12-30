// Classic-script boot and per-circuit loading (including file://); menu changes retain the current view and crossfade to the next circuit.
(() => {
  const pending = new Map(), overlay = document.getElementById('loading'), title = document.getElementById('loading-title'), status = document.getElementById('loading-status'), retry = document.getElementById('loading-retry');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), nextFrame = () => new Promise(r => requestAnimationFrame(r));
  let animation = null, revision = 0;
  let raceLoading = false;
  let preview = null, previewOwner = null, previewAnimation = null, previewRevision = 0;
  const language = () => { try { return localStorage.getItem('vpr.langue') === 'fr' ? 'fr' : 'en'; } catch (e) { return 'en'; } };
  const bootEnglish = { 'MISE EN ROUTE': 'STARTING UP', 'PRÉPARATION DU CIRCUIT': 'PREPARING THE TRACK', 'PRÉPARATION DE L\'IMAGE': 'PREPARING THE PICTURE', 'PRÊT À ROULER': 'READY TO DRIVE', 'PRÉPARATION DU JEU': 'PREPARING THE GAME', 'COURSE ARCADE': 'ARCADE RACING', 'VILLE À PLEIN RÉGIME': 'FULL THROTTLE CITY', 'LA NUIT EST À VOUS.': 'THE NIGHT IS YOURS.', '18 CIRCUITS': '18 TRACKS', 'RADIO EN DIRECT': 'LIVE RADIO', "JUSQU'À 4 JOUEURS": 'UP TO 4 PLAYERS', 'RÉESSAYER': 'RETRY', 'CHARGEMENT IMPOSSIBLE': 'UNABLE TO LOAD' };
  const text = s => bootEnglish[s] ? language() === 'en' ? bootEnglish[s] : s : window.translated ? translated(s, language()) : s;
  const progress = (value, label, step) => {
    document.getElementById('loading-fill').style.transform = 'scaleX(' + value + ')';
    const bar = document.querySelector('.loading-track'); bar.setAttribute('aria-valuenow', Math.round(value * 100)); bar.setAttribute('aria-label', text('PRÉPARATION DU JEU'));
    status.textContent = text(label); document.getElementById('loading-count').textContent = '0' + step + ' / 03';
  };
  // Downloads without running, and asks again for a file that did not come: one dropped request must not cost a whole map. Gives the address that answered; a new one each time, the browser remembers a failed preload.
  // Never rejects: the script tag that follows has the last word (from file:// it is alone).
  const fetched = (src, n = 0) => location.protocol === 'file:' ? Promise.resolve(src) : new Promise(resolve => {
    const link = document.createElement('link'), url = n ? src + '?retry=' + n : src; link.rel = 'preload'; link.as = 'script'; link.href = url;
    link.onload = () => resolve(url); link.onerror = () => { link.remove(); if (n > 2) resolve(url); else setTimeout(() => resolve(fetched(src, n + 1)), 300 * 3 ** n); };
    document.head.append(link);
  });
  let queue = Promise.resolve();
  const scripts = (paths, completed) => Promise.all(paths.map(src => {
    if (!pending.has(src)) {
      const here = fetched(src), turn = queue = queue.then(() => here); // run in the order of the list, whatever order the files arrive in: the shapes of a map read its models
      pending.set(src, turn.then(url => new Promise((resolve, reject) => {
        const script = document.createElement('script'); script.async = false; script.src = url;
        script.onload = resolve; script.onerror = () => { pending.delete(src); script.remove(); reject(new Error('Cannot load ' + src)); };
        document.head.append(script);
      })));
    }
    return pending.get(src).then(() => { if (completed) completed(); });
  }));
  const fade = (from, to, ms) => {
    if (animation) animation.cancel();
    animation = overlay.animate([{ opacity: from }, { opacity: to }], { duration: reduced.matches ? 0 : ms, easing: 'ease-out', fill: 'forwards' });
    return animation.finished.catch(() => {});
  };
  // The controls: long enough to be read once per language and way of playing. A race that loads faster than that keeps them over the starting grid, and never waits for them.
  const card = document.getElementById('loading-controls'), READ = 3000, GRID = 2500, read = {}; let cardKey = '', cardSince = 0, cardOff = 0;
  const cardFit = () => { // whole pixels of the screen
    const room = Math.min(innerHeight * 0.96 - document.querySelector('.loading-console').getBoundingClientRect().bottom, innerHeight * 0.55), k = Math.min(innerWidth * 0.96 / card.width, room / card.height) * devicePixelRatio, z = (k < 1 ? k : Math.floor(k)) / devicePixelRatio;
    card.style.width = card.width * z + 'px'; card.style.height = card.height * z + 'px'; card.hidden = room < 40;
  };
  addEventListener('resize', () => { if (!overlay.hidden && overlay.getAttribute('aria-busy') === 'true') cardFit(); });
  const cardShow = () => {
    const fr = language() === 'fr', split = !!window.__g && __g.views.length > 1, touch = !split && (window.__glass ? __glass.on : matchMedia('(pointer: coarse)').matches); // (before the game exists, a guess)
    clearTimeout(cardOff); cardKey = [fr, touch, split].join(); cardSince = performance.now(); CONTROLS.draw(card, { fr, touch, split }); card.setAttribute('aria-label', fr ? 'COMMANDES' : 'CONTROLS');
    card.style.zIndex = ''; cardFit();
  };
  const cardHide = linger => {
    const left = READ - (read[cardKey] = (read[cardKey] || 0) + performance.now() - cardSince); clearTimeout(cardOff);
    if (linger && left > 500) { read[cardKey] = READ; card.style.zIndex = 7; /* under the menus */ cardOff = setTimeout(() => { card.hidden = true; }, Math.min(left, GRID)); } else card.hidden = true;
  };
  const beginRace = async map => {
    raceLoading = true; revision++; if (animation) animation.cancel(); overlay.hidden = false; retry.hidden = true; overlay.setAttribute('aria-busy', 'true'); cardShow();
    document.getElementById('loading-circuit').textContent = text(map.label); window.__maps[map.id] ? progress(1, 'PRÊT À ROULER', 3) : progress(0.3, 'PRÉPARATION DU CIRCUIT', 2); // already built: nothing to wait for
    await nextFrame(); await nextFrame();
  };
  // Copy immediately after the current map draws: WebGL's default buffer is not retained between frames.
  // This keeps its menu visible even when another instance resizes or warms the shared renderer off-screen.
  const previewFrame = (id, canvas) => {
    if (id !== previewOwner || !preview) return;
    if (preview.width !== canvas.width || preview.height !== canvas.height) { preview.width = canvas.width; preview.height = canvas.height; }
    const g = preview.getContext('2d'); g.clearRect(0, 0, preview.width, preview.height); g.drawImage(canvas, 0, 0);
  };
  const keepPreview = () => {
    previewRevision++; previewOwner = window.__g.M.id;
    if (!preview) { preview = document.body.appendChild(document.createElement('canvas')); preview.id = 'map-preview'; preview.setAttribute('aria-hidden', 'true'); preview.style.cssText = 'pointer-events:none;z-index:8'; }
    if (previewAnimation) previewAnimation.cancel(); preview.hidden = false;
    return nextFrame();
  };
  const reveal = async () => {
    const current = previewRevision;
    await nextFrame(); await nextFrame();
    if (current !== previewRevision || !preview) return;
    previewOwner = null;
    previewAnimation = preview.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced.matches ? 0 : 180, easing: 'ease-out', fill: 'forwards' });
    await previewAnimation.finished.catch(() => {});
    if (current === previewRevision) { preview.hidden = true; previewAnimation.cancel(); }
  };
  const hide = async failed => { // failed: the map did not load, no grid to show the controls over
    const current = revision;
    if (raceLoading) await SOUND.readyMs;
    await nextFrame(); await nextFrame();
    if (current !== revision) return;
    overlay.setAttribute('aria-busy', 'false'); await fade(1, 0, 180);
    if (current === revision) { cardHide(raceLoading && !failed); overlay.hidden = true; animation.cancel(); raceLoading = false; }
  };
  const failed = error => {
    revision++; if (animation) animation.cancel(); overlay.hidden = false; overlay.setAttribute('aria-busy', 'false'); card.hidden = true;
    status.textContent = text('CHARGEMENT IMPOSSIBLE'); status.nextElementSibling.hidden = true; /* the dots */ retry.textContent = text('RÉESSAYER'); retry.hidden = false; retry.focus(); console.error(error);
  };
  retry.addEventListener('click', () => location.reload());
  const mapScripts = (map, completed) => {
    const paths = GAME_ASSETS.maps[map.th.scenery];
    if (!paths) return Promise.reject(new Error('Missing assets for ' + map.id));
    return scripts([...(GAME_ASSETS.dependencies[map.th.scenery] || []), ...paths], completed);
  };
  window.GAME_LOADER = { scripts, mapScripts, keepPreview, previewFrame, reveal, hide, failed, progress, beginRace, get raceLoading() { return raceLoading; } };
  { const HOT = ['#ffffff', '#ffeecc', '#ffcc77'], FIRE = ['#ffcc88', '#ff6633', '#ee2200', '#aa0000']; // the logo, in the menus' pixels
    title.replaceChildren(...[['REDLINE', HOT, '#880000'], ['RACER', FIRE, '#110000']].map(([s, c, sh]) => PIXEL.text(s, 'X', c, '#110000', sh).c)); }
  // The menus show pictures, never a scene: a player who opens the game gets them on an empty stand-in (host: the map it speaks for), and START builds the first map like any other.
  // The map itself is built at once for the tools (any other parameter), a challenge link and a draft.
  const played = [...new URLSearchParams(location.search).keys()].every(k => ['map', 'players', 'room'].includes(k)) && !location.hash.startsWith('#defi=');
  const menuHost = host => { const base = MAPS[0]; (window.SCENERY || (window.SCENERY = {})).menu = () => {};
    return { ...base, id: 'menu', host, radio: host.radio, tun: null, amb: [], pts: Array.from({ length: 12 }, (_, i) => [Math.sin(i * Math.PI / 6) * 150, Math.cos(i * Math.PI / 6) * 150, 0]), hotList: [3, 5], sect: [4, 8], racingLine: undefined, th: { ...base.th, scenery: 'menu', small: [], nObjects: 0 } }; };
  window.GAME_READY = (async () => {
    for (const node of document.querySelectorAll('[data-boot-text]')) node.textContent = text(node.dataset.bootText);
    if (!played) cardShow(); // the title comes too fast to read the controls: they wait for the first race
    let loaded = 0; const core = [...GAME_ASSETS.core, 'src/engine/game.js']; progress(0, 'MISE EN ROUTE', 1);
    await scripts(core, () => progress(++loaded / core.length * 0.2, 'MISE EN ROUTE', 1));
    const front = played && MAPS.includes(MAP_DEF) ? menuHost(MAP_DEF) : MAP_DEF;
    const count = GAME_ASSETS.maps[MAP_DEF.th.scenery].length + (GAME_ASSETS.dependencies[MAP_DEF.th.scenery] || []).length;
    loaded = 0; if (front === MAP_DEF) { document.getElementById('loading-circuit').textContent = text(MAP_DEF.label); await mapScripts(MAP_DEF, () => progress(0.2 + ++loaded / count * 0.1, 'PRÉPARATION DU CIRCUIT', 2)); }
    await document.fonts.load('12px "Redline Arcade"');
    await nextFrame(); await nextFrame(); await launchGame(front); SOUND.prepare(); // the title does not wait for its music
    progress(1, 'PRÊT À ROULER', 3);
    if (/[?&]perf\b/.test(location.search)) import('../../tools/perf.js').then(m => m.runSuite());
    await hide(); // (nothing returned: this promise would keep the first map in memory for good)
  })();
  GAME_READY.catch(failed);
})();
