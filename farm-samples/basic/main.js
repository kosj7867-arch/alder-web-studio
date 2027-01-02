// 예시에서는 실제로 이어지지 않는다고 알려 줍니다.
// 진짜 농장용으로 바꿀 때: 각 링크의 href 에 네이버 예약, tel:전화번호, 지도 주소를 넣고 data-say 를 지우세요.
// 네이버 예약 버튼을 빼려면 index.html 맨 위 data-booking="on" 을 "off" 로 바꾸세요. 전화 예약 버튼으로 바뀝니다.
{
  const SAY = {
    book: '예시 화면이라 예약은 되지 않아요. 만들 때 농장의 네이버 예약으로 이어 드려요.',
    call: '예시 화면이라 전화는 걸리지 않아요. 만들 때 농장 번호로 바로 걸리게 해요.',
    map: '예시 화면이라 길찾기는 열리지 않아요. 만들 때 농장 위치로 이어 드려요.'
  };
  const box = document.getElementById('notice'); let timer;
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-say]'); if (!a) return;
    e.preventDefault(); box.textContent = SAY[a.dataset.say]; box.hidden = false;
    clearTimeout(timer); timer = setTimeout(() => { box.hidden = true; }, 4500);
  });
}
