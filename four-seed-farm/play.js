{
  const $ = s => document.querySelector(s), root = document.documentElement, nav = $('#nav');

  // Each section plays once. state: 'wait' (not yet) -> 'play' (playing) -> 'done' (holds on the last picture)
  // Even with the phone's "reduce motion" or power saving on, it still plays once
  const secs = [...document.querySelectorAll('.s')].map((el, i) => ({
    el, i, k: el.dataset.k, cv: el.querySelector('canvas'), load: el.querySelector('.load'), state: 'wait', text: 0, fruit: 0, held: 0, name: '', w: 0, h: 0, drawn: '', seen: 0, near: i < 2, errors: 0,
    panels: [...el.querySelectorAll('.p')].map(p => ({ el: p, at: p.dataset.t.split(',').map(Number) }))
  }));
  secs.forEach((s, i) => { if (i) s.el.style.setProperty('--from', Stage.COLOR[Stage.ORDER[i - 1]].bg); });
  // Light build: one frame set (1024 x 720) and one 1800 px turn sheet (6 x 6 cells of 300 px) serve both desktop and phone
  const cell = 300;
  let running = false, before = 0, moved = 0, observed = false;

  // ---------- 3D pictures: kept compressed while loading, and only the frames just before and after the playhead are decoded (saves memory on phones)
  // Every frame is a pair of AVIF files: color (rgb) and a gray alpha mask. join() puts them back together on one canvas.
  const store = {}, FRAMES = Stage.LAST + 1; let busy = 0, loads = 0;
  Stage.KINDS.forEach(k => store[k] = { raw: [], live: [], wait: [], turn: null, blur: null, got: 0, want: 0 });
  const picture = src => new Promise(ok => { const im = new Image(); im.onload = () => (im.decode ? im.decode().catch(() => 0) : Promise.resolve()).then(() => ok(im)); im.onerror = () => ok(null); im.src = src; });
  /* Color AVIF + gray alpha mask -> one canvas sprite. Nearly transparent and nearly opaque mask values snap to 0 / 255 so the cut-out edge stays clean. */
  function join(rgb, mask) {
    const w = rgb.width || rgb.naturalWidth, h = rgb.height || rgb.naturalHeight, c = document.createElement('canvas');
    c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }), m = document.createElement('canvas');
    m.width = w; m.height = h; const y = m.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(rgb, 0, 0, w, h); y.drawImage(mask, 0, 0, w, h);
    try {
      const d = y.getImageData(0, 0, w, h), p = d.data;
      for (let i = 0; i < p.length; i += 4) { const v = p[i]; p[i + 3] = v < 10 ? 0 : v > 245 ? 255 : v; }
      y.putImageData(d, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0);
    } catch (e) { /* keep the plain color frame if pixel access is blocked */ }
    if (rgb.close) rgb.close(); if (mask.close) mask.close(); return c;
  }
  const blobOf = d => { const b = atob(d), a = new Uint8Array(b.length); for (let j = 0; j < b.length; j++) a[j] = b.charCodeAt(j); return new Blob([a], { type: 'image/avif' }); };
  const pack = async (k, n, again = 1) => {
    try {
      const list = await (await fetch(`3d/${k}-${n}.json`)).json();
      list.forEach(({ i, d, a }) => { store[k].raw[i] = [blobOf(d), a ? blobOf(a) : null]; });
    } catch { if (again) return pack(k, n, 0); }
    store[k].got++; wake();
  };
  // Turn sheet: color AVIF + alpha mask AVIF -> one 1800 x 1800 canvas (6 x 6 frames of 300 px)
  const turnSheet = async k => {
    try {
      const get = async u => { const r = await fetch(u); return r.ok ? new Blob([await r.arrayBuffer()], { type: 'image/avif' }) : null; };
      const [c, a] = await Promise.all([get(`3d/${k}-turn.avif`), get(`3d/${k}-turn-mask.avif`)]);
      if (!c) return null;
      const [ci, ai] = await Promise.all([one(c), a ? one(a) : null]);
      return ai ? join(ci, ai) : ci;
    } catch { return null; }
  };
  const nearest = (list, i) => { for (let d = 0; d < FRAMES; d++) { if (list[i - d]) return list[i - d]; if (list[i + d]) return list[i + d]; } return null; };
  const img = (k, type, i) => {
    const s = store[k];
    if (type === 'blur') return s.blur;
    if (type === 'turn') return s.turn && { im: s.turn, x: i % 6 * cell, y: (i / 6 | 0) * cell, s: cell };
    s.want = i; return nearest(s.live, i);
  };
  const keep = (s, i) => {                          // is this a picture we need to keep decoded right now?
    if (!s.near && s.state !== 'play') return false;
    if (s.state === 'done') return i === Stage.LAST;
    const w = s.fruit > 0 ? store[s.k].want : 0; return i >= w - 1 && i <= w + 14 || i === Stage.LAST;
  };
  // On phones without createImageBitmap (or where it fails), fall back to plain images
  const plain = blob => { const u = URL.createObjectURL(blob); return picture(u).then(im => { URL.revokeObjectURL(u); if (!im) throw 0; return im; }); };
  const one = blob => { try { return Promise.resolve(createImageBitmap(blob)).catch(() => plain(blob)); } catch (e) { return plain(blob); } };
  const decode = raw => Array.isArray(raw) ? (raw[1] ? Promise.all([one(raw[0]), one(raw[1])]).then(z => join(z[0], z[1])) : one(raw[0])) : one(raw);
  const tend = () => {
    let best = null, gap = 1e9;
    secs.forEach(s => {
      const o = store[s.k]; if (!o) return;
      for (let i = 0; i < FRAMES; i++) {
        const k = keep(s, i);
        if (!k && o.live[i] && !(s.state === 'done' && s.near && !o.live[Stage.LAST])) { o.live[i].close?.(); o.live[i] = null; }
        if (k && !o.live[i] && !o.wait[i] && o.raw[i]) { const d = Math.abs(i - o.want) + (s.state === 'play' ? 0 : 100) - s.seen * 20; if (d < gap) { gap = d; best = [o, i]; } }
      }
    });
    if (best && busy < 4) {
      const [o, i] = best; busy++; o.wait[i] = 1;
      decode(o.raw[i]).then(b => { o.live[i] = b; }, () => { o.raw[i] = null; }).then(() => { busy--; o.wait[i] = 0; wake(); });
      tend();
    }
  };
  // When to start moving the fruit: right away if ready, with the first batch if late, or with text alone if nothing arrives
  const ready = s => {
    const o = store[s.k], late = s.text;
    if (!o) { if (s.k !== 'hero') return true; const n = Stage.KINDS.filter(k => store[k].turn).length; return n === 4 || n && late > 1.5 || late > 5; }
    if (late > 9) return true;
    if (!o.got || o.got < 2 && late < 1.6) return false;
    let n = 0; for (let i = 0; i < 9; i++) if (o.live[i]) n++;
    return n >= (o.got < 2 ? 3 : 7) || late > 6 && o.live.some(Boolean);
  };
  const fetchAll = async () => {
    const left = secs.filter(s => store[s.k]);
    const turns = Promise.all(Stage.KINDS.map(async k => { const o = store[k]; picture(`3d/${k}-blur.webp`).then(b => { o.blur = b; loads++; wake(); }); o.turn = await turnSheet(k); loads++; wake(); }));
    await Promise.race([turns, new Promise(r => setTimeout(r, 1500))]);     // the hero fruit comes first
    while (left.length) {                           // then the fruit closest to what you are looking at
      const at = secs.reduce((a, b) => b.seen > a.seen ? b : a).i; left.sort((a, b) => Math.abs(a.i - at - .1) - Math.abs(b.i - at - .1));
      const s = left.shift(); await Promise.all([pack(s.k, 0), pack(s.k, 1)]);
    }
  };

  // ---------- Drawing
  const measure = () => { secs.forEach(s => { s.w = s.el.clientWidth; s.h = s.el.clientHeight; s.drawn = ''; }); wake(); };
  const paint = s => {
    if (!s.near && s.state !== 'play') { if (s.cv.width > 1) { s.cv.width = s.cv.height = 1; s.drawn = ''; } return; }
    const end = s.state === 'done', len = Stage.length(s.k), wait = s.text > 0 && s.fruit === 0, o = store[s.k];
    let t = Stage.time2t(s.k, end ? len : s.fruit); const tf = t;
    // While waiting for the pictures, the text shows first
    const cap = o ? 1.2 : .42; if (!end && (wait || s.held)) t = Math.max(t, Math.min(cap, Stage.time2t(s.k, wait ? s.text : s.held)));
    const load = wait && s.text > .7; if (s.load.hidden === load) s.load.hidden = !load;
    const key = [end, t.toFixed(4), tf.toFixed(4), end && o ? !!o.live[Stage.LAST] : 0, loads].join();
    if (key === s.drawn) return;
    s.drawn = key;
    s.panels.forEach(({ el, at }) => { const v = Stage.panel(t, at); el.style.opacity = v.a; el.style.visibility = v.a > .01 ? 'visible' : 'hidden'; el.style.transform = `translateY(${v.y}px)`; });
    const dpr = Math.min(devicePixelRatio || 1, 2, 2880 / s.w), cw = Math.max(1, Math.round(s.w * dpr)), ch = Math.max(1, Math.round(s.h * dpr)), ctx = s.cv.getContext('2d');
    if (s.cv.width !== cw || s.cv.height !== ch) { s.cv.width = cw; s.cv.height = ch; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); s.name = Stage.draw(ctx, s.w, s.h, s.k, t, img, tf);
  };
  const colors = () => {
    const s = secs.find(s => { const r = s.el.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; }), name = s ? s.name || (s.i ? Stage.ORDER[s.i - 1] : 'hero') : scrollY > 10 ? 'visit' : 'hero', c = Stage.COLOR[name];
    if (nav.dataset.on !== name) { nav.dataset.on = name; root.style.setProperty('--ink', c.ink); root.style.setProperty('--bg', c.bg); nav.classList.toggle('solid', name === 'visit'); }
  };
  const step = (s, dt, ms) => {
    if (s.state === 'wait' && (s.seen > .4 || s.seen > .15 && ms - moved > 350)) s.state = 'play';
    if (s.state === 'play') {                       // once started, it plays to the end even if you stop scrolling or scroll past
      s.text += dt;
      if (s.fruit > 0 || ready(s)) { if (!s.fruit && s.text > .25) s.held = s.text; s.fruit += dt || .001; if (s.held) s.held += dt; }
      if (s.fruit >= Stage.length(s.k)) s.state = 'done';
    }
    paint(s); return s.state === 'play' || s.state === 'wait' && s.seen > .15;
  };
  const frame = ms => {
    const dt = Math.max(0, Math.min(.1, (ms - before) / 1000 || 0)); before = ms; let again = false;
    secs.forEach(s => {                             // if one section throws, the others keep moving
      try { again = step(s, dt, ms) || again; }
      catch (e) { again = true; if (++s.errors > 5) { s.state = 'done'; s.near = false; s.load.hidden = true; s.panels.forEach((p, i) => { p.el.style.cssText = i === s.panels.length - 1 ? 'opacity:1;visibility:visible' : ''; }); s.el.style.background = Stage.COLOR[s.k].bg; s.name = s.k; } }
    });
    try { tend(); colors(); } catch { /* try again next frame */ }
    if (again) requestAnimationFrame(frame); else running = false;
  };
  function wake() { if (!running) { running = true; before = performance.now(); requestAnimationFrame(frame); } }

  // ---------- The browser tells us what is visible (still right when the page is stretched out inside an app)
  const look = () => { const v = Math.min(innerHeight, screen.height || 1e9); secs.forEach(s => { const r = s.el.getBoundingClientRect(); s.seen = Math.max(0, Math.min(v, r.bottom) - Math.max(0, r.top)) / Math.max(1, Math.min(v, r.height)); s.near = r.top < v * 2 && r.bottom > -v; }); wake(); };
  if ('IntersectionObserver' in window) {
    const of = e => secs.find(s => s.el === e.target);
    const seen = new IntersectionObserver(list => { observed = true; list.forEach(e => { const s = of(e); s.seen = e.isIntersecting ? Math.max(e.intersectionRatio, e.rootBounds ? e.intersectionRect.height / e.rootBounds.height : 0) : 0; if (s.seen) s.near = true; }); wake(); }, { threshold: [0, .05, .15, .25, .4, .55, .7, .85, 1] });
    const near = new IntersectionObserver(list => { list.forEach(e => { const s = of(e); s.near = e.isIntersecting || s.seen > 0; }); wake(); }, { rootMargin: '100% 0px' });
    secs.forEach(s => { seen.observe(s.el); near.observe(s.el); });
  }
  addEventListener('scroll', () => { moved = performance.now(); observed ? wake() : look(); }, { passive: true });
  setTimeout(() => { if (!observed) look(); }, 800);                             // browsers that do not report visibility: measure directly
  setTimeout(() => { if (secs.every(s => s.state === 'wait')) { secs[0].seen = 1; wake(); } }, 1500);   // the first screen must move in any case
  addEventListener('resize', measure); addEventListener('load', measure);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { running = false; wake(); } });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) {                                       // click a finished picture to replay that section once
      const s = secs.find(s => s.el.contains(e.target)); if (s && s.state === 'done') { Object.assign(s, { state: 'play', text: 0, fruit: 0, held: 0, errors: 0, near: true, drawn: '' }); s.el.style.background = ''; wake(); }
      return;
    }
    const to = document.getElementById(a.dataset.link ? 'end' : a.hash.slice(1)); if (!to) return;
    e.preventDefault(); if (a.dataset.link) $('.note').hidden = false;
    if (!a.dataset.link || !a.closest('.end')) to.scrollIntoView({ behavior: 'auto' });
  });
  measure();
  const go = () => { secs.forEach(s => s.drawn = ''); wake(); };
  if (document.fonts) document.fonts.load('80px "Gasoek One"', 'FOUR SEED FARM').then(go, go);
  fetchAll();
}
