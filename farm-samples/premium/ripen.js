// 첫 화면: 딸기가 초록에서 빨강으로 익으며 1일부터 60일까지 세고, 반으로 갈라져요.
// 저절로 한 번만 재생되고 마지막 모습에서 멈춰요. 그림을 누르면 다시 볼 수 있어요.
// 그림 72장은 3d 폴더에 있어요. 휴대폰은 m, 컴퓨터는 p 를 받아요. 못 받으면 갈라진 딸기 사진이 그대로 보여요.
{
  const hero = document.getElementById('hero'), day = document.getElementById('day'), cv = hero.querySelector('canvas'), ctx = cv.getContext && cv.getContext('2d');
  const N = 72, RIPE = 42, GROW = 3.8, HOLD = .35, OPEN = 1.7, AHEAD = 12;   // 초
  const size = Math.min(innerWidth, screen.width || innerWidth) < 700 ? 'm' : 'p';
  const raw = [], live = [], busy = []; let on = false, t = 0, last = 0, shown = -1, parts = 0, dead = false;

  const get = async n => {
    const list = await (await fetch(`3d/${size}${n}.json`)).json(), from = n ? 24 : 0;
    list.forEach((s, i) => { const b = atob(s), a = new Uint8Array(b.length); for (let j = 0; j < b.length; j++) a[j] = b.charCodeAt(j); raw[from + i] = new Blob([a], { type: 'image/avif' }); });
    parts++;
  };
  const decode = async i => {
    if (busy[i] || live[i] || !raw[i]) return;
    busy[i] = true;
    try { live[i] = await createImageBitmap(raw[i]); } catch { dead = true; }
    busy[i] = false;
  };
  const tend = i => {                                 // 지금 볼 그림 앞쪽만 풀어 두고 지나간 것은 버려요
    for (let k = i; k < Math.min(N, i + AHEAD); k++) decode(k);
    for (let k = 0; k < N; k++) if (live[k] && (k < i - 1 || k > i + AHEAD) && k !== shown) { live[k].close(); live[k] = null; }
  };
  const at = s => s < GROW ? s / GROW * RIPE : s < GROW + HOLD ? RIPE : Math.min(N - 1, RIPE + (s - GROW - HOLD) / OPEN * (N - 1 - RIPE));
  const draw = i => {
    if (!live[i]) return false;
    if (cv.width !== live[i].width) { cv.width = live[i].width; cv.height = live[i].height; }
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(live[i], 0, 0); shown = i;
    day.textContent = Math.max(1, Math.min(60, Math.round(1 + i / 40 * 59))); return true;
  };
  const stop = () => { on = false; hero.classList.remove('play'); day.textContent = 60; };   // 사진으로 돌아가기
  const frame = ms => {
    if (!on) return;
    const i = Math.round(at(t)); tend(i);
    if (dead) return stop();
    if (i === shown || draw(i)) { t += Math.min(.05, (ms - last) / 1000); }                   // 그림이 늦으면 기다려요
    last = ms;
    if (shown === N - 1) { on = false; return; }
    requestAnimationFrame(frame);
  };
  const play = () => { t = 0; shown = -1; on = true; last = performance.now(); day.textContent = 1; hero.classList.add('play'); requestAnimationFrame(frame); };

  if (ctx && window.createImageBitmap && window.fetch) {
    ctx.clearRect(0, 0, cv.width, cv.height); hero.classList.add('play'); day.textContent = 1;
    const slow = setTimeout(() => { if (!parts) stop(); }, 6000);
    get(0).then(async () => { clearTimeout(slow); await decode(0); if (dead) return stop(); play(); return get(1); }).catch(() => { clearTimeout(slow); stop(); });
    document.getElementById('stage').addEventListener('click', () => { if (!on && parts === 2 && !dead) play(); });
  }
}
