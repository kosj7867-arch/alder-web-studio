// 진짜 농장용으로 바꿀 때
// 1. 아래 CROPS 와 SAY 에 농장의 체험, 요금, 달별 한 줄을 적어요.
// 2. data-say 가 붙은 버튼의 href 에 네이버 예약, sms:전화번호, 지도 주소를 넣고 data-say 를 지워요.
// 3. 네이버 예약 버튼을 빼려면 각 html 맨 위 data-booking="on" 을 "off" 로 바꿔요. 전화 예약 버튼으로 바뀌어요.
{
  const CROPS = {
    berry: { t: '딸기 따기', take: '500g', time: '1시간', won: '18,000원' },
    tomato: { t: '방울토마토 따기', take: '700g', time: '1시간', won: '12,000원' },
    apple: { t: '사과 따기', take: '2kg', time: '1시간 30분', won: '20,000원' },
    rest: { t: '체험을 쉬어요' }
  };
  const SAY = [
    ['berry', '눈 오는 날에도 하우스 안에서 따요.'],
    ['berry', '겨울 딸기가 한창이에요.'],
    ['berry', '하얀 꽃과 빨간 딸기를 같이 볼 수 있어요.'],
    ['berry', '소풍 오는 단체가 많아서 예약을 서둘러 주세요.'],
    ['berry', '마지막 딸기예요. 잼 만들기를 같이 해 보세요.'],
    ['tomato', '방울토마토를 따기 시작해요.'],
    ['tomato', '한낮은 더워서 아침 9시에 먼저 열어요.'],
    ['tomato', '딴 토마토를 올려 피자를 구워요.'],
    ['apple', '이른 사과부터 따요.'],
    ['apple', '과수원이 가장 붉은 달이에요.'],
    ['apple', '늦게 익는 사과를 따고 잼을 만들어요.'],
    ['rest', '딸기꽃이 피는 달이에요. 1월부터 다시 만나요.']
  ];
  const pick = document.getElementById('pick');
  if (pick) {
    const show = m => {
      const [k, say] = SAY[m - 1], v = { m: m + '월', say, ...CROPS[k] };
      pick.querySelectorAll('[data-f]').forEach(e => { e.textContent = v[e.dataset.f] || ''; });
      pick.toggleAttribute('data-off', k === 'rest');
      document.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === m));
    };
    show(new Date().getMonth() + 1);                 // 처음에는 오늘이 있는 달을 보여 줘요. 따로 고칠 것이 없어요
    document.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { show(+b.dataset.m); pick.scrollIntoView({ block: innerWidth < 860 ? 'start' : 'nearest' }); }));
  }

  const form = document.getElementById('make');
  if (form) {
    const v = id => document.getElementById(id).value;
    const write = () => { document.getElementById('text').textContent = `안녕하세요. ${v('f-w')} ${v('f-n') || 20}명이 ${v('f-m')}에 체험하고 싶어요. ${v('f-b')}. 가능한 날짜를 알려 주세요.`; };
    form.addEventListener('input', write); form.addEventListener('submit', e => e.preventDefault()); write();
  }

  const DEMO = {
    book: '예시 화면이라 예약은 되지 않아요. 만들 때 농장의 네이버 예약으로 이어 드려요.',
    call: '예시 화면이라 전화는 걸리지 않아요. 만들 때 농장 번호로 바로 걸리게 해요.',
    sms: '예시 화면이라 문자는 가지 않아요. 만들 때 이 글이 적힌 문자 창이 열리게 해요.',
    map: '예시 화면이라 길찾기는 열리지 않아요. 만들 때 농장 위치로 이어 드려요.'
  };
  const box = document.getElementById('notice'); let timer;
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-say]'); if (!a) return;
    e.preventDefault(); box.textContent = DEMO[a.dataset.say]; box.hidden = false;
    clearTimeout(timer); timer = setTimeout(() => { box.hidden = true; }, 4500);
  });
}
