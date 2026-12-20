(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const toast = document.getElementById("toast");
  const bgm = new Audio("assets/commute-bgm.mp3");
  const successSound = new Audio("assets/commute-success.mp3");
  const failureSound = new Audio("assets/commute-fail.mp3");
  const seatTakenSound = new Audio("assets/seat-taken.mp3");
  bgm.loop = true;
  bgm.volume = 0.52;
  successSound.volume = 0.82;
  failureSound.volume = 0.82;
  seatTakenSound.volume = 0.5;
  for (const audio of [bgm, successSound, failureSound, seatTakenSound]) audio.preload = "auto";
  function playAudio(audio) {
    audio.currentTime = 0;
    const playback = audio.play();
    if (playback && playback.catch) playback.catch(() => showToast("오디오 재생이 차단됐어요. 게임 화면을 클릭한 뒤 다시 시작해 주세요."));
  }
  function switchMusic(mode) {
    if (mode === "ride") {
      failureSound.pause();
      successSound.pause();
      seatTakenSound.pause();
      if (bgm.paused) playAudio(bgm);
      return;
    }
    bgm.pause();
    successSound.pause();
    seatTakenSound.pause();
    if (mode === "failure") playAudio(failureSound);
    else failureSound.pause();
  }
  function playSuccessSound() { playAudio(successSound); }
  function playSeatSound() { playAudio(seatTakenSound); }
  const W = canvas.width, H = canvas.height;
  // Each draw carries the complete sign so labels and seat checks stay in sync.
  function station(name, code, before, after, transfers = []) {
    const line = Math.floor(code / 100);
    const colors = {2:["#00A84F","#08723b"],3:["#EF7C1C","#A64F14"]};
    const [color,dark] = colors[line];
    return {name, code, before, after, beforeCode:code-1, afterCode:code+1,
      line:line+"호선", color, dark, transfer:transfers.map(([n,color])=>({n,color}))};
  }
  const stationPool = [
    station("홍대입구",239,"합정","신촌",[["공항","#0090D2"],["경의","#77C4A3"]]),
    station("강남",222,"역삼","교대",[["S","#D4003B"]]),
    station("신촌",240,"홍대입구","이대"),
    station("종로3가",329,"안국","을지로3가",[["1","#0052A4"],["5","#8B50A4"]]),
    station("잠실",216,"잠실나루","잠실새내",[["8","#E6186C"]]),
    station("합정",238,"당산","홍대입구",[["6","#CD7C2F"]]),
    station("성수",211,"뚝섬","건대입구"),
    station("건대입구",212,"성수","구의",[["7","#747F00"]]),
    station("역삼",221,"선릉","강남"),
    station("삼성",219,"종합운동장","선릉"),
    station("종합운동장",218,"잠실새내","삼성",[["9","#BDB092"]]),
    station("이대",241,"신촌","아현"),
    station("압구정",336,"옥수","신사"),
    station("안국",328,"경복궁","종로3가"),
    station("교대",223,"강남","서초",[["3","#EF7C1C"]])
  ];
  const passengerTypes = [
  {
    "k": 0,
    "id": "office",
    "label": "회사원",
    "item": "서류가방",
    "color": "#526da3",
    "destinations": [
      "강남",
      "종로3가",
      "홍대입구",
      "역삼",
      "삼성",
      "교대"
    ],
    "prep": "가방을 챙긴다"
  },
  {
    "k": 1,
    "id": "student",
    "label": "대학생",
    "item": "전공책",
    "color": "#477ac9",
    "destinations": [
      "신촌",
      "홍대입구",
      "종로3가",
      "이대",
      "건대입구",
      "교대"
    ],
    "prep": "책을 덮는다"
  },
  {
    "k": 2,
    "id": "camera",
    "label": "사진작가",
    "item": "카메라",
    "color": "#d79444",
    "destinations": [
      "홍대입구",
      "잠실",
      "신촌",
      "성수",
      "안국",
      "합정"
    ],
    "prep": "렌즈를 정리한다"
  },
  {
    "k": 3,
    "id": "shopper",
    "label": "쇼핑객",
    "item": "쇼핑백",
    "color": "#ca527e",
    "destinations": [
      "잠실",
      "홍대입구",
      "종로3가",
      "삼성",
      "압구정",
      "이대"
    ],
    "prep": "쇼핑백을 모은다"
  },
  {
    "k": 4,
    "id": "gym",
    "label": "야구팬",
    "item": "야구공",
    "color": "#f6efe6",
    "destinations": [
      "잠실",
      "강남",
      "종합운동장",
      "건대입구"
    ],
    "prep": "모자를 고쳐 쓴다"
  },
  {
    "k": 5,
    "id": "casual",
    "label": "일반승객",
    "item": "헤드폰",
    "color": "#738397",
    "destinations": stationPool.map(s => s.name),
    "prep": "헤드폰을 뺀다"
  },
  {
    "k": 6,
    "id": "dev",
    "label": "개발자",
    "item": "노트북",
    "color": "#6556a4",
    "destinations": [
      "강남",
      "종로3가",
      "성수",
      "역삼",
      "삼성"
    ],
    "prep": "노트북을 닫는다"
  },
  {
    "k": 7,
    "id": "art",
    "label": "미대생",
    "item": "화구통",
    "color": "#e86654",
    "destinations": [
      "홍대입구",
      "신촌",
      "이대",
      "건대입구",
      "안국"
    ],
    "prep": "화구통을 챙긴다"
  },
  {
    "k": 8,
    "id": "tour",
    "label": "여행객",
    "item": "캐리어",
    "color": "#31a7aa",
    "destinations": [
      "홍대입구",
      "종로3가",
      "잠실",
      "안국",
      "합정",
      "압구정"
    ],
    "prep": "손잡이를 뽑는다"
  },
  {
    "k": 9,
    "id": "med",
    "label": "의료인",
    "item": "구급가방",
    "color": "#41af99",
    "destinations": [
      "신촌",
      "잠실",
      "교대",
      "압구정",
      "역삼"
    ],
    "prep": "가방을 당긴다"
  },
  {
    "k": 10,
    "id": "music",
    "label": "버스커",
    "item": "기타",
    "color": "#a2444b",
    "destinations": [
      "홍대입구",
      "종로3가",
      "합정",
      "건대입구",
      "종합운동장"
    ],
    "prep": "기타를 고쳐 멘다"
  },
  {
    "k": 11,
    "id": "flower",
    "label": "꽃집직원",
    "item": "꽃다발",
    "color": "#438351",
    "destinations": [
      "강남",
      "잠실",
      "성수",
      "압구정",
      "종합운동장"
    ],
    "prep": "꽃을 품에 안는다"
  }
];
  const actions = ["문 쪽을 살핀다", "가방을 정리한다", "휴대폰을 확인한다", "잠시 졸고 있다"];
  const dayNames = ["월요일", "화요일", "수요일", "목요일", "금요일"];
  const baseSeconds = 15, hintSeconds = 5;
  const roles = [
    {name:"대학생", route:"등굣길", verb:"등교", color:"#abd8ff", avatar:1, line:"1교시 전에 잠깐이라도 눈을 붙이고 싶다…"},
    {name:"직장인", route:"출근길", verb:"출근", color:"#baf1cf", avatar:0, line:"아침 회의 전에 잠깐이라도 앉아 가고 싶다…"}
  ];
  let role = roles[1];
  function chooseRole(index) {
    role = roles[index];
    document.querySelector(".top-note").lastChild.textContent = " " + role.route + " 생존 훈련";
    document.title = role.route + " · 앉을래 말래, 애매하긴 해";
  }
  chooseRole(1);
  const state = {
    screen: "title", day: 0, score: 0, misses: 0,
    timeLeft: baseSeconds, focus: 0, passengers: [], lastTick: 0,
    result: null, savedBest: Number(localStorage.getItem("sitBest") || 0), flash: 0,
    hover: -1, clickButton: null, help: false
  };

  const rand = n => Math.floor(Math.random() * n);
  const pick = xs => xs[rand(xs.length)];
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const roundRect = (c, x, y, w, h, r) => {
    c.beginPath(); c.roundRect(x, y, w, h, r);
  };

  const seatCount=14, seatScale=1.24;
  function seatBox(i){
    const row=Math.floor(i/7), col=i%7;
    return {row,col,x:612+(col-3)*152,y:row?439:267,w:56,h:78};
  }

  function showToast(text) {
    toast.textContent = text; toast.classList.add("show");
    clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove("show"), 1250);
  }

  let remainingStations = [];
  let currentStation;
  let previousStart;
  let eventDays=[], roundSeconds=baseSeconds, caller;
  function assignSpecials(){
    const riders=state.passengers;
    const pool=pick([true,false])?riders.filter(p=>p.destination===currentStation.name)
                                      :riders.filter(p=>p.destination!==currentStation.name);
    caller=pick(pool.length?pool:riders);
    caller.action=2;
    delete caller.nextAction;
    caller.line=pick([caller.destination+"에서 만나자!",caller.destination+"에 도착하면 전화할게.", "나 "+caller.destination+"에서 내려."]);
    if(state.day>0){
      const rider=pick(riders.filter(p=>p!==caller && p.destination===currentStation.name));
      rider.action=3;
      rider.nextAction=0;
      rider.changeAt=3;
    }
  }
  function newRound() {
    duel=null;
    // Only a new weekday draws a station and restores all three attempts.
    state.misses=0; state.car=1; transfer=null;
    const options = remainingStations.filter(s => s !== currentStation &&
      (remainingStations.length !== stationPool.length || s !== previousStart));
    currentStation = pick(options);
    if (remainingStations.length === stationPool.length) previousStart = currentStation;
    remainingStations.splice(remainingStations.indexOf(currentStation), 1);
    state.event=eventDays[state.day];
    roundSeconds=baseSeconds+(state.event==="delay"?2:0);
    fillCar();
    commotion=null;
    villain=villains.find(v=>v.day===state.day);
    sceneAge=0;
    if(villain){
      // Leave the deduction clues and all genuine departures intact.
      const candidates=state.passengers.filter(p=>p!==caller && p.destination!==currentStation.name && p.cueAt===undefined);
      if(candidates.length)commotion=pick(candidates);
    }
  }
  function fillCar(){
    state.timeLeft=roundSeconds;
    const targetStation = currentStation.name;
    // Keep early rounds approachable even at less common destinations.
    const eligible = passengerTypes.filter(t => t.destinations.includes(targetStation));
    const seats = Array.from({length:seatCount}, (_,i) => i);
    const reserved = new Set();
    for (let j=0; j<[3,3,2,2,2][state.day]+(state.event==="crowd"?2:0); j++) {
      reserved.add(seats.splice(rand(seats.length),1)[0]);
    }
    const others=passengerTypes.filter(t=>t.destinations.some(d=>d!==targetStation));
    state.passengers = Array.from({ length: seatCount }, (_, i) => {
      const type = pick(reserved.has(i) ? eligible : others);
      const destination = reserved.has(i) ? targetStation : pick(type.destinations.filter(d=>d!==targetStation));
      const isTarget = destination === targetStation;
      const fake = .12 + state.day * .04 + ([3,8].includes(type.k) ? .16 : 0);
      const action = Math.random() < (isTarget ? .82 : fake)
        ? (Math.random() < (type.k===8 ? .85 : type.k===3 ? .15 : .45) ? 0 : 1)
        : (Math.random() < ([1,9].includes(type.k) ? .75 : .25) ? 3 : 2);
      return { type, destination, action, id: i, left: false };
    });
    // Stagger transitions, preserving the sampled final clue and destination.
    for (const p of state.passengers) {
      p.changed = -1;
      if (Math.random() < .28) {
        p.nextAction = p.action;
        p.action = p.action < 2 ? pick([2,3]) : (p.action===2 ? 3 : 2);
        p.changeAt = state.timeLeft * (.35 + Math.random()*.48);
      }
    }
    assignSpecials();
    // Stagger the true departure and lookalikes, leaving time for the call hint.
    const leaving=pick(state.passengers.filter(p=>p!==caller && p.destination===targetStation));
    const decoys=state.passengers.filter(p=>p.destination!==targetStation && p!==caller);
    const count=1+Math.min(decoys.length,[0,1,1,2,2][state.day]);
    const slot=rand(count);
    for(let i=0;i<count;i++){
      const rider=i===slot?leaving:decoys.splice(rand(decoys.length),1)[0];
      rider.cueAt=1.8+i*2.5+Math.random()*.55;
      if(rider.changeAt===3)continue;
      rider.action=2;
      delete rider.nextAction;
    }
    state.focus = rand(seatCount);
    state.lastTick = performance.now();
  }
  function startGame() {
    switchMusic("ride");
    shuffleWeek(); intro=0;
    eventDays=[null,null,"delay","crowd",null];
    for(let i=4;i>2;i--){
      const j=2+rand(i-1);
      [eventDays[i],eventDays[j]]=[eventDays[j],eventDays[i]];
    }
    remainingStations = stationPool.slice();
    state.screen = "play"; state.day = 0; state.score = 0; state.help = false;
    newRound();
  }
  function selectedPassenger() { return state.passengers[state.focus]; }

  let duel=null, spaceUnlock=0;
  const raceMs=3000;
  const specialIndex=passengerTypes.length;
  const villains=[
    {day:2,label:"파란 모자 소동꾼",race:true,draw:drawVillain,
      details:[[0,"등장","수요일 · 통로에 계속 서 있어요"],[1,"행동","단소로 주변 승객을 놀라게 해요"],[2,"공략","빈자리 클릭 → 준비 후 Space 연타!"]]},
    {day:3,label:"시선 강탈자",race:false,draw:drawPerformer,
      details:[[0,"등장","목요일 · 칸을 옮길 때까지 머물러요"],[1,"행동","큰 목소리와 몸짓으로 시선을 끌어요"],[2,"공략","빈자리를 클릭하면 경쟁 없이 착석!"]]}
  ];
  let commotion=null, villain=null, sceneAge=0;
  const vacant=()=>commotion!==null && sceneAge>=2 && !commotion.taken && !commotion.vacated;
  const levels=[
    {label:"쉬움",goal:7}, {label:"보통",goal:10}, {label:"어려움",goal:14}
  ];
  const readyMs=1700;
  function canClaim(){
    return state.screen==="play" && !duel && !transfer && !intro && vacant();
  }
  function claimVacancy(){
    if(!canClaim())return;
    state.focus=commotion.id;
    commotion.vacated=true;
    if(!villain.race){attemptSeat();return;}
    selectedPassenger().raced=true;

    toast.classList.remove("show");
    const level=levels[Math.floor(state.day/2)];
    duel={level,start:performance.now()+readyMs,taps:0,last:-Infinity,share:50};
  }
  function updateDuel(now){
    const elapsed=now-duel.start;
    if(elapsed<0)return;
    const progress=Math.min(1,elapsed/raceMs);
    const pressure=(duel.level.goal-1)*progress;
    duel.share=clamp(Math.round(50+4*(duel.taps-pressure)),0,100);
    if(progress<1)return;
    if(elapsed<raceMs+900)return;
    const won=duel.share>50;
    duel=null;
    state.lastTick=now;
    spaceUnlock=now+450;
    attemptSeat(!won);
  }
  let transfer=null;
  function retryInPlace(reason){
    if(++state.misses>=3){
      endingStart=performance.now(); state.screen="over";
      switchMusic("failure");
      return;
    }
    state.timeLeft=roundSeconds;
    state.lastTick=performance.now();
    for(const rider of state.passengers)rider.changed=-1;

    showToast(reason+" · 같은 칸에서 다시 도전 · 남은 기회 "+(3-state.misses)+"회");
  }
  function nextCar(reason){
    state.misses++;
    toast.classList.remove("show");
    const old=document.createElement("canvas");
    old.width=W;old.height=400;
    old.getContext("2d").drawImage(canvas,0,-205);
    state.car++;
    villain=null;
    commotion=null;
    fillCar();
    transfer={old,reason,elapsed:0};
  }
  function cueDuration(){return [1.8,1.6,1.4,1.2,1][state.day];}
  function cueAge(p){
    return p.cueAt===undefined ? -1 : roundSeconds-state.timeLeft-p.cueAt;
  }
  function attemptSeat(lost=false) {
    if (state.screen !== "play" || intro>0) return;
    const p = selectedPassenger();
    if(p===commotion && vacant()){claimVacancy();return;}
    state.flash = 1;
    if(p.taken && state.timeLeft>0){showToast("이미 찬 자리예요. 다른 승객을 선택하세요.");return;}
    if(lost)p.taken=true;
    if (!p.taken && (p.vacated || p.destination === currentStation.name)) {
      playSeatSound();
      const age=cueAge(p);
      const caught=!p.raced && age>=0 && age<=cueDuration()+.75;
      const points=p.vacated?100:300-state.misses*100+(caught?100:0);
      state.score += points;
      toast.classList.remove("show");
      state.result = { kind: "day", points, caught, passenger: p, station: currentStation.name };
      intro=duration+(p.vacated?0:1);
      if (state.day === 4 && state.score > state.savedBest) {
        state.savedBest = state.score;
        localStorage.setItem("sitBest", String(state.score));
      }
      return;
    }
    retryInPlace(lost?"\uC606 \uC2B9\uAC1D\uC774 \uBA3C\uC800 \uC549\uC558\uC5B4\uC694":"\uC544\uC9C1 \uB0B4\uB9AC\uC9C0 \uC54A\uC544\uC694");
  }

  function moveFocus(dx, dy) {
    if (state.screen !== "play" || intro>0) return;
    const b = seatBox(state.focus);
    state.focus=clamp(b.row+dy,0,1)*7+(b.col+dx+7)%7;
  }

  function drawBg() {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#172128"); g.addColorStop(.47, "#20292c"); g.addColorStop(1, "#121c22");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Subtle tiled platform wall, with the station board as the visual anchor.
    ctx.strokeStyle = "rgba(214,230,221,.055)"; ctx.lineWidth = 1;
    for (let y = 82; y < 607; y += 58) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    for (let y = 82, row = 0; y < 607; y += 58, row++) {
      const offset = row % 2 ? 44 : 0;
      for (let x = offset; x < W; x += 88) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 58); ctx.stroke();
      }
    }
    ctx.fillStyle = "rgba(211,231,218,.045)"; ctx.fillRect(0, 598, W, 7);
    ctx.fillStyle = "#111920"; ctx.fillRect(0, 726, W, 34);
    ctx.fillStyle = "rgba(226,237,226,.055)"; ctx.fillRect(0, 726, W, 1);
  }
  function text(str, x, y, size, color = "#f2f4f1", weight = 500, align = "left") {
    ctx.font = `${weight} ${size}px Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
    ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(str, x, y);
  }
  function pill(x, y, w, h, label, bg, fg, size = 12) {
    ctx.fillStyle = bg; roundRect(ctx, x, y, w, h, h / 2); ctx.fill(); text(label, x + w / 2, y + h / 2, size, fg, 700, "center");
  }
  function drawHud() {
    ctx.fillStyle = "rgba(8,14,22,.34)"; ctx.fillRect(0, 0, W, 76);
    text(role.route, 36, 25, 15, role.color, 700);
    text(dayNames[state.day], 36, 50, 20, "#f4f5f1", 800);
    const progressX = 147, progressW = 260;
    for (let i = 0; i < 5; i++) {
      const x = progressX + i * 52;
      ctx.fillStyle = i < state.day ? "#9bd9b2" : (i === state.day ? "#eeb477" : "#354654");
      roundRect(ctx, x, 39, 37, 4, 2); ctx.fill();
      text(["월", "화", "수", "목", "금"][i], x + 18, 57, 9, i === state.day ? "#f3f2e9" : "#7d8a95", 600, "center");
    }
    text("\uD0D0\uC0C9 \uC2DC\uAC04", 640, 18, 10, "#8ea1ac", 600, "center");
    text(`${Math.ceil(state.timeLeft)}\uCD08`, 640, 40, 18, state.timeLeft <= 3 ? "#ffad68" : "#f4f5f1", 800, "center");
    ctx.fillStyle = "#283946"; roundRect(ctx, 568, 57, 144, 5, 3); ctx.fill();
    ctx.fillStyle = state.timeLeft <= 3 ? "#f19c6d" : "#b5e5c6";
    roundRect(ctx, 568, 57, Math.max(0, 144 * state.timeLeft / roundSeconds), 5, 3); ctx.fill();
    text("점수", 1011, 23, 10, "#8ea1ac", 600);
    text(String(state.score).padStart(4, "0"), 1011, 50, 19, "#f4f5f1", 800);
    text(`남은 기회  ${3-state.misses} / 3`, 1128, 23, 13, "#eceddf", 700);
    for (let i = 0; i < 3; i++) {
      const x = 1128 + i * 25;
      ctx.beginPath(); ctx.arc(x + 5, 50, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < 3 - state.misses ? "#f2a879" : "#34424d"; ctx.fill();
      if (i < 3 - state.misses) { ctx.beginPath(); ctx.arc(x + 5, 50, 2.2, 0, Math.PI * 2); ctx.fillStyle = "#593d3a"; ctx.fill(); }
    }
  }
  function drawStation() {
    const sign = currentStation;
    // Hanging station sign inspired by Seoul Metro platform signage.
    ctx.strokeStyle = "rgba(206,219,210,.52)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(254, 75); ctx.lineTo(254, 94); ctx.moveTo(1026, 75); ctx.lineTo(1026, 94); ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,.28)"; roundRect(ctx, 35, 101, 1210, 78, 16); ctx.fill();
    ctx.fillStyle = sign.color; roundRect(ctx, 36, 92, 1208, 78, 16); ctx.fill();
    ctx.strokeStyle = "rgba(245,247,237,.34)"; ctx.lineWidth = 1; roundRect(ctx, 36, 92, 1208, 78, 16); ctx.stroke();
    ctx.fillStyle = sign.dark; roundRect(ctx, 46, 102, 393, 58, 10); ctx.fill();
    ctx.fillStyle = sign.dark; roundRect(ctx, 841, 102, 393, 58, 10); ctx.fill();
    // Central white station-name plate and route number.
    ctx.fillStyle = "rgba(0,0,0,.27)"; roundRect(ctx, 429, 86, 422, 96, 42); ctx.fill();
    ctx.fillStyle = "#f2f0e9"; roundRect(ctx, 424, 82, 432, 96, 42); ctx.fill();
    ctx.strokeStyle = sign.color; ctx.lineWidth = 5; roundRect(ctx, 424, 82, 432, 96, 42); ctx.stroke();
    ctx.fillStyle = sign.color; ctx.beginPath(); ctx.arc(482, 130, 29, 0, Math.PI * 2); ctx.fill();
    text(sign.code, 482, 131, 16, "#ffffff", 800, "center");
    text(currentStation.name, 649, 130, 25, "#17221d", 850, "center");
    // Neighbor stations, line name, and transfer colors.
    text("\uC774\uC804 \uC5ED", 67, 118, 8, "rgba(255,255,255,.72)", 600);
    text(sign.before, 67, 143, 16, "#ffffff", 750);
    text(sign.beforeCode, 417, 143, 9, "rgba(255,255,255,.72)", 600, "right");
    text("\uB2E4\uC74C \uC5ED", 873, 118, 8, "rgba(255,255,255,.72)", 600);
    text(sign.after, 873, 143, 16, "#ffffff", 750);
    text(sign.afterCode, 1215, 143, 9, "rgba(255,255,255,.72)", 600, "right");
    pill(1058, 107, 66, 20, sign.line, "rgba(255,255,255,.17)", "#ffffff", 9);
    sign.transfer.forEach((line, i) => {
      const x = 1132 + i * 31;
      ctx.fillStyle = line.color; ctx.beginPath(); ctx.arc(x + 10, 117, 10, 0, Math.PI * 2); ctx.fill();
      text(line.n, x + 10, 117, line.n.length > 1 ? 6 : 9, "#ffffff", 800, "center");
    });
    const eventLabel=state.event==="delay"?"열차 지연   ·   탐색 시간 +2초":
      state.event==="crowd"?"단체 하차   ·   최소 하차 인원 +2명":"짐을 든 채 문 쪽으로 몸을 기울이는 승객을 찾아보세요";
    if(commotion && !commotion.vacated){
      const hint=vacant()?(villain.race?"빈자리 클릭 또는 B → Space 연타!":"모두 한눈판 사이! 빈자리 클릭 또는 B로 바로 착석"):"주변 승객을 주목하세요!";
      pill(281,179,718,26,villain.label+" 등장  ·  "+hint,"#ffdc91","#152838",16);
    }
    else pill(281,181,718,23,"난이도 "+(state.day+1)+" / 5    ·    "+eventLabel,"#132630",state.event?"#ffda86":"#d9e4dc",14);
  }
  // A week's art is sampled independently from its stations.
  const themes = [
    {name:"한강의 아침",ambient:"#66cafa",accent:"#d1e6e2",sky:"#56b8e9",haze:"#fbf4cb",far:"#74b2c9",near:"#397ca3",light:"#ffe392"},
    {name:"비 내리는 도심",ambient:"#5278a5",accent:"#9ab6d1",sky:"#394974",haze:"#b9d7df",far:"#617fa0",near:"#2c405f",light:"#ffd286"},
    {name:"노을빛 철교",ambient:"#ff9854",accent:"#f3b381",sky:"#ff835d",haze:"#ffe29a",far:"#dd8268",near:"#7a4055",light:"#ffeda9"},
    {name:"벚꽃길",ambient:"#ff98c2",accent:"#ffe1e1",sky:"#aab6ed",haze:"#fff2ed",far:"#aca3c5",near:"#72587a",light:"#ffb7cf"},
    {name:"네온 야경",ambient:"#ab83ff",accent:"#b397ea",sky:"#16153b",haze:"#9b59b6",far:"#503e89",near:"#202351",light:"#5bf7ee"}
  ];
  let week=[], intro=0;
  function shuffleWeek(){
    const last=week[0], pool=themes.slice();
    week=[];
    while(pool.length){
      const available=week.length ? pool : pool.filter(t=>t!==last);
      week.push(pool.splice(pool.indexOf(pick(available)),1)[0]);
    }
  }
  const artCache=new Map();
  function backdrop(t){
    if(artCache.has(t)) return artCache.get(t);
    const layer=document.createElement("canvas");
    layer.width=W; layer.height=H;
    const c=layer.getContext("2d"), k=themes.indexOf(t);
    function rect(x,y,w,h,color,r=0){
      c.fillStyle=color;
      if(r){roundRect(c,x,y,w,h,r);c.fill();}
      else c.fillRect(x,y,w,h);
    }
    function disk(x,y,r,color){
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    }
    function stroke(x,y,u,v,w,color){
      c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
    }
    let seed=32;
    function random(n){seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n);}
    const sky=c.createLinearGradient(0,210,0,431);
    sky.addColorStop(0,t.sky);sky.addColorStop(.57,t.sky);sky.addColorStop(1,t.haze);
    rect(0,76,W,534,t.near);
    rect(0,205,W,395,sky);
    for(let i=0;i<62;i++){
      const x=random(W), y=210+random(161);
      if(k===4)rect(x,y,2,2,"#fffada");
      else rect(x,y,random(58)+8,random(5)+2,"#ffffff35");
    }
    if(k!==1){
      const x=[212,0,944,755,360][k];
      disk(x,374,32,"#fff4bf45");disk(x,374,23,k===4?"#f9e7ff":"#fff8ca");
      if(k===4)disk(x+8,368,19,t.sky);
    }
    for(let j=0;j<2;j++){
      for(let x=0;x<W;){
        const w=14+random(27),y=402+j*9-random([29,54,22,20,53][k]);
        const color=j?t.near:t.far;
        rect(x,y,w,440-y,color);
        rect(x+4,y-4,8,4,color);
        if(k===4)rect(x,y,w,2,random(2)?t.light:"#ff79c9");
        for(let u=x+4;u<x+w-3;u+=7)
          for(let v=y+5;v<416;v+=8)
            if(random(3)===0)rect(u,v,4,3,k===1||k===4?t.light:"#ffffff60");
        x+=w+2;
      }
    }
    if(k===0||k===2){
      rect(0,409,W,27,k===0?"#58b9d3":"#ffab6d");
      for(let i=0;i<150;i++)rect(random(W),410+random(23),random(38),2,t.light);
      for(let x=0;x<W;x+=140){
        rect(x,403,7,26,t.near);
        if(k===2){
          stroke(x,403,x+70,372,4,t.near);stroke(x+70,372,x+140,403,4,t.near);
          for(let j=1;j<10;j++)rect(x+j*14,403,2,-6*Math.min(j,10-j),t.near);
        }
      }
      rect(0,402,W,5,t.near);
    }
    if(k===3){
      for(let x=0;x<W;x+=96){
        stroke(x,436,x+9,385,7,"#593e5b");
        for(let j=0;j<35;j++)disk(x+random(88)-38,375+random(28),6+random(9),["#db739d","#f59eba","#ffd0da","#fff0ee"][Math.floor(j/9)]);
      }
      for(let i=0;i<110;i++)rect(random(W),350+random(83),5,3,"#ffe5f0");
    }
    if(k===1)for(let i=0;i<470;i++){
      const x=random(W),y=210+random(218);
      stroke(x,y,x-3,y+random(12)+4,1.5,"#d3f5ff8c");
    }
    artCache.set(t,layer);
    return layer;
  }
  // Time remaining, in seconds. Swap rounds only while the doors are shut.
  const duration=3.1, closed=1.4, opening=.4;
  const thoughts=[
    ["벌써 월요일이라고?", "아직 화요일밖에 안 됐어?", "반만 버티자…", "내일만 버티면 된다…", "퇴근까지 몇 시간 남았지?"],
    ["1교시 신청한 나 누구냐…", "오늘은 휴강 아니겠지…", "공강이 필요해…", "과제 제출했나…?", "수업 끝나면 바로 놀러 간다!"]
  ];
  function advanceDoors(seconds){
    const next=Math.max(0,intro-seconds);
    if(intro>closed && next<=closed){
      if(state.day===4){
        intro=0;
        endingStart=performance.now(); state.screen="clear";
        switchMusic(null);
        playSuccessSound();
        return;
      }
      state.day++;
      newRound();
    }
    intro=next;
  }
  function ease(t){
    t=clamp(t,0,1);
    return t*t*(3-2*t);
  }
  function dayCard(){
    const shut=ease(Math.min((1.8-intro)/.4,intro/opening));
    if(shut<=0) return;
    ctx.save();
    function box(x,y,w,h,r,color){
      ctx.fillStyle=color;roundRect(ctx,x,y,w,h,r);ctx.fill();
    }
    const metal=ctx.createLinearGradient(0,0,0,H);
    ["#8598a4","#e2e9ea","#a5bac4","#d4dfe2","#758794"].forEach((v,i)=>metal.addColorStop(i/4,v));
    for(const side of [-1,1]){
      ctx.save();
      ctx.translate(640+side*640*(1-shut),0);ctx.scale(side,1);
      box(0,0,642,H,0,metal);
      box(0,0,10,H,0,"#172630");box(10,0,4,H,0,"#ffffff99");
      box(60,107,518,400,42,"#566975");
      box(64,111,510,392,38,"#192e3a");
      const glass=ctx.createLinearGradient(0,120,0,490);
      glass.addColorStop(0,"#355769");glass.addColorStop(1,"#162730");
      box(73,120,492,374,30,glass);
      for(const x of [265,344]){
        ctx.fillStyle="#ffffff0b";ctx.beginPath();ctx.moveTo(x,120);
        ctx.lineTo(x+49,120);ctx.lineTo(x-109,494);ctx.lineTo(x-158,494);ctx.fill();
      }
      box(10,547,630,32,0,currentStation.color);
      box(10,584,630,5,0,currentStation.color);
      box(10,721,630,39,0,"#465865");
      for(let j=0;j<3;j++){
        ctx.strokeStyle="#fff9dc";ctx.lineWidth=4;ctx.beginPath();
        ctx.moveTo(69+j*20,554);ctx.lineTo(60+j*20,563);ctx.lineTo(69+j*20,572);ctx.stroke();
      }
      ctx.restore();
    }
    if(intro<=closed && intro>=opening){
      const theme=week[state.day];
      ctx.globalAlpha=Math.min(1,(closed-intro)*10,(intro-opening)*10);
      box(341,157,598,338,30,"#0d1b25");
      box(350,166,580,320,24,"#172d39");
      pill(558,190,164,30,"DAY  0"+(state.day+1)+"   /   05",theme.accent,"#11202a",15);
      text(dayNames[state.day],640,264,40,"#fffbed",850,"center");
      text(theme.name,640,308,19,theme.accent,700,"center");
      box(476,355,328,4,2,"#4b6370");
      box(476,355,82*state.day,4,2,role.color);
      dayNames.forEach((name,i)=>{
        const x=476+i*82, color=i<=state.day?role.color:"#6e8490";
        box(x-9,348,18,18,9,color);
        if(i===state.day)box(x-4,353,8,8,4,"#162d38");
        text(name[0],x,386,15,color,700,"center");
      });
      text("“"+thoughts[role.avatar][state.day]+"”",640,441,24,"#fffbed",700,"center");
    }
    ctx.restore();
    pill(535,650,210,36,"ENTER   건너뛰기","#243a47","#f2f7f8",15);
  }
  function drawCoach() {
    const x = 82, y = 205, w = 1116, h = 388;
    function shade(top, height, colors) {
      const gradient=ctx.createLinearGradient(0,top,0,top+height);
      colors.forEach((color,i)=>gradient.addColorStop(i/(colors.length-1),color));
      return gradient;
    }
    ctx.save();
    ctx.shadowColor="rgba(10,24,43,.36)";
    ctx.shadowOffsetY=5; ctx.shadowBlur=11;
    ctx.fillStyle=shade(y,h,["#e1eef1","#b5c9d0","#93abb8"]);
    roundRect(ctx,x,y,w,h,20); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(213,232,222,.26)"; ctx.lineWidth = 1.2; roundRect(ctx, x, y, w, h, 20); ctx.stroke();
    ctx.fillStyle = shade(y+12,84,["#7793a0","#abc3cb"]); roundRect(ctx, x + 12, y + 12, w - 24, 84, 11); ctx.fill();
    ctx.fillStyle = "#a9c6bd"; ctx.globalAlpha = .65;
    for (let j = 0; j < 7; j++) {
      const wx = seatBox(j).x-36;
      ctx.fillStyle = j % 2 ? "#506f81" : "#56798b"; roundRect(ctx, wx, y + 22, 128, 60, 6); ctx.fill();
      ctx.fillStyle = "rgba(207,228,213,.12)"; ctx.fillRect(wx + 4, y + 26, 120, 2);
      ctx.fillStyle = j % 2 ? "#c6a379" : "#718c8a";
      ctx.beginPath(); ctx.arc(wx + 18, y + 64, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(wx + 11, y + 72, 14, 9);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = shade(y+119,140,["#526e7e","#92adb7","#536e7d"]); roundRect(ctx, x + 12, y + 119, w - 24, 140, 13); ctx.fill();
    ctx.fillStyle = "rgba(221,238,229,.16)"; ctx.fillRect(x + 22, y + 185, w - 44, 3);
    ctx.fillStyle = shade(y+274,100,["#607d8d","#91aab6","#7e98a6"]); roundRect(ctx, x + 10, y + 274, w - 20, 100, 12); ctx.fill();
    ctx.fillStyle = "#aec4ca"; roundRect(ctx, x + 14, y + 286, w - 28, 3, 2); ctx.fill();
    for(const edge of [x-3,x+w-17]){
      ctx.fillStyle=shade(y+150,93,["#526b7d","#89a5b3","#526b7d"]);
      roundRect(ctx,edge,y+150,20,93,7); ctx.fill();
    }
    // Apply ambient light before painting seats, characters and thoughts.
    ctx.save();
    ctx.globalAlpha=.15;
    ctx.fillStyle=week[state.day].ambient;
    roundRect(ctx,x,y,w,h,20); ctx.fill();
    ctx.restore();
    ctx.strokeStyle=shade(y,h,["#ffffffbb","#ffffff36","#142c4555"]);
    ctx.lineWidth=2; roundRect(ctx,x+1,y+1,w-2,h-2,19); ctx.stroke();
    for(let i=0;i<seatCount;i++){
      const b=seatBox(i);
      ctx.fillStyle=shade(b.y+b.h+3,8,["#10233145","#10233100"]);
      roundRect(ctx,b.x-2,b.y+b.h+3,b.w+4,8,4);ctx.fill();
    }
  }
  function drawCommotion(){
    const b=seatBox(commotion.id), t=sceneAge, dir=b.col<3?1:-1;
    const approach=ease(t/1.3);
    const x=b.x+28-dir*(66+112*(1-approach)+13*Math.sin(t*4));
    const step=Math.sin(t*13);
    ctx.save();
    ctx.globalAlpha=ease(t/.25);
    ctx.translate(x,390-3*Math.abs(step));ctx.scale(dir,1);
    villain.draw(0,0,.91,step);
    ctx.restore();
  }
  function drawPerformer(x,y,scale,step){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    const skin="#e6a47c", ink="#191f2c", shirt="#a9d6ea";
    function box(x,y,w,h,c,r=3){ctx.fillStyle=c;roundRect(ctx,x,y,w,h,r);ctx.fill();}
    function arm(x,y,u,v,c,w){
      ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap="round";
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    }
    for(const side of [-1,1]){
      box(side*8-6,15,12,21,ink);
      box(side*9-7,33,15,5,"#566678");
      const hand=side*24, h=side>0?-13+step*6:12-step*6;
      arm(side*12,-2,side*21,4,shirt,9);
      arm(side*21,4,hand,h,shirt,8);
      box(hand-4,h-4,9,10,skin,4);
    }
    box(-16,-8,32,30,shirt,6);
    box(-15,18,30,4,"#303b4b");
    box(-4,18,8,4,"#bcaf89",1);
    arm(-7,-6,1,0,"#5185a6",3);arm(1,0,8,-6,"#5185a6",3);
    for(let i=3;i<18;i+=5)box(0,i,2,2,"#5185a6");
    box(-13,-34,28,27,skin,10);
    box(-14,-38,29,12,ink,6);box(-14,-31,6,13,ink);
    arm(-6,-29,5,-35,ink,6);
    for(const a of [-4,7])arm(a,-21,a+4,-22,ink,2);
    box(1,-17,8,6+step,"#752e40");
    text("♪",36,-18+step*4,19,"#ffdb75",900,"center");
    text("♫",-30,-20-step*3,16,"#89e9ff",900,"center");
    ctx.restore();
  }
  function drawVillain(x,y,scale,step){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    const dark="#141d30", skin="#ffbd8e";
    function box(x,y,w,h,c,r=3){ctx.fillStyle=c;roundRect(ctx,x,y,w,h,r);ctx.fill();}
    function stroke(x,y,u,v,w,c){
      ctx.lineCap="round";ctx.lineWidth=w;ctx.strokeStyle=c;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    }
    for(const side of [-1,1]){
      const foot=side*(8+5*step);
      stroke(side*8,14,foot,33,11,dark);
      box(foot-6,31,16,6,"#536682");
      box(foot-6,36,16,2,"#bad1dc");
    }
    box(-18,-9,36,31,dark,9);
    for(let i=0;i<4;i++)box(-16,-8+i*7,32,6,"#314974");
    stroke(4,-6,4,18,1,"#849cc2");
    box(-12,-32,28,26,skin,11);
    box(-14,-29,8,19,dark);
    box(-16,-38,32,14,"#20acfa",8);
    box(-16,-28,40,5,"#0874c4");
    stroke(-6,-19,16,-19,3,dark);
    for(const a of [0,11])box(a,-22,9,8,dark);
    stroke(-15,-1,-13,12,10,dark);
    stroke(-13,12,13,0,8,dark);
    stroke(11,-10,33,15,6,"#81532b");
    stroke(11,-10,33,15,4,"#ffd082");
    for(const a of [4,12,18])stroke(10+a,-8+a,13+a,-11+a,1,dark);
    stroke(14,6,25,7,7,skin);
    stroke(12,1,17,-3,7,skin);
    for(const a of [-1,0,1])stroke(24,-10+a*7,34+step*3,-10+a*12,3,"#ffdb75");
    ctx.restore();
  }
  // Portraits use a shared 56 x 78 seat coordinate system.
  function portrait(k,x,y,scale,action=-1,stride=0,lift=0,look=0) {
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
    const ink="#192336", white="#fff6dd", skin=["#ffd0a7","#f3af83","#c98260"][k%3];
    const hair=["#302634","#753f36","#402c2d","#aa5137"][k%4];
    const coat=passengerTypes[k].color;
    function box(x,y,w,h,c,r=2){ctx.fillStyle=c;roundRect(ctx,x,y,w,h,r);ctx.fill();}
    function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
    function line(x,y,u,v,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();}
    for(const a of [-1,1]){
      const step=a*stride;
      box(22+a*10+step,57,12,17+step,"#38475e",5);
      box(21+a*10+step,69+step,14,6,white,3);
    }
    if([1,3,7,11].includes(k))box(10,9,36,43,hair,14);
    box(7,34,42,31,coat,12);
    box(14,38,28,25,"#ffffff24",8);
    if(k===0){line(22,37,28,48,white,5);line(34,37,28,48,white,5);line(28,42,28,54,"#ff6156",4);}
    if(k===4)for(let i=16;i<44;i+=6)box(i,40,2,20,"#375996");
    if(k===9) {box(13,42,11,4,white);box(17,39,3,10,white);}
    ctx.save();ctx.translate(look*5+(action===0?4:0),action===3?4:0);
    if(action===3){ctx.translate(28,24);ctx.rotate(.23+.08*Math.sin(state.timeLeft*3+x));ctx.translate(-28,-24);}
    dot(28,21,17,hair);dot(13,26,4,skin);dot(43,26,4,skin);box(13,12,30,27,skin,12);
    box(12,6,32,12,hair,6);line(15,19,24,12,hair,6);
    if([2,4,7,8,10].includes(k)){
      box(11,4,34,13,coat,7);box(k===4?17:7,13,k===4?34:42,5,k===7?"#ef635d":coat,3);
      if(k===4)text("S",28,10,10,ink,900,"center");
      if(k===7)dot(32,4,3,"#ef635d");
    }
    for(let a of [-1,1]){
      const u=28+a*7;
      if([1,6,0].includes(k)){dot(u,25,6,ink);dot(u,25,4.6,skin);box(26,24,4,2,ink);}
      if(action===3)line(u-2,26,u+2,26,ink);
      else dot(u+(action===0?2:0),action===2?27:25,1.8,ink);
      box(u-3,30,6,2,"#e98069");
      if(k===5||k===10)box(24+a*16,18,8,14,"#ffbc51",4);
    }
    line(27,33,29,33,ink,1.4);ctx.restore();
    ctx.save();ctx.translate(0,(action===1?-5:0)-lift*8);
    switch(k){
      case 0:box(22,46,13,9,ink);box(11,50,34,17,"#995333");box(11,50,34,8,"#c98149");box(26,56,5,5,"#ffd566");break;
      case 1:for(let a of [0,1]){box(10+a*18,48,18,18,"#4abdac");box(11+a*18,47,15,16,white);for(let j=51;j<61;j+=4)box(14+a*18,j,9,1,"#9d998a");}break;
      case 2:box(11,48,34,19,ink,4);box(13,49,30,5,white);dot(29,58,10,ink);dot(29,58,7,"#85cece");dot(29,58,5,"#284471");dot(31,56,2,white);break;
      case 3:for(let a of [0,1]){let u=8+a*17;box(u+4,43+a*4,12,13,white,6);box(u+6,45+a*4,8,10,coat);box(u,49+a*4,21,17,a?"#ffca45":"#fd5378");}break;
      case 4:line(40,63,49,30,"#f6c574",6);dot(20,56,11,white);for(let a of [-1,1])line(20+a*5,50,20+a*3,62,"#d54440");break;
      case 5:box(19,43,18,24,ink,4);box(21,45,14,18,"#98dcee");dot(28,54,3,white);break;
      case 6:box(10,45,36,21,"#a7bbca",3);dot(28,55,4,white);box(7,63,42,4,"#e1eef9");break;
      case 7:line(44,65,49,23,white,8);line(45,59,48,31,"#324453",8);dot(22,55,13,"#ffdc94");["#ff5749","#359aac","#459b54"].forEach((c,i)=>dot(15+i*6,54-i%2*5,3,c));dot(26,60,3,ink);break;
      case 8:box(21,40,14,18,ink);box(24,43,8,10,coat);box(12,48,32,21,"#ffb238",5);for(let j=18;j<43;j+=7)box(j,51,3,15,"#da7727");box(28,53,10,6,white);break;
      case 9:box(12,48,32,20,white,4);box(20,56,16,4,"#ed5050");box(26,50,4,16,"#ed5050");break;
      case 10:line(23,59,51,27,"#cb844d",6);dot(18,60,11,"#f1a149");dot(26,52,9,"#f1a149");dot(23,55,5,ink);line(26,52,50,26,white,1);break;
      case 11:for(let j=0;j<5;j++){let u=12+j*8,v=51-j%2*6;line(u,v,28,68,"#67b668",4);dot(u,v,7,j%2?"#ffd34e":"#ff6687");dot(u,v,2,white);}line(23,62,33,62,white,4);
    }
    ctx.restore();
    if(action===2 && k!==5){
      box(3,39,13,19,3===k?"#342337":ink,3);
      box(5,41,9,13,"#9edfff");
    }
    const hands=(action===1?52:58)-lift*8;
    dot(10,hands,4,skin);dot(46,hands,4,skin);
    ctx.restore();
  }
  function thought(b,p,focused) {
    const age = p.changed - state.timeLeft;
    const dir = b.row ? -1 : 1;
    const phase = (roundSeconds-state.timeLeft)*3+p.id;
    ctx.save();
    ctx.translate(b.x+28,b.y+(b.row?100:(state.screen==="practice"?-32:-22)));
    const pulse=age>=0 && age<.75 ? Math.sin(Math.PI*age/.75) : 0;
    ctx.scale(1+.04*pulse,1+.04*pulse);
    function circle(x,y,r,c){
      ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
    function rect(x,y,w,h,r,c){
      ctx.fillStyle=c;roundRect(ctx,x,y,w,h,r);ctx.fill();
    }
    const paper=focused?"#a5ffce":"#fff9ea", ink="#20324b";
    circle(-8,dir*18,3.4,paper);circle(-4,dir*23,1.9,paper);
    rect(-24,-9,48,21,11,paper);
    circle(-11,-3,11,paper);circle(1,-5,11,paper);circle(13,-2,10,paper);
    switch(p.action){
      case 0:
        rect(4,-11,13,20,2,ink);
        rect(6,-9,9,16,1,"#69b8b3");
        rect(10,-9,1.6,16,0,ink);
        for(const x of [-14,-5]){
          rect(x-4,-7,9,14,5,ink);
          rect(x-2.5,-5.5,6,11,3,"white");
          circle(x+1.2+Math.sin(phase)*.6,0,2.6,ink);
        }
        break;
      case 1:
        rect(-9,-10,15,10,4,ink);rect(-6,-8,9,6,2,paper);
        rect(-15,-5,27,15,4,ink);rect(-13,-3,23,11,2,"#ed9553");
        rect(-13,1,23,2,1,ink);rect(-4,0,5,5,1,"#fff1aa");
        text("✦",14,-6,13,"#bd5831",900,"center");
        break;
      case 2:
        rect(-14,-11,14,21,3,ink);rect(-12,-8,10,14,1,"#9ecbff");
        rect(-5,-8,22,13,5,"#3367b9");
        for(let j=0;j<3;j++)circle(j*5+1,-1-Math.max(0,Math.sin(phase*2-j))*2,1.6,"white");
        break;
      case 3:
        for(let j=0;j<3;j++)text("Z",-11+j*11,4-j*4+Math.sin(phase+j),11+j*3,"#61569e",900,"center");
    }
    ctx.restore();
  }
  function drawPassenger(i) {
    const b = seatBox(i), p = state.passengers[i], focused = i === state.focus;
    // One shared deep navy upholstery color keeps all seat rows consistent.
    const seatColor = "#1b2a49";
    ctx.fillStyle = focused ? "rgba(189,239,207,.19)" : "#3d525c";
    roundRect(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 10); ctx.fill();
    if (focused) {
      ctx.strokeStyle = "#c2f0d2"; ctx.lineWidth = 3; roundRect(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 10); ctx.stroke();
    }
    ctx.fillStyle = seatColor; roundRect(ctx, b.x + 4, b.y + 9, b.w - 8, b.h - 18, 9); ctx.fill();
    ctx.strokeStyle = "rgba(177,198,225,.36)"; ctx.lineWidth = 1; roundRect(ctx, b.x + 4, b.y + 9, b.w - 8, b.h - 18, 9); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.08)"; roundRect(ctx, b.x + 8, b.y + 13, b.w - 16, 5, 3); ctx.fill();
    if(p.taken){
      portrait(1,b.x,b.y,1,2);
      pill(b.x-3,b.y+58,62,21,"착석 완료","#ff9c85","#172631",11);
      return;
    }
    if(focused && (duel || intro>closed || state.screen==="clear"))return;
    if(p===commotion && sceneAge>1.3){
      if(vacant()){
        ctx.strokeStyle="#ffdb75";ctx.lineWidth=3;
        roundRect(ctx,b.x,b.y,b.w,b.h,9);ctx.stroke();
        pill(b.x-2,b.y+25,60,27,"빈자리","#ffdb75","#18283a",14);
      }else{
        const flee=ease((sceneAge-1.3)/.7);
        ctx.save();ctx.globalAlpha=1-flee;
        portrait(p.type.k,b.x+(b.col<3?-1:1)*62*flee,b.y-14*flee,1,-1,flee);
        ctx.restore();
        text("!",b.x+48,b.y+8,23,"#ffdb75",900,"center");
      }
      return;
    }
    const age=cueAge(p);
    if(age>=0 && age<cueDuration()){
      const u=age/cueDuration(), real=p.destination===currentStation.name;
      const lift=ease(u/.26)*(1-ease((u-(real ? .76 : .38))/.24));
      const side=b.col<3?-1:1;
      const turn=side*ease((u-.25)/.24)*(1-ease((u-.79)/.21));
      const lean=real?turn:0;
      ctx.save();
      ctx.translate(b.x+28+5*lean,b.y+74-6*Math.abs(lean));
      ctx.rotate(.08*lean);
      portrait(p.type.k,-28,-74,1,-1,0,lift,real?turn:turn*.25);
      ctx.restore();
    }else portrait(p.type.k,b.x,b.y,1,p.action);
    if(p===caller){
      pill(b.x-2,b.y+(b.row?87:-35),60,26,"통화 중","#ffce70","#152839",14);
    }else thought(b,p,focused);
  }
  function drawDeparture(){
    const b=seatBox(state.focus), p=selectedPassenger();
    if(p.vacated || state.screen==="clear" || (!duel && p.raced))return;
    const elapsed=duel?(performance.now()-duel.start+readyMs)/1000:duration+1-intro;
    const stand=ease(elapsed/.24), aisle=ease((elapsed-.22)/.32);
    const walk=ease((elapsed-.48)/.65), step=Math.sin(6*Math.PI*walk);
    const door=b.col<3?58:1166;
    const x=b.x+(door-b.x)*walk;
    const y=b.y-12*stand+(364-b.y)*aisle-3*Math.abs(step);
    if(walk<1){
      ctx.save();
      ctx.globalAlpha=1-ease((walk-.72)/.28);
      portrait(p.type.k,x-7*(1-aisle),y-9*(1-aisle),seatScale-.47*aisle,-1,step*4);
      ctx.restore();
    }
    if(duel && aisle===1)pill(b.x-2,b.y+27,60,24,"빈자리","#ffdf84","#132735",14);
  }
  function drawDuel(){
    const now=performance.now(), elapsed=now-duel.start;
    const ready=elapsed<0, done=elapsed>=raceMs, win=duel.share>50;
    const mint="#a4f3cf", coral="#ffa28c";
    ctx.fillStyle="#081523f7"; roundRect(ctx,154,517,972,211,24);ctx.fill();
    const heading=ready?"돌발 경쟁! 스페이스바 준비":done?(win?"자리 경쟁 승리!":"옆 승객이 먼저 앉았어요"):"스페이스바 연타!";
    pill(187,536,149,36,duel.level.label+" · "+duel.level.goal+"회 목표","#35475c","#ffe5a9",16);
    text(heading,640,554,29,done&&!win?coral:"#ffffff",850,"center");
    pill(974,536,113,36,ready?"준비":done?"종료":((raceMs-elapsed)/1000).toFixed(1)+"초","#30465a","#ffdf84",19);
    text("나   "+duel.share+"%",202,593,22,mint,800);
    text((100-duel.share)+"%   옆 승객",1078,593,22,coral,800,"right");
    ctx.save();roundRect(ctx,202,616,876,26,13);ctx.clip();
    ctx.fillStyle=coral;ctx.fillRect(202,616,876,26);
    ctx.fillStyle=mint;ctx.fillRect(202,616,876*duel.share/100,26);ctx.restore();
    ctx.fillStyle="#fff";ctx.fillRect(638,610,4,38);
    pill(327,666,141,37,"SPACE",now-duel.last<95?mint:"#e8f1fa","#122337",19);
    text("3초 동안 연타 · 50% 초과 시 승리",490,685,19,"#edf5ff",700);
    text(duel.taps+"회",950,685,21,mint,800,"right");
  }
  function drawPlayer(rival=false) {
    const b = seatBox(state.focus);
    const rivalSit=rival && duel.share<=50?ease((performance.now()-duel.start-raceMs)/650):0;
    const px=b.x+b.w/2+(rival?(b.col===6?-53:53)*(1-rivalSit):0), start=398;
    const elapsed=duration-intro;
    const sit=rival?rivalSit:state.screen==="clear"?1:intro>closed?ease(elapsed/.52):0;
    const py=start+(b.y+30-start)*sit-(duel?(rival?Math.abs(Math.sin(performance.now()/115))*5:performance.now()-duel.last<95?6:0):0);
    if(sit>0 && !rival){
      const glow=ease((elapsed-.32)/.18);
      ctx.save();ctx.globalAlpha=glow;
      const caught=state.result.caught;
      pill(px-(caught?86:44),b.y-29-10*glow,caught?172:88,29,(caught?"순간 포착! ":"")+`+${state.result.points}점`,"#143944","#ffdf84",17);
      for(const side of [-1,1])text("✦",px+side*(17+9*glow),b.y+28-14*glow,21,"#ffe789",800,"center");
      ctx.restore();
    }
    ctx.save();
    ctx.translate(px,py+5*sit);
    ctx.scale(1+.46*sit,1+.46*sit);
    ctx.translate(-px,-py);
    ctx.fillStyle = "rgba(7,13,19,.4)"; ctx.beginPath(); ctx.ellipse(px, py + 15, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f4b377"; ctx.beginPath(); ctx.arc(px, py - 5, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rival?"#fa785f":role.color; roundRect(ctx, px - 8, py + 3, 16, 19, 6); ctx.fill();
    ctx.fillStyle = "#243845"; roundRect(ctx, px - 9, py + 19, 7, 9, 3); ctx.fill(); roundRect(ctx, px + 2, py + 19, 7, 9, 3); ctx.fill();
    ctx.strokeStyle = "#f4c08c"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py + 5); ctx.lineTo(px + 9, py + 10); ctx.stroke();
    ctx.fillStyle=role.avatar?"#3d75bf":"#945633";
    roundRect(ctx,px-7,py+7,14,12,role.avatar?5:2);ctx.fill();
    if(sit>.8){
      for(const side of [-1,1]){
        ctx.fillStyle="#394d62";roundRect(ctx,px+side*6-5,py+16,10,9,3);ctx.fill();
        ctx.fillStyle="#fff4de";roundRect(ctx,px+side*6-4,py+24,8,4,2);ctx.fill();
      }
    }
    ctx.restore();
    if(rival) pill(px-25,py-38,50,19,"옆 승객","#ffa28c","#142630",12);
    else if(sit===0) pill(px-16,py-38,32,19,"나",role.color,"#142630",13);
  }
  function drawGameScene() {
    drawBg();
    const theme=week[state.day];
    // Paint the scenery first.
    if (document.body.style.getPropertyValue("--outside") !== theme.near)
      document.body.style.setProperty("--outside",theme.near);
    const scene=backdrop(theme);
    ctx.save();
    const sky=ctx.createLinearGradient(0,76,0,610);
    sky.addColorStop(0,theme.sky);
    sky.addColorStop(.62,theme.sky);
    sky.addColorStop(1,theme.near);
    ctx.fillStyle=sky;
    ctx.fillRect(0,76,W,534);
    ctx.drawImage(scene,0,320,W,114,0,406,W,204);
    ctx.fillStyle="#0c1b2d45";
    ctx.fillRect(0,76,W,534);
    ctx.restore();
    if(transfer){
      const shift=W*(1-ease(transfer.elapsed/.78));
      ctx.drawImage(transfer.old,shift-W,205);
      ctx.save();ctx.translate(shift,0);
    }
    drawCoach();
    if(transfer)ctx.restore();
    drawHud(); drawStation();
    pill(771,23,178,32,theme.name,theme.accent,"#111a29",16);
    if(transfer){ctx.save();ctx.translate(W*(1-ease(transfer.elapsed/.78)),0);}
    for(const rider of state.passengers){
      const b=seatBox(rider.id), x=b.x+28, y=b.y+39;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(seatScale,seatScale);
      ctx.translate(-x,-y);
      drawPassenger(rider.id);
      ctx.restore();
    }
    if(transfer){
      ctx.restore();
      pill(348,359,584,70,transfer.reason+"  ·  "+state.car+"호차로 이동  →  남은 기회 "+(3-state.misses)+"회","#102337f7","#ffe3a4",21);
    }
    if(duel || intro>closed)drawDeparture();
    if(!transfer)drawPlayer();
    if(commotion)drawCommotion();
    if(duel){drawPlayer(true);drawDuel();return;}
    const p = selectedPassenger(), b = seatBox(state.focus);
    ctx.fillStyle = "#314650"; roundRect(ctx, 36, 610, 380, 111, 12); ctx.fill();
    pill(56, 648, 130, 25, "\uBC29\uD5A5\uD0A4 / WASD", "#405762", "#e3ece6", 9);
    text("\uC2B9\uAC1D \uC120\uD0DD", 198, 661, 11, "#c0cbc6", 600);
    text(state.car+"호차",56,632,15,"#fff",700);
    const enabled=state.misses<2;
    const {x,y,w,h}=carButton;
    ctx.fillStyle=enabled?(carHover?"#ffe6a9":"#ffd17b"):"#445866";
    roundRect(ctx,x,y,w,h,12);ctx.fill();
    text(enabled?"다음 칸  →":"이동 불가",x+w/2,y+18,18,enabled?"#182c38":"#c9d4db",800,"center");
    text(enabled?"기회 1회 사용":"남은 기회 1회",x+w/2,y+40,13,enabled?"#58421c":"#c9d4db",650,"center");
    text("순간 포착 +100점",267,695,14,"#ffdf84",700);
    pill(56, 683, 94, 24, "SPACE", "#c2ebce", "#172631", 9);
    text("\uC790\uB9AC \uC7A1\uAE30", 164, 695, 11, "#c0cbc6", 600);
    ctx.fillStyle = "rgba(10,17,25,.9)"; roundRect(ctx, 432, 610, 812, 111, 12); ctx.fill();
    ctx.strokeStyle = "rgba(198,224,209,.14)"; roundRect(ctx, 432, 610, 812, 111, 12); ctx.stroke();
    text("\uC120\uD0DD\uD55C \uC2B9\uAC1D", 454, 632, 11, "#8fa3ad", 650);
    text(`${b.row === 0 ? "\uCC3D\uAC00" : "\uD1B5\uB85C"} ${b.col + 1}\uBC88`, 1222, 632, 11, "#9aadb3", 550, "right");
    if (state.timeLeft <= hintSeconds && !caller.taken) {
      pill(846,650,98,30,"통화 중","#ffce70","#152839",15);
      const seat=seatBox(caller.id);
      text((seat.row?"아래":"위")+" "+(seat.col+1)+"번",957,665,15,"#ffda86",650);
      text("“"+caller.line+"”",846,700,19,"#fff3d8",700);
    } else {
      text(caller.taken?"다른 승객의 행동을 살펴보세요":"남은 시간 5초에 통화 힌트 공개",846,675,16,"#a7bac4",600);
    }
    if(p.taken){text("이미 자리를 잡은 승객",466,680,20,"#ffa28c",700);return;}
    if(p===commotion && vacant()){
      text(villain.label+" 옆 빈자리",466,658,21,"#ffdc91",800);
      text(villain.race?"Space로 경쟁 시작 · 승리 시 100점":"Space로 바로 착석 · 100점",466,692,16,"#fff",600);
      return;
    }
    portrait(p.type.k,462,640,.96,p.action);
    text(p.type.label, 528, 658, 21, "#f0f2eb", 800);
    text(`${p.type.item}  \u00b7  ${(p===caller?"통화하고 있다":p.action===1?p.type.prep:actions[p.action])}`, 528, 692, 15, "#c5d4cd", 600);

  }

  const lessons = [
    {station:"종합운동장", title:"소지품부터 살펴봐",
     hint:"오늘은 야구 경기 날! 야구공을 들고 짐을 챙기는 승객을 찾아봐.",
     cards:[[0,1],[4,1],[2,3]], answer:1,
     why:"야구팬이 내렸어. 같은 가방 그림이라도 역과 소지품이 어울리는지 확인해."},
    {station:"신촌", title:"통화 속에서 목적지를 찾아봐",
     hint:"노란 통화 표시를 확인해. 짐을 챙겨도 계속 타는 승객이 있어.",
     cards:[[1,2],[3,1],[0,0]], answer:0,
     why:"대학생은 신촌에서 만나기로 했어. 실전에서는 5초가 남으면 하단에 통화 내용이 떠."},
    {station:"강남", title:"잠에서 깬 순간을 놓치지 마",
     hint:"돌발 · 열차 지연으로 실전에서는 2초가 늘어나. 졸다가 문 쪽을 보는 승객을 찾아봐.",
     cards:[[5,3],[8,0],[0,3]], answer:2,
     why:"회사원이 졸다 깨서 문을 봤어. 실전에서는 다시 잠드는 승객도 있으니 다른 단서도 살펴봐."}
  ];
  let lesson;
  function practice(step=0){
    state.screen="practice";
    lesson={step,focus:0,feedback:"",done:false,started:performance.now()};
    toast.classList.remove("show");
  }
  function awake(){return lesson.step!==2 || performance.now()-lesson.started>=1600;}
  function submitLesson(){
    const q=lessons[lesson.step];
    if(lesson.done){
      if(lesson.step===lessons.length-1) startGame();
      else practice(lesson.step+1);
      return;
    }
    if(!awake()){lesson.feedback="잠깐! 누가 먼저 잠에서 깨는지 지켜봐.";return;}
    lesson.done=lesson.focus===q.answer;
    lesson.feedback=lesson.done?q.why:[
      "가방 그림만으론 부족해. 유니폼과 야구공을 찾아봐.",
      "문을 확인하는 행동은 페이크일 수 있어. 신촌에서 만나자는 말을 찾아봐.",
      "처음부터 문을 본 승객과 새로 깨어난 승객을 구분해 봐."
    ][lesson.step];
  }
  function drawPractice(){
    drawBg();
    const q=lessons[lesson.step], mint="#baf1cf", muted="#bfd0d7";
    pill(87,52,186,38,"연습  0"+(lesson.step+1)+"  /  03","#344d58",mint,17);
    text("시간 제한 없음   ·   점수와 기회에 영향 없음",295,71,16,muted,600);
    pill(1000,52,192,38,"ESC   처음으로","#314651","#fff",16);
    text(q.title,640,143,34,"#fffaf0",850,"center");
    text(q.hint,640,193,19,muted,600,"center");
    pill(514,225,252,43,"이번 역   "+q.station,"#176c53","#ffffff",21);
    q.cards.forEach(([k,a],i)=>{
      const x=130+i*350, active=lesson.focus===i;
      const action=lesson.step===2 && i===2 && awake()?0:a;
      ctx.fillStyle=active?"#345356":"#253844";
      roundRect(ctx,x,298,320,238,20);ctx.fill();
      if(active){ctx.strokeStyle=mint;ctx.lineWidth=3;ctx.stroke();}
      text(String(i+1),x+26,325,18,muted,750);
      portrait(k,x+104,337,2,action);
      thought({x:x+132,y:361,row:0},{changed:-1,id:i,action},active);
      text(passengerTypes[k].label+"  ·  "+passengerTypes[k].item,x+160,510,18,"#fff",700,"center");
      if(lesson.step===1 && i===0)pill(x+216,314,85,30,"통화 중","#ffce70","#192d37",15);
    });
    const tip=lesson.step===1?"“신촌에서 만나자. 곧 도착해!”":"말풍선은 행동 단서야. 소지품과 함께 판단해 봐.";
    text(lesson.feedback||tip,640,579,19,lesson.done?mint:"#ffdb96",650,"center");
    pill(440,619,400,61,lesson.done?(lesson.step===2?"실전 시작   ↵":"다음 연습   →"):"자리 잡기   ↵",mint,"#162934",21);
    text("← →  또는 클릭으로 선택     ·     SPACE 로 확인",640,713,16,muted,600,"center");
  }
  function selectLesson(i){
    if(!lesson.done){lesson.focus=(i+3)%3;lesson.feedback="";}
  }
  function practiceClick(x,y){
    if(y>=52&&y<=90&&x>=1000&&x<=1192){state.screen="title";return;}
    if(y>=619&&y<=680&&x>=440&&x<=840)submitLesson();
    else if(y>=298&&y<=536)for(let i=0;i<3;i++){
      if(x>=130+i*350&&x<=450+i*350)selectLesson(i);
    }
  }
  let entry=0;
  const menuItems=["게임 설명서","승객 도감","연습하기"];
  function home(){
    commotion=null;duel=null;transfer=null;intro=0;state.screen="title";
    toast.classList.remove("show");
    switchMusic(null);
  }
  document.querySelector(".brand").addEventListener("click",ev=>{
    ev.preventDefault();ev.currentTarget.blur();home();
  });
  function cardIndex(x,y){
    if(y>=644 && y<=721){
      if(x>=680 && x<=936)return specialIndex;
      if(x>=948 && x<=1204)return specialIndex+1;
    }
    const c=Math.floor((x-680)/134),r=Math.floor((y-99)/183);
    return c>=0&&c<4&&r>=0&&r<3&&x-680-c*134<=122&&y-99-r*183<=167?r*4+c:-1;
  }
  function menuIndex(x,y){
    const i=Math.floor((x-70)/175);
    return i>=0&&i<3&&y>=617&&y<=675&&x-70-i*175<=164?i:-1;
  }
  function openBook(index=0){entry=index;state.screen="book";}
  const guide=[
    ["01","내릴 사람 찾기","전광판의 역 이름과 승객의 소지품을 비교해 봐.","월요일부터 금요일까지 매일 앉으면 성공!"],
    ["02","짧은 동작 관찰하기","짐을 든 채 문 쪽으로 몸까지 기울이면 하차 신호!","바로 맞히면 100점 추가. 마지막 5초엔 통화 힌트도 나와."],
    ["03","자리 선택하기","방향키나 WASD로 이동하거나 승객을 클릭해.","Space를 한 번 눌러 자리를 선택해."],
    ["04","빌런 옆 빈자리","빈자리 클릭 또는 B! 수요일엔 3초간 Space 연타로 경쟁해.","목요일엔 바로 착석! 칸을 옮기면 빌런이 사라져."],
    ["05","같은 칸에서 재도전","매일 기회 3회. 오답, 시간 초과, 경쟁 패배 때마다","기회가 하나 줄고 같은 칸에서 다시 시작해."],
    ["06","다음 칸으로 이동하기","‘다음 칸’ 버튼으로 기회 하나를 써서 승객을 바꿔.","마지막 기회에는 이동할 수 없어."]
  ];
  function drawInfo(){
    drawBg();
    const book=state.screen==="book", mint="#baf1cf", sub="#bbced9";
    text(book?"승객 도감":"게임 설명서",70,74,36,"#fff",850);
    pill(1020,48,190,48,"←  첫 화면    Esc","#324855",mint,17);
    if(book){
      const special=villains[entry-specialIndex];
      const rider=passengerTypes[entry];
      text("승객을 클릭하거나 ← → 키로 넘겨 보세요.",680,61,16,sub,600);
      ctx.fillStyle="#203646";roundRect(ctx,70,135,535,507,26);ctx.fill();
      pill(97,159,105,33,"No. "+String(entry+1).padStart(2,"0"),"#395363",mint,16);
      if(special)special.draw(338,264,2.6,0);
      else portrait(entry,265,161,2.6,1);
      text(special?special.label:rider.label,338,401,31,"#fff",850,"center");
      const details=special?special.details:
        [[0,"소지품",rider.item],[1,"준비 행동",rider.prep],[2,"목적지 후보",rider.destinations.length===stationPool.length?"모든 역":rider.destinations.join(" · ")]];
      for(const [i,label,value] of details){
        text(label,104,466+i*61,16,mint,700);
        text(value,216,466+i*61,i===2?16:20,"#fff",650);
      }
      drawRoster(entry);
      text(special?"같은 칸에서 재도전해도 빌런은 남아 있어요.":"목적지 후보와 행동, 통화 내용을 함께 살펴보세요.",70,691,17,sub,600);
    }else{
      guide.forEach(([n,title,a,b],i)=>{
        const x=70+i%2*580,y=127+Math.floor(i/2)*158;
        ctx.fillStyle="#203646";roundRect(ctx,x,y,558,140,18);ctx.fill();
        pill(x+23,y+20,48,30,n,"#385764",mint,16);
        text(title,x+85,y+36,22,"#fff",800);
        text(a,x+26,y+79,18,sub,550);
        text(b,x+26,y+108,18,sub,550);
      });
      pill(70,628,272,60,"승객 도감  →","#354f60",mint,20);
      pill(358,628,272,60,"연습하기  →",mint,"#142630",20);
    }
  }
  function drawRoster(active=-1){
    passengerTypes.forEach((t,i)=>{
      const x=680+i%4*134,y=99+Math.floor(i/4)*183;
      ctx.fillStyle=i===active?"#416b67":"#243946";roundRect(ctx,x,y,122,167,16);ctx.fill();
      if(i===active){ctx.strokeStyle="#baf1cf";ctx.lineWidth=3;ctx.stroke();}
      portrait(i,x+19,y+7,1.5);
      text(t.label,x+61,y+144,16,"#e1eee4",700,"center");
    });
    villains.forEach((v,i)=>{
      const x=680+i*268;
      ctx.fillStyle=active===specialIndex+i?"#416b67":"#243946";
      roundRect(ctx,x,644,256,77,16);ctx.fill();
      ctx.strokeStyle="#ffdc91";ctx.lineWidth=2;ctx.stroke();
      v.draw(x+40,682,.83,0);
      text("스페셜 빌런",x+86,669,13,"#ffdc91",800);
      text(v.label,x+86,696,18,"#fff",800);
    });
  }
  function drawCaption(str,y){
    ctx.save();
    ctx.font='700 61px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.lineJoin="round";ctx.lineWidth=5;ctx.strokeStyle="#11131d";
    ctx.fillStyle="#fff";ctx.shadowColor="#040817";ctx.shadowOffsetY=5;ctx.shadowBlur=4;
    let x=101;
    [...str].forEach((letter,i)=>{
      if(letter===" "){x+=19;return;}
      ctx.save();ctx.translate(x,y+[0,-4,2,-2,3][i%5]);
      ctx.rotate([-.08,.04,-.035,.07,-.04][i%5]);
      if(letter==="★")ctx.scale(.62,.62);
      ctx.strokeText(letter,0,0);ctx.fillText(letter,0,0);ctx.restore();
      x+=64;
    });
    ctx.restore();
  }
  function drawTitle() {
    drawBg();
    ctx.save();
    ctx.fillStyle = "rgba(210,233,218,.035)"; ctx.fillRect(0, 0, W, H);
    drawRoster();
    ctx.restore();
    pill(69, 100, 145, 28, "MORNING RUSH · 01", "rgba(185,239,207,.12)", "#c0efd0", 10);
    drawCaption("앉을래 말래",190);
    drawCaption("애매하긴 해★",264);
    text(role.line, 71, 329, 17, "#c5d1ce", 500);
    text("누가 다음 역에서 내릴지 맞혀보세요.", 71, 357, 17, "#c5d1ce", 500);
    text("오늘의 주인공",70,395,14,"#d2e0df",700);
    text("← → 선택    ·    SPACE 시작",584,395,13,"#adc1c7",600,"right");
    roles.forEach((r,i)=>{
      const x=70+i*264, active=r===role;
      ctx.fillStyle=active?r.color:"#253946";
      roundRect(ctx,x,415,250,98,15);ctx.fill();
      portrait(r.avatar,x+14,424,1);
      text(r.name,x+86,448,21,active?"#142630":"#e7f0ee",800);
      text(r.route,x+86,480,16,active?"#305466":r.color,650);
      if(active) pill(x+188,430,48,24,"선택","#203949",r.color,12);
    });
    ctx.fillStyle=role.color;roundRect(ctx,70,540,514,56,13);ctx.fill();
    text(role.verb+" 시작하기   →",327,568,19,"#142630",800,"center");
    text("최고 기록   "+String(state.savedBest).padStart(4,"0"),584,114,16,"#c5d1ce",650,"right");
    menuItems.forEach((name,i)=>pill(70+i*175,617,164,58,name,"#324d5e","#ddfff0",18));
  }
  let endingStart=0;
  function drawEnding(){
    const win=state.screen==="clear", student=role.avatar;
    const t=(performance.now()-endingStart)/1000, sin=Math.sin;
    const sway=sin(t*2.5)+.25*sin(t*5.4), breath=sin(t*(win?1.65:3.6));
    const accent=win?"#baf1cf":"#ffba90", ink="#192538", skin="#ffcca3";
    function box(x,y,w,h,c,r=0){
      ctx.fillStyle=c;roundRect(ctx,x,y,w,h,r);ctx.fill();
    }
    function oval(x,y,w,h,c){
      ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
    }
    function stroke(c,w,x,y,u,v,a,b){
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineCap="round";ctx.strokeStyle=c;ctx.lineWidth=w;
      if(a===undefined)ctx.lineTo(u,v);else ctx.quadraticCurveTo(u,v,a,b);
      ctx.stroke();
    }
    function gradient(y,h,a,b){
      const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g;
    }
    ctx.save();
    box(0,0,W,H,"#102032");
    const zoom=.88+.16*ease(t/1.8);
    ctx.translate(380,365);ctx.scale(zoom,zoom);ctx.translate(-380,-365);
    box(-100,-100,1200,1000,gradient(0,760,"#d3e1e3","#607b90"));
    box(-60,84,930,345,"#41576a",38);
    ctx.save();
    box(-45,99,900,315,gradient(100,310,win?"#82bfd8":"#526685",win?"#ffe2aa":"#adc2ce"),28);ctx.clip();
    if(win)oval(563,195,56,56,"#fff3c9");
    for(let j=0;j<2;j++)for(let i=0;i<19;i++){
      const x=(i*87+t*(60+120*j))%1653-150,y=235+j*72+55*sin(i*22.7);
      box(x,y,84,240,j?"#354e68":"#597694");
      for(let n=0;n<4;n++)box(x+12,y+13+n*25,53,7,(i+n)%3?"#accada77":"#ffdf9d");
    }
    for(let x of [130,630])stroke("#ffffff25",48,x,90,x-138,420);
    ctx.restore();
    for(let x of [86,665])box(x,65,17,421,"#45586b",8);
    for(let i=-1;i<4;i++){
      const x=255+i*221;
      box(x,385,215,232,gradient(385,230,"#476289","#213655"),29);
      box(x,586,215,58,"#192b49",20);
      box(x,576,215,44,"#526e94",18);
    }
    box(-90,31,1000,15,gradient(31,15,"#ffffff","#648298"),6);
    function strap(x,offset){
      stroke("#38475a",13,x,41,x+offset,106);
      stroke("#eef3ea",12,x+offset,100,x+offset-30,155);
      stroke("#eef3ea",12,x+offset,100,x+offset+30,155);
      stroke("#eef3ea",12,x+offset-30,155,x+offset+30,155);
    }
    for(let x of [165,683])strap(x,sway*10);
    if(!win)for(let i=0;i<6;i++){
      const x=[-20,120,220,566,694,792][i]+sway*10,y=233+60*sin(i*6.9);
      box(x-84,y+73,168,570,i%2?"#475c73":"#33445c",67);
      oval(x,y,70,96,"#c18d79");oval(x-6,y-30,76,80,"#25354a");
    }
    box(-90,-80,970,960,win?"#ffc57115":"#13244166");
    // Keep the hips anchored while the shoulders and head lag behind the train.
    ctx.translate(365,win?564:614);
    const tilt=win?.04*sway:.09*sway+.07;
    for(const side of [-1,1]){
      const x=side*56;
      stroke("#24344b",79,x,0,x+side*13,241);
      if(win){
        oval(x,2,49,42,"#354862");
        stroke("#425673",5,x-20,12,x+12,12);
        box(x-36,135,77,44,"#fff4dc",20);
        box(x-37,165,79,12,"#bdced1",5);
      }
    }
    const shoulder=win?-210+breath*3:-242+breath*5;
    const fabric=student?"#333538":"#243955";
    function panel(color,...points){
      ctx.fillStyle=color;ctx.beginPath();
      for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
      ctx.closePath();ctx.fill();
    }
    const hand=510+sway*10;
    if(!win){
      ctx.save();ctx.translate(-365,-614);strap(510,sway*10);ctx.restore();
      const elbow=213+10*sway;
      stroke(fabric,56,76-tilt*shoulder,shoulder+26,elbow,-310);
      stroke(fabric,49,elbow,-310,hand-365,-435);
      oval(hand-365,-455,25,22,skin);
      for(let i=-1;i<2;i++)stroke("#ebaa86",3,hand-365+i*10,-467,hand-365+i*10,-455);
    }
    ctx.rotate(tilt);
    panel(fabric,-115,shoulder+43,-99,shoulder+15,-34,shoulder-4,34,shoulder-4,99,shoulder+15,115,shoulder+43,82,15,-82,15);
    ctx.save();
    ctx.translate(0,shoulder);
    panel("#e9a682",-25,-52,25,-52,25,20,0,42,-25,20);
    if(student){
      panel("#fff8e9",-41,2,-27,10,0,18,27,10,41,2,27,207,14,211,-16,211,-27,207);
      stroke("#ded6c6",6,-32,6,0,42,32,6);
      for(const side of [-1,1]){
        ctx.save();ctx.scale(side,1);
        panel("#525356",35,-10,72,-3,83,24,48,33,27,98);
        stroke("#aaa8a0",3,35,6,27,207);
        stroke("#e9e2d3",5,78,11,94,17,102,38);
        stroke("#e9e2d3",2,80,19,94,24,98,39);
        ctx.restore();
      }
      box(44,73,28,5,"#f2ede3",2);
      box(-37,64,6,17,"#c5c5bd",2);
    }else{
      panel("#f4f8ff",-46,3,0,41,46,3,0,147);
      panel("#289c97",-14,43,14,43,8,61,14,106,0,137,-14,106,-8,61);
      for(const side of [-1,1]){
        panel("#49678a",side*46,4,side*85,49,side*60,58,side*76,72,0,153);
        panel("#d0e0ec",0,40,side*44,4,side*28,68);
      }
      box(48,99,36,6,"#a5e4d4",2);
      oval(0,168,5,5,"#e6b97a");
    }
    ctx.restore();
    if(win){
      box(-91,-95,182,104,student?"#726a59":"#884e38",21);
      box(-78,-36,156,4,"#ffffff40",2);
      if(student){
        oval(51,-23,10,10,"#ffce65");oval(29,-19,7,7,"#ffe7e2");
      }else box(-13,-43,26,16,"#e5b67c",4);
      for(const side of [-1,1]){
        stroke(fabric,44,side*83,shoulder+45,side*134,-39,side*25,-62);
        stroke(student?"#646665":"#e0e7ef",9,side*40,-76,side*40,-47);
        if(side===1){
          box(28,-79,10,33,ink,4);
          oval(33,-66,10,10,"#d2bd98");oval(33,-66,7,7,ink);
        }
        oval(side*12,-61,18,13,skin);
        stroke("#e59b77",2,side*5,-57,side*14,-56);
      }
    }else{
      stroke(fabric,51,-80,shoulder+39,-113,20);
      oval(-113,48,22,29,skin);
      box(-149,56,75,47,ink,13);box(-136,68,49,28,"#718393",8);
      box(-183,82,143,131,student?"#726a59":"#894e3b",19);
    }

    ctx.translate(win?-14:-5,shoulder-95+(win?6*sin(t*1.4):12+6*breath));
    ctx.rotate(win?-.21+.06*sin(t*1.4):.12+.05*sin(t*2.5-.5));
    const hair=student?"#242021":"#1c1e24";
    function shape(c,path){ctx.fillStyle=c;ctx.fill(new Path2D(path));}
    ctx.translate(0,8);
    ctx.scale(.76,.82);
    const jaw="M-94 -42 Q-91 -102 0 -100 Q94 -99 94 -42 L91 29 C90 80 54 103 0 103 C-54 103 -90 80 -91 29Z";
    for(const side of [-1,1]){
      oval(88*side,25,16,25,"#efac8a");
      stroke("#cb7e66",4,side*93,15,side*83,17,side*88,33);
    }
    shape(gradient(-65,174,"#f4bb9c","#ffe0c3"),jaw);
    shape("#dd96672b","M-92 -26 Q-80 84 5 103 Q-88 104 -91 30Z");
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      shape(hair,win?"M15 -5 Q48 -20 72 -7 L51 -9 21 1Z":"M16 -10 L52 -14 73 -5 Q50 -10 19 -2Z");
      if(win){
        stroke(ink,4,21,22,46,29,65,16);
        stroke("#c37f67",2,26,16,47,12,59,13);
      }else{
        const blink=Math.min(1,Math.abs(sin(1.45*t))*8);
        ctx.save();ctx.translate(0,18);ctx.scale(1,blink);
        shape("#fff6ed","M18 4 Q31 -11 65 -4 Q55 15 18 4");
        oval(40,2,9,8,hair);oval(42,0,2,2,"#fff");
        ctx.restore();
        stroke(ink,4,19,21,31,11,66,14);
        stroke("#c68674",2,31,32,53,35,60,26);
      }
      if(!student){
        stroke("#374455",3,77,14,94,9);
        ctx.strokeStyle="#344159";ctx.lineWidth=3;roundRect(ctx,11,4,66,36,13);ctx.stroke();
      }
      ctx.restore();
    }
    if(!student)stroke(ink,3,-11,14,0,10,11,14);
    shape("#d88a70","M0 20 L-9 47 4 51 -3 45Z");
    stroke("#894a43",3,-21,70,2,win?78:66,23,win?63:71);
    stroke("#e8a183",3,-6,80,5,80);
    if(!win){
      ctx.globalAlpha=sin(Math.PI*(t*.6%1));
      oval(77,25+30*(t*.6%1),4,8,"#def6ff");ctx.globalAlpha=1;
    }
    const top=gradient(-130,133,student?"#51403a":"#373942",hair);
    if(student){
      shape(top,"M-92 19 C-132 -69 -83 -128 -12 -125 C64 -134 125 -82 92 21 Q89 -4 73 -24 Q71 -10 54 -6 Q61 -21 46 -34 Q50 -6 13 1 Q22 -13 16 -34 Q9 -5 -25 -2 Q-17 -12 -15 -24 Q-33 -6 -64 -5 L-59 -18 Q-82 -9 -92 19");
      shape("#71595188","M-84 -64 Q-60 -112 -8 -107 Q-52 -97 -84 -64 M15 -109 Q62 -111 83 -69 Q57 -97 15 -109");
      ctx.beginPath();ctx.arc(0,-23,111,Math.PI,2*Math.PI);ctx.lineWidth=10;ctx.strokeStyle="#f6e4be";ctx.stroke();
      for(const side of [-1,1]){
        box(side*100-16,-12,32,68,"#242d40",14);
        box(side*107-14,-9,28,60,"#f4e4c9",13);
        stroke("#be9263",5,side*111,7,side*111,33);
      }
    }else{
      shape(top,"M-91 18 C-126 -66 -75 -137 22 -116 C79 -122 125 -67 91 17 Q87 -14 66 -27 Q50 -35 40 -55 Q39 -28 57 -19 Q28 -18 24 -48 C6 -16 -30 -9 -62 -16 Q-46 -19 -38 -32 Q-83 -19 -91 18");
      shape("#52545f99","M-89 -53 Q-70 -110 9 -100 Q-52 -95 -89 -53 M39 -98 Q77 -94 86 -54 Q67 -88 39 -98");
    }
    ctx.restore();
    ctx.save();
    const fade=ctx.createLinearGradient(530,0,860,0);
    fade.addColorStop(0,"#10203200");fade.addColorStop(1,"#102032");
    box(530,0,750,H,fade);
    ctx.globalAlpha=ease((t-.25)/.65);
    pill(822,130,197,39,dayNames[state.day]+"  ·  "+role.route,accent,ink,17);
    text(win?"이번 주도 착석 성공!":"오늘은 서서 간다…",822,232,39,"#fff",850);
    text(win?(student?"1교시까지 조금만 더 자자.":"회의 전까지 눈 좀 붙이자."):(student?"강의실까지 걸어갈 힘은 남았나…":"출근도 전에 다리가 풀린다…"),823,290,20,"#bdd0de",600);
    box(822,349,353,1,"#496075");
    text("최종 점수",822,395,18,"#c2d1da",600);
    text(String(state.score).padStart(4,"0"),1175,395,39,accent,800,"right");
    text("최고 기록",822,454,18,"#c2d1da",600);
    text(String(state.savedBest).padStart(4,"0"),1175,454,25,"#fff",700,"right");
    pill(822,536,354,69,win?"한 판 더 하기   →":"다시 도전   →",accent,ink,23);
    text("ESC   역할 다시 선택",999,644,16,"#acbfcd",600,"center");
    ctx.restore();
  }

  function render() {
    if (state.screen === "title") {
      document.body.style.removeProperty("--outside");
      drawTitle();
    }
    else if(["guide","book"].includes(state.screen)) drawInfo();
    else if(state.screen==="practice") drawPractice();
    else if (state.screen === "play") { drawGameScene(); if(intro>0) dayCard(); }
    else if(state.screen==="clear" || state.screen==="over")drawEnding();
  }
  function tick(now) {
    if (state.screen === "play") {
      const dt = Math.min(100, now - state.lastTick); state.lastTick = now;
      if(transfer){
        transfer.elapsed+=dt/1000;
        if(transfer.elapsed>=1.35)transfer=null;
        render();requestAnimationFrame(tick);return;
      }
      if(duel){updateDuel(now);render();requestAnimationFrame(tick);return;}
      if(intro>0){
        advanceDoors(dt/1000);
        render(); requestAnimationFrame(tick); return;
      }
      state.timeLeft -= dt / 1000;
      if(commotion)sceneAge+=dt/1000;
      for (const p of state.passengers) {
        if (p.nextAction !== undefined && state.timeLeft <= p.changeAt) {
          p.action = p.nextAction;
          p.changed = state.timeLeft;
          delete p.nextAction;
        }
      }
      if (!duel && state.timeLeft <= 0) { state.timeLeft = 0; retryInPlace("하차 순간을 놓쳤어요"); }
    }
    render(); requestAnimationFrame(tick);
  }

  const carButton={x:259,y:621,w:144,h:54};
  let carHover=false;
  function canChangeCar(){
    return state.screen==="play" && !duel && !transfer && !intro && state.misses<2;
  }
  function onCarButton(x,y){
    const b=carButton;
    return x>=b.x && x<=b.x+b.w && y>=b.y && y<=b.y+b.h;
  }
  canvas.addEventListener("pointermove",ev=>{
    const r=canvas.getBoundingClientRect();
    carHover=onCarButton((ev.clientX-r.left)*W/r.width,(ev.clientY-r.top)*H/r.height);
    canvas.style.cursor=carHover && canChangeCar()?"pointer":"";
  });
  canvas.addEventListener("pointerleave",()=>{carHover=false;canvas.style.cursor="";});
  function activateAt(x, y) {
    if(canClaim() && x>=281 && x<=999 && y>=178 && y<=205){claimVacancy();return;}
    if(canChangeCar() && onCarButton(x,y)){nextCar("새 승객을 살펴보세요");return;}
    if(duel || transfer)return;
    if(state.screen==="practice"){practiceClick(x,y);return;}
    if(["guide","book"].includes(state.screen)){
      if(x>=1020&&x<=1210&&y>=48&&y<=96)home();
      else if(state.screen==="book"){
        const i=cardIndex(x,y);if(i>=0)entry=i;
      }else if(y>=628&&y<=688){
        if(x>=70&&x<=342)openBook();
        if(x>=358&&x<=630)practice();
      }
      return;
    }
    if(state.screen==="title"){
      const i=cardIndex(x,y),menu=menuIndex(x,y);
      if(i>=0){openBook(i);return;}
      if(menu===0){state.screen="guide";return;}
      if(menu===1){openBook();return;}
      if(menu===2){practice();return;}
    }
    if(state.screen==="play" && intro>0) return;
    if (state.screen === "title") {
      if (y>=415 && y<=513) {
        if(x>=70 && x<=320) chooseRole(0);
        if(x>=334 && x<=584) chooseRole(1);
      }
      if(x>=70 && x<=584 && y>=540 && y<=596) startGame();
      return;
    }
    if (state.screen === "clear" || state.screen === "over") {
      if (x >= 822 && x <= 1176 && y >= 536 && y <= 605) startGame();
      return;
    }
    if (state.screen === "play") {
      for (let i = 0; i < seatCount; i++) {
        const b = seatBox(i);
        if (x >= b.x - 14 && x <= b.x + b.w + 14 && y >= b.y - 14 && y <= b.y + b.h + 14) {
          state.focus=i;
          if(vacant() && i===commotion.id)claimVacancy();
          return;
        }
      }
      if (x > 1180 && y > 615) attemptSeat();
    }
  }
  canvas.addEventListener("click", ev => {
    const r = canvas.getBoundingClientRect();
    activateAt((ev.clientX - r.left) * W / r.width, (ev.clientY - r.top) * H / r.height);
  });
  window.addEventListener("keydown", ev => {
    const key = ev.key.toLowerCase();
    if(key==="enter" && ev.target.closest?.(".brand"))return;
    if(key===" ")ev.preventDefault();
    if (key==="escape") { home();return; }
    if(state.screen==="guide")return;
    if(state.screen==="book"){
      if(key==="arrowleft"||key==="arrowright"){
        ev.preventDefault();
        const count=specialIndex+villains.length;
        entry=(entry+(key==="arrowleft"?-1:1)+count)%count;
      }
      return;
    }
    if(transfer)return;
    if(duel){
      ev.preventDefault();
      const now=performance.now();
      if(key===" " && !ev.repeat && now>=duel.start && now<duel.start+raceMs){
        duel.taps++;duel.last=now;
      }
      return;
    }
    if(canClaim() && ev.code==="KeyB" && !ev.repeat){claimVacancy();return;}
    if(key===" " && performance.now()<spaceUnlock)return;
    if(ev.repeat && ["enter","e"," "].includes(key)) return;
    if(state.screen==="title" && key==="t"){practice();return;}
    if(state.screen==="practice"){
      ev.preventDefault();
      if(["arrowleft","a"].includes(key))selectLesson(lesson.focus-1);
      if(["arrowright","d"].includes(key))selectLesson(lesson.focus+1);
      if(["enter","e"," "].includes(key))submitLesson();
      return;
    }
    if(state.screen==="play" && intro>0){
      ev.preventDefault();
      if(key==="enter") advanceDoors(intro);
      return;
    }
    if (state.screen==="title") {
      if (["arrowleft","a","1"].includes(key)) chooseRole(0);
      if (["arrowright","d","2"].includes(key)) chooseRole(1);
    }
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) ev.preventDefault();
    if (state.screen === "title") {
      if (key === "enter" || key === " ") startGame();
      return;
    }
    if (state.screen === "clear" || state.screen === "over") {
      if (key === "enter") startGame();
      return;
    }
    if (key === "arrowleft" || key === "a") moveFocus(-1, 0);
    else if (key === "arrowright" || key === "d") moveFocus(1, 0);
    else if (key === "arrowup" || key === "w") moveFocus(0, -1);
    else if (key === "arrowdown" || key === "s") moveFocus(0, 1);
    else if (key === "enter" || key === "e" || key === " ") attemptSeat();
  });

  if(location.hash==="#practice") practice();
  if(location.hash==="#guide")state.screen="guide";
  if(location.hash==="#book")openBook();
  requestAnimationFrame(tick);
})();
