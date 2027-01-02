// 예시 화면 보호 장치: 우클릭·드래그 저장을 막습니다. 실제 농장 홈페이지를 만들 때는 이 파일과 protect.css 를 빼세요.
{
  const stop = e => e.preventDefault();
  document.addEventListener('contextmenu', stop);
  document.addEventListener('dragstart', stop);
  const mark = () => document.querySelectorAll('img,canvas,video').forEach(el => { el.draggable = false; el.setAttribute('draggable', 'false'); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mark); else mark();
}
