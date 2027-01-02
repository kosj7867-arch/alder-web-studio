// 첫 화면 영상: 저절로 한 번만 재생되고 마지막 장면에서 멈춰요. 그림을 누르면 다시 봐요.
// 좁은 화면은 phone, 넓은 화면은 pc 영상을 받아요. 영상을 못 틀면 마지막 장면 사진이 보여요.
{
  const f = document.getElementById('film'), v = f.querySelector('video'), n = matchMedia('(min-width:900px)').matches ? 'pc' : 'phone';
  const still = () => f.classList.add('still');
  const play = () => { const p = v.play(); if (p) p.catch(still); };
  v.addEventListener('error', still);
  f.addEventListener('click', e => { if (!e.target.closest('a') && v.ended) { v.currentTime = 0; play(); } });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) still();
  else { v.poster = `m/${n}-first.webp`; v.muted = true; v.src = `m/${n}.mp4`; play(); }
}
