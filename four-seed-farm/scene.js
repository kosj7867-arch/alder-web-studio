/* Four Seed Farm 3D stage. Give it a section name and that section's progress t, and it always draws the same picture. */
const Stage = (() => {
  const KINDS = ['straw', 'tomato', 'peach', 'apple'];
  const NAME = { straw: 'Strawberry', tomato: 'Tomato', peach: 'Peach', apple: 'Apple' };
  const HERO = ['FOUR SEED', 'FARM'];
  const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const COLOR = {
    hero:   { bg: '#0F3B2A', ink: '#FFF3DC', word: '#FFAFBF' },
    straw:  { bg: '#FFB1C0', ink: '#7E0B22', word: '#E0183C' },
    tomato: { bg: '#FFC93C', ink: '#17452B', word: '#1C6B3C' },
    peach:  { bg: '#9FBCFF', ink: '#1C2370', word: '#FFF4E6' },
    apple:  { bg: '#CFDC72', ink: '#5E0A12', word: '#8E0F1B' },
    year:   { bg: '#FFF4E4', ink: '#3B1712', word: '#3B1712' },
    end:    { bg: '#0F3B2A', ink: '#FFF3DC', word: '#FFAFBF' },
    visit:  { bg: '#FFB1C0', ink: '#0F3B2A', word: '#0F3B2A' }
  };
  const ORDER = ['hero', 'straw', 'tomato', 'peach', 'apple', 'year', 'end'];
  const SPIN = 43, LAST = 71;
  // Auto-play order: [seconds after start, section progress t]. Stops at the last value.
  const FRUIT = [[0, -.35], [.9, .38], [1.9, 1.12], [3.7, 1.3], [5.2, 2.2], [5.8, 2.5]];
  const PLAY = { hero: [[0, 0], [2.6, 1]], straw: FRUIT, tomato: FRUIT, peach: FRUIT, apple: FRUIT, year: [[0, -.35], [.8, .4], [6.6, 3]], end: [[0, -.35], [2.2, 1.6]] };
  const time2t = (k, s) => { const L = PLAY[k]; if (s >= L[L.length - 1][0]) return L[L.length - 1][1]; let i = 0; while (s >= L[i + 1][0]) i++; return mix(L[i][1], L[i + 1][1], map(s, L[i][0], L[i + 1][0])); };
  const length = k => PLAY[k][PLAY[k].length - 1][0];
  // Calendar: January = 0, one month = 1
  const SEASON = { straw: [11, 16], tomato: [4, 6.5], peach: [6.5, 8.5], apple: [8.5, 11] };
  // Small drifting fruit beside the main one: x, y (screen fraction), size, upward speed, spin speed, blur
  const EXTRA = [
    { x: .93, y: .16, s: .115, v: .34, r: 1.1, k: 3 },
    { x: .475, y: .93, s: .085, v: .82, r: -1.4, k: 14 },
    { x: 1.0, y: 1.02, s: .40, v: 1.05, r: .5, k: 8, blur: 1 },
    { x: .015, y: .03, s: .24, v: .75, r: -.4, k: 20, blur: 1 }
  ];
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const map = (x, a, b) => clamp((x - a) / (b - a));
  const smooth = x => x * x * (3 - 2 * x);
  const out3 = x => 1 - (1 - x) ** 3;
  const mix = (a, b, t) => a + (b - a) * t;
  const mod = (a, n) => ((a % n) + n) % n;

  function draw(ctx, w, h, name, t, img, tf = t) {   // tf: fruit progress only. While pictures load, the text comes in first
    const tall = w / h < .9, last = PLAY[name][PLAY[name].length - 1][1], calm = 1 - smooth(map(t, last - .45, last));   // calm: shake goes to 0 near the end
    const FW = tall ? Math.min(w * 1.62, h * .95) : Math.min(w * .78, h * 1.42), FH = FW * 900 / 1280;
    const CX = tall ? w * .5 : w * .665, CY = tall ? h * .455 : h * .5;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';

    const sprite = (k, turn, x, y, size, rot = 0, blur = 0) => {
      const im = blur ? img(k, 'blur', 0) : img(k, 'turn', mod(Math.round(turn * 36), 36));
      if (!im) return;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); im.im ? ctx.drawImage(im.im, im.x, im.y, im.s, im.s, -size / 2, -size / 2, size, size) : ctx.drawImage(im, -size / 2, -size / 2, size, size); ctx.restore();
    };
    const shadow = (x, y, rx, a, c) => {
      ctx.save(); ctx.translate(x, y); ctx.scale(1, .16);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, c + hex(a)); g.addColorStop(.55, c + hex(a * .38)); g.addColorStop(1, c + '00');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill(); ctx.restore();
    };
    // Largest size that fits a display word into maxW pixels (same tracking as word() below)
    const fit = (text, maxW) => {
      ctx.save(); ctx.font = '100px "Gasoek One"'; const em = ctx.measureText(text).width / 100; ctx.restore();
      return maxW / Math.max(.1, em - .035 * (text.length - 1));
    };
    // Big display word: each letter rises from below and leaves upwards
    const word = (text, size, x, y, color, inn, gone, center) => {
      ctx.font = `${size}px "Gasoek One"`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      const gap = -size * .035, ws = [...text].map(c => ctx.measureText(c).width), W = ws.reduce((a, b) => a + b + gap, -gap);
      let cx = center ? x - W / 2 : x; const n = text.length, H = size * 1.0;
      [...text].forEach((c, i) => {
        const a = out3(clamp(inn * (1 + .28 * (n - 1)) - .28 * i)), b = smooth(clamp(gone * (1 + .22 * (n - 1)) - .22 * i));
        const dy = (1 - a) * H * 1.34 - b * H * 1.34;
        if (a > 0 && b < 1) {
          ctx.save(); ctx.beginPath(); ctx.rect(cx - size, y - H * .95, size * 3, H * 1.31); ctx.clip();
          ctx.fillStyle = color; ctx.fillText(c, cx, y + dy); ctx.restore();
        }
        cx += ws[i] + gap;
      });
    };
    const bgFill = c => { ctx.fillStyle = c; ctx.fillRect(0, 0, w, h); };
    const place = (k, t) => {           // where the big fruit sits, and which frame it shows
      const e = out3(map(t, -.35, .75)), i = KINDS.indexOf(k), d = i % 2 ? -1 : 1;
      const openT = smooth(map(t, 1.35, 2.15));
      const f = t < 1.3 ? map(t, -.35, 1.05) * SPIN : SPIN + map(t, 1.35, 2.15) * (LAST - SPIN);
      const bob = Math.sin(t * 3 + i) * h * .006 * calm;
      const s = (tall ? mix(1, .70, openT) : mix(1, .97, openT)) * mix(.82, 1, e);
      return { f: Math.round(f), s, x: CX + d * (1 - e) * w * .16 + (tall ? 0 : -openT * w * .026),
               y: mix(h * 1.42, CY, e) + bob, e };
    };
    const extras = (k, t, front) => EXTRA.forEach((q, i) => {
      if (!!q.blur !== front || (tall && i === 1)) return;
      const y = q.y - (t - 1.25) * q.v * (tall ? .7 : 1), base = tall ? h * .62 : w;
      const spread = tall ? q.s * 1.1 : q.s;
      sprite(k, q.k / 36 + t * q.r, (tall && i === 3 ? 0 : q.x) * w, y * h, spread * base, t * q.r * .5, q.blur);
    });

    const scene = {
      hero(t) {
        const c = COLOR.hero, base = tall ? w * .27 : Math.min(w * .247, h * .5), size = Math.min(base, fit(HERO[0], tall ? w * .92 : w * .80)), lh = size * .86, ready = img('apple', 'turn', 0);
        const y2 = tall ? h * .37 : h * .10 + size * .77 + lh;
        word(HERO[0], size, w / 2, y2 - lh, c.word, map(t, 0, .42), 0, true);
        word(HERO[1], size, w / 2, y2, c.word, map(t, 0, .42), 0, true);
        if (!ready) return;
        const P = tall ? [[.24, .52, .50], [.74, .47, .46], [.29, .755, .46], [.76, .715, .48]] : [[.145, .60, .25], [.385, .655, .235], [.625, .615, .24], [.865, .655, .238]];
        KINDS.forEach((k, i) => {
          const s = P[i][2] * (tall ? w : Math.min(w, h * 1.9)) * 1.22, m = map(t, .06 + .06 * i, .42 + .06 * i), it = 1 + 2.4 * (m - 1) ** 3 + 1.4 * (m - 1) ** 2, turn = 1 - (1 - map(t, .05, 1)) ** 1.6;
          sprite(k, i * .09 + turn, P[i][0] * w, P[i][1] * h + (1 - m) ** 2 * h * .06, s * it, i % 2 ? .05 : -.07);
        });
      },
      year(t) {
        // Phones: shrink the wheel so the whole twelve-month ring fits inside the screen and no month label is cut.
        const phone = tall && w < 600, u12 = Math.PI / 6;
        const s = phone ? Math.min(h * .27, w * .42) : (tall ? h * .27 : h * .345);
        const b = phone ? Math.min(h * .075, w * .13) : (tall ? h * .075 : h * .125);
        const outer = phone ? Math.min(w / 2 - 10, (h - h * .12 - 210 - 8 - s * .87) / 2) : 0;   // ring outer radius that leaves the heading block clear
        const R = phone ? outer - b / 2 : (tall ? h * .40 : h * .80), cx = w / 2, cy = phone ? h - 10 - outer : (tall ? h * 1.07 : h * 1.46);
        const rise = (1 - out3(map(t, -.1, .5))) * h * .5, turn = mix(1.5, 13.5, smooth(map(t, .35, 3)));   // starts on the strawberry, rolls through the year and stops on the strawberry again
        ctx.save(); ctx.translate(cx, cy + rise); ctx.rotate(-turn * u12);
        KINDS.forEach(k => {
          const [a, z] = SEASON[k]; ctx.beginPath(); ctx.arc(0, 0, R, (a - .005) * u12 - Math.PI / 2, (z + .005) * u12 - Math.PI / 2);
          ctx.lineWidth = b; ctx.strokeStyle = COLOR[k].bg; ctx.stroke();
        });
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (let m = 0; m < 12; m++) {
          ctx.save(); ctx.rotate((m + .5) * u12); ctx.translate(0, -R);
          const k = KINDS.find(q => { const [a, z] = SEASON[q]; return (m + .5 >= a && m + .5 < z) || (m + 12.5 >= a && m + 12.5 < z); });
          ctx.fillStyle = COLOR[k].ink; ctx.font = `${b * .46}px "Gasoek One"`; ctx.fillText(MONTHS[m], 0, b * .03); ctx.restore();
        }
        KINDS.forEach((k, i) => {
          const [a, z] = SEASON[k];
          [-12, 0, 12].forEach(o => {
            const at = (a + z) / 2 + o; if (Math.abs(at - turn) > 5) return;
            if (phone && Math.abs(at - turn) > .88) return;   // on the small ring only the fruit near the top fits on screen
            ctx.save(); ctx.rotate(at * u12);
            if (phone) ctx.globalAlpha = smooth(map(Math.abs(at - turn), .88, .70));
            sprite(k, i * .2 + turn / 12, 0, -R - b / 2 - s * .37, s); ctx.restore();
          });
        });
        ctx.restore();
      },
      end(t) {                         // the fruit rises from below and never crosses the title at the top
        const P = tall ? [[.12, .95, .56], [.42, .985, .50], [.68, .965, .52], [.93, .955, .54]] : [[.12, .93, .30], [.375, .98, .27], [.63, .95, .28], [.88, .965, .29]];
        [1, 3, 0, 2].forEach((i, n) => {
          const m = map(t, .1 + n * .12, 1.05 + n * .12), e = 1 + 2.2 * (m - 1) ** 3 + 1.2 * (m - 1) ** 2, k = KINDS[i];
          sprite(k, i * .09 + .1 + .9 * (1 - (1 - m) ** 1.6), P[i][0] * w, mix(1.45, P[i][1], e) * h, P[i][2] * w * 1.15, (1 - m) * (i % 2 ? .7 : -.7));
        });
      }
    };
    const fruit = {
      back(k, t) {
        const c = COLOR[k];
        const base = tall ? (k === 'straw' || k === 'apple' ? w * .455 : w * .335) : (k === 'straw' || k === 'apple' ? w * .285 : w * .178), size = Math.min(base, fit(NAME[k], tall ? w * .92 : w * .66)), y = tall ? h * .315 : h * .5 + size * .37;
        word(NAME[k], size, tall ? w / 2 : w * .038, y, c.word, map(t, -.05, .62), map(t, 1.32, 1.85), tall);
        extras(k, t, false);
      },
      front(k, t) {
        const p = place(k, t), im = img(k, 'seq', p.f), W = FW * p.s, H = FH * p.s;
        shadow(p.x, tall ? p.y + H * .47 : CY + FH * .475, FW * .30 * p.s, .26 * p.e, COLOR[k].ink);
        if (im) ctx.drawImage(im, p.x - W / 2, p.y - H / 2, W, H);
        extras(k, t, true);
      }
    };
    // Background: starts in the previous section's color, then the new color spreads out in a circle from where the fruit enters
    const isFruit = KINDS.includes(name), before = ORDER[Math.max(0, ORDER.indexOf(name) - 1)], wipe = name === 'hero' ? 1 : map(t, -.35, .3);
    bgFill(COLOR[wipe < 1 ? before : name].bg);
    const back = () => { if (wipe < 1) bgFill(COLOR[name].bg); isFruit ? fruit.back(name, t) : scene[name](t); };
    let name2 = name;
    if (wipe < 1) {
      const p = isFruit ? place(name, tf) : { x: w * .5, y: h * .98 }, y = Math.min(p.y, h), far = Math.hypot(Math.max(p.x, w - p.x), Math.max(y, h - y));
      const r = wipe > 0 ? far * 1.05 * wipe ** 1.3 + FW * .1 : 0; if (r < Math.hypot(Math.max(p.x, w - p.x) - w * .06, y - 24)) name2 = before;   // menu text changes color only after the new background covers the menu
      ctx.save(); ctx.beginPath(); ctx.arc(p.x, y, r, 0, 7); ctx.clip(); back(); ctx.restore();
    } else back();
    if (isFruit) fruit.front(name, tf);
    return name2;
  }
  const hex = a => Math.round(clamp(a) * 255).toString(16).padStart(2, '0');
  // How strongly a text block shows: [fade-in start, fully in, fade-out start, fully out]
  const panel = (t, a) => { const i = smooth(map(t, a[0], a[1])), o = smooth(map(t, a[2], a[3])); return { a: i * (1 - o), y: (1 - i) * 34 - o * 34 }; };
  return { KINDS, NAME, COLOR, ORDER, SPIN, LAST, draw, panel, time2t, length };
})();
if (typeof module !== 'undefined') module.exports = Stage;
