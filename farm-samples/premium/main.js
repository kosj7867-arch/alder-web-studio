// 진짜 농장용으로 바꿀 때: data-say 가 붙은 버튼의 href 에 네이버 예약, tel:전화번호, 지도 주소를 넣고 data-say 를 지워요.
// 네이버 예약 버튼을 빼려면 각 html 맨 위 data-booking="on" 을 "off" 로 바꿔요. 전화 예약 버튼으로 바뀌어요.
{
  const DEMO = {
    book: '예시 화면이라 예약은 되지 않아요. 만들 때 농장의 네이버 예약으로 이어 드려요.',
    call: '예시 화면이라 전화는 걸리지 않아요. 만들 때 농장 번호로 바로 걸리게 해요.',
    map: '예시 화면이라 길찾기는 열리지 않아요. 만들 때 농장 위치로 이어 드려요.'
  };
  const box = document.getElementById('notice'); let timer;
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-say]'); if (!a) return;
    e.preventDefault(); box.textContent = DEMO[a.dataset.say]; box.hidden = false;
    clearTimeout(timer); timer = setTimeout(() => { box.hidden = true; }, 4500);
  });
}
