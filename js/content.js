/* ============================================================
   교체 가능한 콘텐츠 — 영상·오디오가 생기면 여기만 바꾸면 됩니다.
   ============================================================ */
const ASSETS = {
  logo: 'img/logo.png',
  banner: 'img/banner.jpg',
  breath: { calm:'img/breath-calm.png', spiky:'img/breath-spiky.png' },
  puffin: { normal:'img/puffin-normal.png', spiky:'img/puffin-spiky.png', max:'img/puffin-max.png', happy:'img/puffin-happy.png', snorkel:'img/puffin-snorkel.png' }
};
const YOUTUBE_CHANNEL = 'https://www.youtube.com/@divelogout';
const BREATH_AUDIO_URL = null; // 실제 호흡 녹음 파일 경로를 넣으면 합성음 대신 재생됩니다. 예: 'assets/breath.mp3'

const LOGS = [
  { no:'001', ep:'EP.01', title:'DEEP INTO SILENCE', sub:'나의 숨소리만 들리는 곳', location:'MUNSEOM, JEJU', category:'UNDERWATER ASMR',
    depth:'16.5', time:'42 min', pressure:'110 bar', image:'img/ep01.jpg', url: YOUTUBE_CHANNEL + '/videos',
    desc:'스쿠버다이빙 호흡기 소리를 담은 수중 ASMR부터 바닷속에서 소리가 전달되는 원리까지. 이어폰을 끼고 바닷속의 고요함을 함께 경험해 보세요.' },
];

const NOTIFS = [
  { app:'MESSAGE', t:'팀장님', b:'내일 회의 자료, 오늘 중으로 부탁해요', c:'#2F9E44', i:'msg' },
  { app:'MAIL', t:'받은편지함 24', b:'[긴급] 일정 변경 안내', c:'#1C7ED6', i:'mail' },
  { app:'SNS', t:'새 알림 12개', b:'회원님의 게시물에 댓글이 달렸습니다', c:'#D6336C', i:'heart' },
  { app:'CALENDAR', t:'10분 후 시작', b:'주간 업무 점검 회의', c:'#F08C00', i:'cal' },
  { app:'MESSAGE', t:'단체방 318', b:'이거 봤어? 지금 다들 난리야', c:'#2F9E44', i:'msg' },
  { app:'MAIL', t:'리마인더', b:'아직 답장하지 않은 메일이 있어요', c:'#1C7ED6', i:'mail' },
  { app:'SNS', t:'라이브 시작', b:'팔로우한 계정이 방송을 시작했어요', c:'#D6336C', i:'heart' },
];

/* Explore — 제주 바다에서 만날 수 있는 생물 (간단한 소개용). x·y는 화면 안 위치(%), w는 그림 크기(px) */
const CREATURES = [
  { id:'manta',  art:'manta',  name:'만타가오리', en:"Giant manta ray", text:'양쪽 지느러미를 펼치면 몇 미터에 이르는 거대한 가오리. 플랑크톤을 걸러 먹으며 날듯이 유영해요. 제주에서는 드물게 만나는 손님이에요.', x:3, y:2, w:300, swim:'glide' },
  { id:'turtle', art:'turtle', name:'푸른바다거북', en:"Green sea turtle", text:'제주 바다에서 가끔 모습을 보이는 바다거북. 숨을 쉬러 천천히 수면으로 올라가요. 만나면 거리를 두고 조용히 지켜봐 주세요.', x:60, y:8, w:230, swim:'drift' },
  { id:'chromis',art:'school', name:'자리돔', en:"Pearl-spot chromis", text:'제주 연안에서 큰 무리를 지어 사는 작은 물고기. 다이빙 내내 주변을 맴돌아요.', x:31, y:40, w:160, swim:'drift' },
  { id:'lion',   art:'lion',   name:'쏠배감펭', en:"Luna lionfish", text:'부채처럼 펼친 지느러미와 줄무늬가 특징. 가시에 독이 있어 가까이 가도 만지지 않아요.', x:82, y:36, w:116, swim:'hover' },
  { id:'box',    art:'box',    name:'노랑거북복', en:"Yellow boxfish", text:'노란 바탕에 검은 점이 박힌 상자 모양 물고기. 단단한 껍질 같은 몸으로 작은 지느러미를 파닥이며 느리게 헤엄쳐요.', x:12, y:50, w:62, swim:'hover' },
  { id:'blue',   art:'blue',   name:'파랑돔', en:"Neon damselfish", text:'몸 전체가 선명한 파란색인 작은 물고기. 산호 틈을 빠르게 오가요.', x:48, y:44, w:54, swim:'drift' },
  { id:'knob',   art:'knob',   name:'혹돔', en:"Asian sheepshead wrasse", text:'다 자란 수컷은 이마에 커다란 혹이 솟아요. 제주 바다 바위 지대에서 만날 수 있는 대형 어종이에요.', x:66, y:52, w:124, swim:'drift' },
  { id:'barred', art:'barred', name:'돌돔', en:"Barred knifejaw", text:'몸에 굵은 검은 세로 줄무늬가 있는 물고기. 제주 갯바위 주변에서 볼 수 있어요.', x:30, y:58, w:98, swim:'drift' },
  { id:'moon',   art:'moon',   name:'보름달물해파리', en:"Moon jellyfish", text:'투명한 갓 안에 네잎클로버 모양의 생식선이 비쳐 보여요. 우리 바다에서 가장 흔히 만나는 해파리예요.', x:41, y:3, w:96, swim:'jelly' },
  { id:'ghost',  art:'ghost',  name:'유령해파리', en:"Lion's mane jellyfish", text:'가늘고 긴 촉수를 커튼처럼 늘어뜨린 해파리. 촉수에 독이 있어서 보이면 멀찍이 피해 가요.', x:86, y:3, w:80, swim:'jelly' },
  { id:'squid',  art:'squid',  name:'한치', en:"Swordtip squid", text:'제주 여름 밤바다를 대표하는 오징어. 다리가 한 치(약 3cm)밖에 안 될 만큼 짧다고 해서 붙은 이름이에요. 몸이 투명하고, 빛을 따라 모여들어요.', x:57, y:60, w:96, swim:'hover' },
  { id:'horse',  art:'horse',  name:'해마', en:'Seahorse', text:'말처럼 생긴 머리를 들고 꼿꼿이 선 채 헤엄치는 물고기. 꼬리로 해초를 감아쥐고 쉬고, 알은 수컷이 배 주머니에서 품어요.', x:44, y:55, w:54, swim:'hover' },
  { id:'urchin', art:'urchin', name:'성게', en:'Sea urchin', text:'밤송이처럼 가시가 빽빽한 동그란 동물. 바위에 붙어 해조류를 갉아 먹으며 아주 천천히 움직여요.', x:36, y:88, w:70, swim:'none' },
  { id:'star',   art:'star',   name:'불가사리', en:'Starfish', text:'다섯 개의 팔로 바닥을 천천히 기어 다녀요. 팔이 끊어져도 다시 자라나요.', x:73, y:86, w:70, swim:'none' },
  { id:'nudi',   art:'nudi',   name:'갯민숭달팽이', en:'Sea slug (nudibranch)', text:'껍데기가 없는 바다 달팽이. 화려한 몸 색으로 독이 있다는 걸 알려요. 연산호 사이를 천천히 기어 다녀요.', x:48, y:84, w:80, swim:'none' },
];
const SPOTS = [
];
