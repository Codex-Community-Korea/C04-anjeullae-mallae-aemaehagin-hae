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
    return {name, code, before, after, beforeCode:code===201?243:code-1, afterCode:code+1,
      line:line+"호선", color, dark, transfer:transfers.map(([n,color])=>({n,color}))};
  }
  const stationPool = [
    station("시청",201,"충정로","을지로입구",[["1","#0052A4"]]),
    station("을지로3가",203,"을지로입구","을지로4가",[["3","#EF7C1C"]]),
    station("을지로4가",204,"을지로3가","동대문역사문화공원",[["5","#8B50A4"]]),
    station("동대문역사문화공원",205,"을지로4가","신당",[["4","#00A5DE"],["5","#8B50A4"]]),
    station("신당",206,"동대문역사문화공원","상왕십리",[["6","#CD7C2F"]]),
    station("왕십리",208,"상왕십리","한양대",[["5","#8B50A4"],["경의","#77C4A3"],["수인","#FABE00"]]),
    station("건대입구",212,"성수","구의",[["7","#747F00"]]),
    station("잠실",216,"잠실나루","잠실새내",[["8","#E6186C"]]),
    station("종합운동장",218,"잠실새내","삼성",[["9","#BDB092"]]),
    station("선릉",220,"삼성","역삼",[["수인","#FABE00"]]),
    station("강남",222,"역삼","교대",[["신분당","#D4003B"]]),
    station("교대",223,"강남","서초",[["3","#EF7C1C"]]),
    station("사당",226,"방배","낙성대",[["4","#00A5DE"]]),
    station("신도림",234,"대림","문래",[["1","#0052A4"]]),
    station("당산",237,"영등포구청","합정",[["9","#BDB092"]]),
    station("합정",238,"당산","홍대입구",[["6","#CD7C2F"]]),
    station("홍대입구",239,"합정","신촌",[["공항","#0090D2"],["경의","#77C4A3"]]),
    station("불광",322,"연신내","녹번",[["6","#CD7C2F"]]),
    station("종로3가",329,"안국","을지로3가",[["1","#0052A4"],["5","#8B50A4"]]),
    station("충무로",331,"을지로3가","동대입구",[["4","#00A5DE"]]),
    station("약수",333,"동대입구","금호",[["6","#CD7C2F"]]),
    station("옥수",335,"금호","압구정",[["경의","#77C4A3"]]),
    station("고속터미널",339,"잠원","교대",[["7","#747F00"],["9","#BDB092"]]),
    station("양재",342,"남부터미널","매봉",[["신분당","#D4003B"]]),
    station("도곡",344,"매봉","대치",[["수인","#FABE00"]])
  ];
  const passengerTypes = [
  {
    "k": 0,
    "id": "office",
    "label": "회사원",
    "item": "서류가방",
    "color": "#526da3",
    "destinations": ["강남","종로3가","시청","선릉","양재","교대"],
    "prep": "가방을 챙긴다"
  },
  {
    "k": 1,
    "id": "student",
    "label": "대학생",
    "item": "전공책",
    "color": "#477ac9",
    "destinations": ["왕십리","홍대입구","충무로","사당","건대입구","교대"],
    "prep": "책을 덮는다"
  },
  {
    "k": 2,
    "id": "camera",
    "label": "사진작가",
    "item": "카메라",
    "color": "#d79444",
    "destinations": ["홍대입구","잠실","충무로","옥수","을지로3가","합정"],
    "prep": "렌즈를 정리한다"
  },
  {
    "k": 3,
    "id": "shopper",
    "label": "쇼핑객",
    "item": "쇼핑백",
    "color": "#ca527e",
    "destinations": ["잠실","홍대입구","동대문역사문화공원","신도림","고속터미널"],
    "prep": "쇼핑백을 모은다"
  },
  {
    "k": 4,
    "id": "gym",
    "label": "야구팬",
    "item": "야구공",
    "color": "#f6efe6",
    "destinations": ["잠실","사당","종합운동장","건대입구","당산"],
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
    "destinations": ["강남","을지로3가","선릉","신도림","양재","도곡"],
    "prep": "노트북을 닫는다"
  },
  {
    "k": 7,
    "id": "art",
    "label": "미대생",
    "item": "화구통",
    "color": "#e86654",
    "destinations": ["홍대입구","왕십리","을지로4가","건대입구","동대문역사문화공원"],
    "prep": "화구통을 챙긴다"
  },
  {
    "k": 8,
    "id": "tour",
    "label": "여행객",
    "item": "캐리어",
    "color": "#31a7aa",
    "destinations": ["홍대입구","종로3가","고속터미널","불광","합정","신당"],
    "prep": "손잡이를 뽑는다"
  },
  {
    "k": 9,
    "id": "med",
    "label": "의료인",
    "item": "구급가방",
    "color": "#41af99",
    "destinations": ["왕십리","잠실","교대","약수","도곡","불광"],
    "prep": "가방을 당긴다"
  },
  {
    "k": 10,
    "id": "music",
    "label": "버스커",
    "item": "기타",
    "color": "#a2444b",
    "destinations": ["홍대입구","종로3가","합정","건대입구","종합운동장","신당"],
    "prep": "기타를 고쳐 멘다"
  },
  {
    "k": 11,
    "id": "flower",
    "label": "꽃집직원",
    "item": "꽃다발",
    "color": "#438351",
    "destinations": ["강남","을지로4가","양재","옥수","당산","약수"],
    "prep": "꽃을 품에 안는다"
  }
];
  const actions = ["문 쪽을 살핀다", "가방을 정리한다", "휴대폰을 확인한다", "잠시 졸고 있다"];
  const dayNames = ["월요일", "화요일", "수요일", "목요일", "금요일"];
  let roundSeconds, hintSeconds;
  const roles = [
    {name:"대학생", difficulty:"보통", seconds:10, hint:5, route:"등굣길", verb:"등교", color:"#abd8ff", avatar:1, line:"1교시 전에 잠깐이라도 눈을 붙이고 싶다…"},
    {name:"직장인", difficulty:"어려움", seconds:8, hint:3, route:"출근길", verb:"출근", color:"#baf1cf", avatar:0, line:"아침 회의 전에 잠깐이라도 앉아 가고 싶다…"}
  ];
  let role = roles[1];
  function chooseRole(index) {
    role = roles[index];
    roundSeconds = role.seconds;
    hintSeconds = role.hint;
    document.querySelector(".top-note").lastChild.textContent = " " + role.route + " 생존 훈련";
    document.title = role.route + " · 앉을래 말래, 애매하긴 해";
  }
  chooseRole(1);
  const state = {
    screen: "title", day:0, score: 0, misses: 0,
    timeLeft: roundSeconds, focus: 0, passengers: [], lastTick: 0,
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
  let eventDays=[], caller;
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
    // Each stop draws a distinct station and restores all three attempts.
    state.misses=0; state.car=1; transfer=null;
    const options = remainingStations.filter(s => s !== currentStation &&
      (remainingStations.length !== stationPool.length || s !== previousStart));
    currentStation = pick(options);
    if (remainingStations.length === stationPool.length) previousStart = currentStation;
    remainingStations.splice(remainingStations.indexOf(currentStation), 1);
    state.event=eventDays[state.day];
    fillCar();
    commotion=null;
    villain=villainSchedule.get(state.day);
    sceneAge=0;
    if(villain){
      // Leave the deduction clues and all genuine departures intact.
      const candidates=state.passengers.filter(p=>p!==caller && p.destination!==currentStation.name && !p.cues);
      if(candidates.length){
        commotion=pick(candidates);
        if(villain.draw===drawSpeaker)commotion.call=pick(stationPool.filter(s=>s!==currentStation)).name;
        if(villain.legDuel){
          // Reserve the adjacent seat for the seated villain without removing a clue.
          const adjacent=commotion.id+(seatBox(commotion.id).col<3?1:-1);
          const neighbor=state.passengers[adjacent];
          if(!candidates.includes(neighbor)){
            const replacement=pick(candidates.filter(p=>p!==commotion));
            neighbor.id=replacement.id;
            state.passengers[neighbor.id]=neighbor;
            replacement.id=adjacent;
            state.passengers[adjacent]=replacement;
          }
          state.passengers[adjacent].wideSeat=true;
          commotion.legSeat=true;
        }
      }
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
    // Spread the hints across the search window. Reserve the final interval for the role-specific call hint.
    const level=levels[state.day];
    const targets=state.passengers.filter(p=>p!==caller && p.destination===targetStation);
    const decoys=state.passengers.filter(p=>p!==caller && p.destination!==targetStation);
    const slots=Array.from({length:level.hints+level.fakes},(_,i)=>i);
    const gap=(roundSeconds-hintSeconds-1.5)/slots.length;
    const first=rand(targets.length);
    for(let i=0;i<level.hints+level.fakes;i++){
      const rider=i<level.hints?targets[(first+i)%targets.length]:decoys.splice(rand(decoys.length),1)[0];
      if(i>=level.hints)rider.fakeMove=pick(fakeMoves);
      const slot=slots.splice(rand(slots.length),1)[0];
      // Sample once per gesture, independently of the rider's destination.
      (rider.cues??=[]).push({at:1.2+slot*gap+Math.random()*.4, rises:Math.random()<.5});
      if(rider.changeAt!==3){
        rider.action=2;
        delete rider.nextAction;
      }
    }
    state.focus = rand(seatCount);
    state.lastTick = performance.now();
  }
  const fakeMoves=[
    {kind:"phone",reveal:"가방에서 폰만 꺼냈어요!"},
    {kind:"stretch",reveal:"기지개를 켠 거였어요!"},
    {kind:"sleep",reveal:"역만 확인하고 다시 잠들었어요!"}
  ];
  const totalStops=dayNames.length;
  function startGame() {
    villainSchedule.clear();
    const availableDays=[1,2,3];
    const guests=[...villains];
    const count=1+rand(2);
    for(let i=0;i<count;i++){
      const [guest]=guests.splice(rand(guests.length),1);
      const [day]=availableDays.splice(rand(availableDays.length),1);
      villainSchedule.set(day,guest);
    }
    switchMusic("ride");
    shuffleWeek(); intro=0; raceDay=rand(dayNames.length);
    eventDays=[null,null,null,"crowd",null];
    for(let i=4;i>2;i--){
      const j=2+rand(i-1);
      [eventDays[i],eventDays[j]]=[eventDays[j],eventDays[i]];
    }
    remainingStations = stationPool.slice();
    state.screen = "play"; state.day = 0; state.score = 0; state.help = false;
    newRound();
  }
  function selectedPassenger() { return state.passengers[state.focus]; }

  let duel=null, raceDay=-1, spaceUnlock=0;
  const raceMs=3000;
  const specialIndex=passengerTypes.length;
  const villainSchedule=new Map();
  const villains=[
    {label:"단소 빌런",draw:drawVillain,
      details:[[0,"등장","화~목 중 무작위 · 주 최대 1회"],[1,"행동","단소로 주변 승객을 놀라게 해요"],[2,"공략","자동 경쟁 · 시작 신호 후 Space 연타!"]]},
    {label:"댄싱 머신",draw:drawPerformer,
      details:[[0,"등장","화~목 중 무작위 · 주 최대 1회"],[1,"행동","춤으로 주변 승객의 시선을 끌어요"],[2,"공략","자동 경쟁 · 시작 신호 후 Space 연타!"]]},
    {label:"스피커맨",draw:drawSpeaker,
      details:[[0,"등장","화~목 중 무작위 · 주 최대 1회"],[1,"행동","스피커폰으로 엉뚱한 역을 외쳐요"],[2,"공략","경쟁 후엔 좌석 번호가 있는 통화만 믿어요."]]},
    {label:"쩍벌마스터",draw:drawWide,legDuel:true,
      details:[[0,"등장","화~목 중 무작위 · 주 최대 1회"],[1,"행동","앉아서 옆자리까지 다리를 벌려요"],[2,"공략","다리 싸움! 3초간 Space로 내 공간을 지켜요."]]}
  ];
  let commotion=null, villain=null, sceneAge=0;
  const villainPending=()=>commotion!==null && !commotion.vacated;
  const levels=[
    {label:"월",goal:14,hints:3,fakes:0,seconds:1.8},
    {label:"화",goal:16,hints:2,fakes:1,seconds:1.6},
    {label:"수",goal:18,hints:2,fakes:2,seconds:1.4},
    {label:"목",goal:20,hints:1,fakes:2,seconds:1.2},
    {label:"금",goal:22,hints:1,fakes:2,seconds:1.0}
  ];
  const readyMs=1700;
  function startDuel(){
    if(!selectedPassenger().vacated)raceDay=-1;
    selectedPassenger().raced=true;

    toast.classList.remove("show");
    const level=levels[state.day];
    duel={level,legs:!!selectedPassenger().legSeat,start:performance.now()+readyMs,taps:0,last:-Infinity,share:50};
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
  function cuePose(u,rises,side){
    const lift=ease(u/.26)*(1-ease((u-.69)/.24));
    const turn=side*ease((u-.25)/.24)*(1-ease((u-.79)/.21));
    return {lift,turn,lean:rises?turn:0};
  }
  function cueDuration(){return levels[state.day].seconds;}
  function latestCue(p){
    const elapsed=roundSeconds-state.timeLeft;
    let latest=null;
    for(const cue of p.cues||[]){
      if(cue.at<=elapsed && (!latest || cue.at>latest.at))latest=cue;
    }
    return latest && {age:elapsed-latest.at,rises:latest.rises};
  }
  function attemptSeat(lost=false) {
    if (state.screen !== "play" || intro>0) return;
    const p = selectedPassenger();
    if(villainPending())return;
    if(p.wideSeat || (p.legSeat && p.taken)){showToast("쩍벌마스터가 막고 있어요. 다른 자리를 골라요!");return;}
    state.flash = 1;
    if(p.taken && state.timeLeft>0){showToast("이미 찬 자리예요. 다른 승객을 선택하세요.");return;}
    if(lost)p.taken=true;
    if (!p.taken && (p.vacated || p.destination === currentStation.name)) {
      if(!p.vacated && state.day===raceDay){startDuel();return;}
      playSeatSound();
      const age=latestCue(p)?.age ?? -1;
      const caught=!p.vacated && age>=0 && age<=cueDuration()+.75;
      const points=p.vacated?100:300-state.misses*100+(caught?100:0);
      state.score += points;
      toast.classList.remove("show");
      state.result = { kind: "day", points, caught, passenger: p, station: currentStation.name };
      intro=duration+(p.vacated || p.raced?0:1);
      if (state.day === totalStops-1 && state.score > state.savedBest) {
        state.savedBest = state.score;
        localStorage.setItem("sitBest", String(state.score));
      }
      return;
    }
    const age=latestCue(p)?.age ?? -1;
    const fooled=p.fakeMove && age>=0 && age<=cueDuration()+.75;
    const loss=p.legSeat?"다리 싸움에서 밀려났어요":"옆 승객이 먼저 앉았어요";
    retryInPlace(lost?loss:fooled?p.fakeMove.reveal:"아직 내리지 않아요");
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
    const progressX = 147;
    text("전체 "+(state.day+1)+" / "+totalStops+"역",progressX,20,13,"#c5efcf",700);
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
    const eventLabel=
      state.event==="crowd"?"단체 하차   ·   최소 하차 인원 +2명":"소지품과 역 이름을 비교해 보세요  ·  진짜 신호 "+levels[state.day].hints+"회";
    if(villainPending()){
      const hint=villain.legDuel?"옆자리에서 다리 싸움! 신호가 나오면 Space 연타!":"곧 자리 경쟁 시작! 신호가 나오면 Space 연타!";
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
      if(state.day===totalStops-1){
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
      pill(558,190,164,30,"전체 "+(state.day+1)+" / "+totalStops+"역",theme.accent,"#11202a",15);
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
    const b=seatBox(commotion.id), t=sceneAge;
    const dir=b.col<3?1:-1;
    const approach=ease(t/1.3);
    const x=b.x+28-dir*(66+112*(1-approach)+13*Math.sin(t*4));
    const step=Math.sin(t*13);
    ctx.save();
    ctx.globalAlpha=ease(t/.25);
    ctx.translate(x,390-3*Math.abs(step));ctx.scale(dir,1);
    villain.draw(0,0,.91,step);
    ctx.restore();
    if(commotion.call && (villainPending() || state.timeLeft<=hintSeconds)){
      pill(b.col<3?825:150,366,304,34,"스피커폰  “나 "+commotion.call+"에서 내려!”","#692c43","#ffe0e6",15);
    }
  }
  function drawSpeaker(x,y,scale,step){drawGuest(x,y,scale,step,true);}
  function drawWide(x,y,scale,step){drawGuest(x,y,scale,step,false);}
  function drawGuest(x,y,scale,step,speaker){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    const coat=speaker?"#fc687e":"#f7ad41", skin="#ffbc8c", dark="#192539";
    function box(x,y,w,h,c,r=3){ctx.fillStyle=c;roundRect(ctx,x,y,w,h,r);ctx.fill();}
    function limb(x,y,u,v,c,w){
      ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap="round";
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    }
    for(const side of [-1,1]){
      const foot=side*(speaker?9+step*4:28+step*2);
      if(speaker)limb(side*8,10,foot,32,dark,12);
      else{
        limb(side*8,13,foot,19,dark,12);
        limb(foot,19,foot,32,dark,11);
      }
      box(foot-8,31,16,7,"#e3edf4");
      limb(side*12,-2,side*22,9,coat,9);
      limb(side*22,9,side*15,15,skin,7);
    }
    box(-18,-10,36,29,coat,9);
    box(-13,6,26,8,"#0002");
    box(-15,-33,30,27,skin,11);
    box(-16,-36,32,12,dark,7);
    for(const side of [-1,1])box(side*6-2,-21,4,5,dark,2);
    if(speaker){
      box(-4,-15,10,8,"#782d42");
      limb(14,10,22,-8,skin,8);
      box(16,-22,13,23,dark);
      box(18,-20,9,16,"#84effa");
      for(const d of [-1,0,1])limb(34,-12+d*5,41+step*2,-12+d*10,"#ffd760",3);
    }else{
      box(-18,-29,36,5,coat);
      box(-9,-14,18,5,dark);
      text("↔",0,2,19,dark,900,"center");
    }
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
  const heroSkin="#ffdabf", varsityGreen="#08704d", varsitySleeve="#fff4dc";
  function portrait(k,x,y,scale,action=-1,stride=0,lift=0,look=0,ending=null,hero=!!ending) {
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
    const ink="#192336", white="#fff6dd", skin=hero?heroSkin:["#ffd0a7","#f3af83","#c98260"][k%3];
    const hair=["#302634","#753f36","#402c2d","#aa5137"][k%4];
    const varsity=hero && k===1;
    const coat=varsity?varsityGreen:passengerTypes[k].color;
    const sleeve=varsity?varsitySleeve:coat;
    function box(x,y,w,h,c,r=2){ctx.fillStyle=c;roundRect(ctx,x,y,w,h,r);ctx.fill();}
    function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
    function line(x,y,u,v,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();}
    for(const a of [-1,1]){
      const step=a*stride;
      box(22+a*10+step,57,12,17+step,"#38475e",5);
      if(!ending || ending.win)box(21+a*10+step,69+step,14,6,white,3);
    }
    if([1,3,7,11].includes(k))box(10,9,36,43,hair,14);
    box(7,34,42,31,coat,12);
    if(varsity){
      for(const side of [-1,1]){
        const x=28+side*16;
        box(x-5,39,10,ending?.win?17:20,sleeve,5);
        line(28+side*7,37,28,42,sleeve,1.5);
      }
      line(28,42,28,62,"#064932",1);
      for(let v=44;v<60;v+=5)dot(28,v,.85,sleeve);
      box(17,62,22,1,sleeve,0);
    }else box(14,38,28,25,"#ffffff24",8);
    if(k===0){line(22,37,28,48,white,5);line(34,37,28,48,white,5);line(28,42,28,54,"#ff6156",4);}
    if(k===4)for(let i=16;i<44;i+=6)box(i,40,2,20,"#375996");
    if(k===9) {box(13,42,11,4,white);box(17,39,3,10,white);}
    ctx.save();ctx.translate(look*5+(action===0?4:0),action===3?4:0);
    if(action===3){ctx.translate(28,24);ctx.rotate(.23+.08*(ending?ending.wave:Math.sin(state.timeLeft*3+x)));ctx.translate(-28,-24);}
    dot(28,21,17,hair);dot(13,26,4,skin);dot(43,26,4,skin);box(13,12,30,27,skin,12);
    box(12,6,32,12,hair,6);line(15,19,24,12,hair,6);
    if([2,4,7,8,10].includes(k)){
      box(11,4,34,13,coat,7);box(k===4?17:7,13,k===4?34:42,5,k===7?"#ef635d":coat,3);
      if(k===4)text("S",28,10,10,ink,900,"center");
      if(k===7)dot(32,4,3,"#ef635d");
    }
    for(let a of [-1,1]){
      const u=28+a*7;
      if(hero){
        const brown="#49312f";
        if(ending){
          if(ending.win){
            ctx.beginPath();ctx.moveTo(u-3,26);ctx.quadraticCurveTo(u,29,u+3,26);
            ctx.strokeStyle=brown;ctx.lineWidth=1.65;ctx.lineCap="round";ctx.stroke();
          }else{
            for(const dy of [-3,3])line(u+3*a,25+dy,u-3*a,25,brown,1.9);
            line(u-2*a,19,u+2*a,20,brown,1.2);
          }
        }else{
          dot(u,25,2.3,brown);dot(u-.7,24.3,.75,"#fff");
        }
        box(u-3+a*2,29,6,2.5,"#ffa69c");
      }else{
        if([1,6,0].includes(k)){dot(u,25,6,ink);dot(u,25,4.6,skin);box(26,24,4,2,ink);}
        if(action===3)line(u-2,26,u+2,26,ink);
        else dot(u+(action===0?2:0),action===2?27:25,1.8,ink);
        box(u-3,30,6,2,"#e98069");
      }
      if(k===5||k===10)box(24+a*16,18,8,14,"#ffbc51",4);
    }
    if(ending && !ending.win)box(25,32,6,3,ink);
    else if(hero){
      ctx.beginPath();ctx.moveTo(26,32);ctx.quadraticCurveTo(28,34,30,32);
      ctx.strokeStyle="#874940";ctx.lineWidth=1.2;ctx.stroke();
    }else line(27,33,29,33,ink,1.4);
    ctx.restore();
    if(ending?.win){
      const lap=58+.55*ending.wave;
      for(const side of [-1,1]){
        const elbow=28+side*16;
        box(28+side*10-7,59,14,12,"#38475e",6);
        line(elbow,47,elbow,lap-2,sleeve,10);
        line(elbow,lap-2,28+side*5,lap,sleeve,9);
        if(varsity)box(26+side*7,lap-5,4,9,coat,1);
      }
      box(22,lap-2,13,6,"#ebaf91",3);
      box(22,lap-3,13,6,skin,3);
      box(23,lap-5,10,5,"#ffead6",2.5);
      ctx.restore();
      return;
    }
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
    dot(10,hands,4,skin);if(!ending || ending.win)dot(46,hands,4,skin);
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
    if(p.wideSeat){
      drawWide(b.x+28,b.y+34,.92,Math.sin(sceneAge*4));
      pill(b.x-10,b.y-23,76,20,"쩍벌마스터","#ffce70","#152839",12);
      return;
    }
    if(p.taken && p.legSeat){
      pill(b.x-5,b.y+27,66,23,"공간 부족","#902e3b","#fff",12);
      return;
    }
    if(p.taken){
      portrait(1,b.x,b.y,1,2);
      pill(b.x-3,b.y+58,62,21,"착석 완료","#ff9c85","#172631",11);
      return;
    }
    if(focused && (intro>closed || state.screen==="clear" || (duel && !p.vacated)))return;
    if(p===commotion && sceneAge>1.3){
      if(p.vacated){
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
    const cue=latestCue(p);
    if(cue && cue.age<cueDuration()){
      const u=cue.age/cueDuration();
      const {lift,turn,lean}=cuePose(u,cue.rises,b.col<3?-1:1);
      const fake=p.fakeMove?.kind;
      const reveal=u>.48 && !!fake;
      ctx.save();
      ctx.translate(b.x+28+5*lean,b.y+74-6*Math.abs(lean));
      ctx.rotate(.08*lean);
      const action=reveal && fake==="phone"?2:reveal && fake==="sleep"?3:-1;
      portrait(p.type.k,-28,-74,1,action,0,lift,turn);
      if(reveal && fake==="stretch"){
        for(const side of [-1,1]){
          ctx.strokeStyle="#ffc594";ctx.lineWidth=6;ctx.lineCap="round";
          ctx.beginPath();ctx.moveTo(side*16,-31);ctx.lineTo(side*25,-18-54*Math.sin((u-.48)/.52*Math.PI));ctx.stroke();
        }
      }
      ctx.restore();
      if(reveal){
        pill(b.x-7,b.y+61,70,21,fake==="sleep"?"쿨쿨…":fake==="stretch"?"으차차":"알림 확인","#492e51","#ffdfae",11);
        return;
      }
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
  function drawLegDuel(now){
    const push=now-duel.last<95?4:0;
    const contact=640+(duel.share-50)*1.12+push;
    panel(0,76,W,535,0,"#06111bbc");
    panel(360,155,560,349,28,"#122535");
    pill(433,175,170,33,"나","#a4f3cf","#112839",18);
    pill(677,175,170,33,"쩍벌마스터","#ffb079","#321e20",18);
    for(const x of [525,755]){
      panel(x-111,224,222,190,19,"#263e64");
      panel(x-111,386,222,38,13,"#405b81");
    }
    // Keep each upper body on its own cushion. The knees meet at the gauge boundary.
    ctx.save();ctx.beginPath();ctx.rect(390,210,500,170);ctx.clip();
    portrait(role.avatar,447+push,218,2.8,-1,0,0,0,null,true);
    drawWide(755,334,3,0);
    ctx.restore();
    function leg(hip,knee,color){
      ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=34;
      ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(hip,370);
      ctx.lineTo(knee,403);ctx.lineTo(knee,455);ctx.stroke();
      panel(knee-24,449,48,22,9,"#f6efdc");
      panel(knee-24,466,48,6,3,"#8ca1ac");
    }
    leg(498,460,"#365c69");leg(552,contact-17,"#365c69");
    leg(782,820,"#1b2333");leg(728,contact+17,"#1b2333");
    text("✦",contact,399,push?46:28,"#ffdd79",900,"center");
  }
  function drawDuel(){
    const now=performance.now(), elapsed=now-duel.start;
    const ready=elapsed<0, done=elapsed>=raceMs, win=duel.share>50;
    const mint="#a4f3cf", coral="#ffa28c";
    ctx.fillStyle="#081523f7"; roundRect(ctx,154,517,972,211,24);ctx.fill();
    const heading=duel.legs
      ? ready?"다리 싸움! 스페이스바 준비":done?(win?"내 자리 사수 성공!":"다리 싸움에서 밀려났어요"):"다리 싸움! 스페이스바 연타!"
      : ready?"돌발 경쟁! 스페이스바 준비":done?(win?"자리 경쟁 승리!":"옆 승객이 먼저 앉았어요"):"스페이스바 연타!";
    pill(187,536,149,36,duel.level.label+" · "+duel.level.goal+"회 목표","#35475c","#ffe5a9",16);
    text(heading,640,554,29,done&&!win?coral:"#ffffff",850,"center");
    pill(974,536,113,36,ready?"준비":done?"종료":((raceMs-elapsed)/1000).toFixed(1)+"초","#30465a","#ffdf84",19);
    text("나   "+duel.share+"%",202,593,22,mint,800);
    text((100-duel.share)+"%   "+(duel.legs?"쩍벌마스터":"옆 승객"),1078,593,22,coral,800,"right");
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
    ctx.fillStyle = rival?"#f4b377":heroSkin; ctx.beginPath(); ctx.arc(px, py - 5, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rival?"#fa785f":role.avatar?varsityGreen:role.color; roundRect(ctx, px - 8, py + 3, 16, 19, 6); ctx.fill();
    ctx.fillStyle = "#243845"; roundRect(ctx, px - 9, py + 19, 7, 9, 3); ctx.fill(); roundRect(ctx, px + 2, py + 19, 7, 9, 3); ctx.fill();
    ctx.strokeStyle = rival?"#f4c08c":heroSkin; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py + 5); ctx.lineTo(px + 9, py + 10); ctx.stroke();
    if(role.avatar && !rival){
      for(const side of [-1,1])panel(px+side*8-2,py+5,5,13,3,varsitySleeve);
    }
    ctx.fillStyle=role.avatar?"#244439":"#945633";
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
    if(duel?.legs){drawLegDuel(performance.now());drawDuel();return;}
    if(duel || intro>closed)drawDeparture();
    if(!transfer)drawPlayer();
    if(commotion && !commotion.legSeat)drawCommotion();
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
      text(caller.taken?"다른 승객의 행동을 살펴보세요":"남은 시간 "+hintSeconds+"초에 통화 힌트 공개",846,675,16,"#a7bac4",600);
    }
    if(p.wideSeat || (p.legSeat && p.taken)){
      text(p.wideSeat?"쩍벌마스터 · 착석 중":"다리를 벌려 앉을 공간이 없어요",466,680,20,"#ffa28c",700);return;
    }
    if(p.taken){text("이미 자리를 잡은 승객",466,680,20,"#ffa28c",700);return;}
    portrait(p.type.k,462,640,.96,p.action);
    text(p.type.label, 528, 658, 21, "#f0f2eb", 800);
    text(`${p.type.item}  \u00b7  ${(p===caller?"통화하고 있다":p.action===1?p.type.prep:actions[p.action])}`, 528, 692, 15, "#c5d4cd", 600);

  }

  const lessons = [
    {station:"종합운동장", title:"소지품부터 살펴봐",
     hint:"오늘은 야구 경기 날! 야구공을 들고 짐을 챙기는 승객을 찾아봐.",
     cards:[[0,1],[4,1],[2,3]], answer:1,
     why:"야구팬이 내렸어. 같은 가방 그림이라도 역과 소지품이 어울리는지 확인해."},
    {station:"왕십리", title:"통화 속에서 목적지를 찾아봐",
     hint:"노란 통화 표시를 확인해. 짐을 챙겨도 계속 타는 승객이 있어.",
     cards:[[1,2],[3,1],[0,0]], answer:0,
     get why(){return "대학생은 왕십리에서 만나기로 했어. 실전에서는 "+hintSeconds+"초가 남으면 하단에 통화 내용이 떠."}},
    {station:"강남", title:"잠에서 깬 순간을 놓치지 마",
     get hint(){return "실전 탐색 시간은 "+roundSeconds+"초야. 졸다가 문 쪽을 보는 승객을 찾아봐."},
     cards:[[5,3],[8,0],[0,3]], answer:2,
     why:"이번엔 회사원이 내렸어. 실전에서는 똑같이 움직여도 계속 타는 사람이 있어."}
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
      "문을 확인하는 행동은 페이크일 수 있어. 왕십리에서 만나자는 말을 찾아봐.",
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
    const tip=lesson.step===1?"“왕십리에서 만나자. 곧 도착해!”":"말풍선은 행동 단서야. 소지품과 함께 판단해 봐.";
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
    if(y>=560 && y<=721){
      const row=y>=644?2:0;
      if(y>637 && y<644)return -1;
      if(x>=680 && x<=936)return specialIndex+row;
      if(x>=948 && x<=1204)return specialIndex+row+1;
    }
    const c=Math.floor((x-680)/134),r=Math.floor((y-99)/153);
    return c>=0&&c<4&&r>=0&&r<3&&x-680-c*134<=122&&y-99-r*153<=143?r*4+c:-1;
  }
  function menuIndex(x,y){
    const i=Math.floor((x-70)/175);
    return i>=0&&i<3&&y>=617&&y<=675&&x-70-i*175<=164?i:-1;
  }
  function openBook(index=0){entry=index;state.screen="book";}
  function panel(x,y,w,h,r,color){
    ctx.fillStyle=color;roundRect(ctx,x,y,w,h,r);ctx.fill();
  }
  let guidePage=0;
  const stops=["첫 탑승","하차 신호","자리 경쟁"];
  function guideClick(x,y){
    if(y>=39 && y<=107){
      const i=Math.floor((x-342)/204);
      if(i>=0 && i<stops.length)guidePage=i;
    }
    if(y<635||y>699)return;
    if(x>=70&&x<=265){if(guidePage)guidePage--;else openBook();}
    if(x>=284&&x<=484)practice();
    if(x>=887&&x<=1210){
      if(guidePage<2)guidePage++;
      else startGame();
    }
  }
  function manual(){
    const ink="#142d3e",green="#087459",mint="#aaf1cf",paper="#fffbeb",gold="#ffce78";
    const t=reduceTrainMotion.matches?1.0:performance.now()/1000;
    panel(367,70,408,6,3,"#628a8c");
    stops.forEach((s,i)=>{
      const x=349+i*204,active=i===guidePage;
      panel(x-4,45,161,56,25,active?mint:"#28424f");
      pill(x+8,56,34,34,"0"+(i+1),active?green:ink,active?"#fff":mint,15);
      text(s,x+53,74,19,active?ink:"#eef6ef",800);
    });
    panel(70,132,1140,466,30,paper);
    panel(70,132,423,466,30,"#20475a");
    panel(455,132,38,466,0,"#20475a");
    for(let i=0;i<23;i++)panel(491,145+i*20,4,10,2,"#afc6b9");
    for(const y of [132,598])panel(479,y-14,28,28,14,"#1b252a");
    const center=(s,y,size,c="#fff")=>text(s,282,y,size,c,800,"center");
    const title=s=>text(s,560,210,35,ink,900);
    function row(y,key,desc){
      pill(558,y-22,150,44,key,"#d8efe3",green,18);
      text(desc,732,y,20,ink,700);
    }
    function tip(s){
      panel(558,483,586,1,0,"#cddace");
      text(s,559,534,19,green,750);
    }
    if(guidePage===0){
      pill(131,173,302,56,"②   종합운동장","#fffced",green,25);
      panel(104,349,356,83,16,"#537bb2");
      panel(104,420,356,24,10,"#81a8d2");
      const pulse=.5-.5*Math.cos(t*3);
      panel(224,269,116,182,18,mint);
      panel(229,274,106,172,14,"#36615f");
      [5,4,11].forEach((k,i)=>portrait(k,120+i*109,305-(i===1?pulse*9:0),1.87));
      center("야구 방망이가 보이나요?",499,22,gold);
      center("역 이름과 소지품을 연결해 보세요.",541,17);
      title("이번 역, 누가 내릴까요?");
      text("내릴 승객을 맞혀 월요일부터 금요일까지 매일 앉으세요.",559,261,22,ink,650);
      row(342,"방향키 · WASD","승객 고르기  ·  마우스 클릭도 가능");
      row(418,"Space 한 번","자리 잡기  ·  경쟁 신호가 뜨면 연타!");
      tip("하루 3번의 기회를 다 쓰면 종료! 처음엔 대학생 모드를 추천해요.");
    }else if(guidePage===1){
      center("같은 자세, 다른 목적지",194,23);
      const u=(t%2.6)/1.8;
      for(const [i,real] of [true,false].entries()){
        const x=192+179*i;
        panel(x-76,316,152,133,15,"#537bb2");
        const {lift,turn,lean}=cuePose(u,Math.floor(t/2.6)%2===0,1);
        ctx.save();ctx.translate(x+12*lean,448-15*Math.abs(lean));ctx.rotate(.08*lean);
        portrait(0,-70,-185,2.5,!real && u>.48 && u<1?2:-1,0,lift,turn);ctx.restore();
        pill(x-70,475,140,40,real?"하차 신호":"트릭",real?mint:gold,ink,20);
        text(real?"이번 역 하차":"폰만 확인",x,546,17,"#fff",700,"center");
      }
      title("엉덩이를 들면 다 내릴까요?");
      text("같은 자세라도 역 이름과 소지품, 통화를 함께 봐요.",559,264,21,ink,700);
      text("트릭은 폰 확인 · 기지개 · 다시 잠들기로 이어져요.",559,305,20,ink,550);
      roles.forEach((r,i)=>row(367+i*67,r.name+" · "+r.difficulty,"탐색 "+r.seconds+"초   /   남은 "+r.hint+"초에 통화 힌트"));
      tip("하차 동작 중이나 끝난 뒤 0.75초 안에 맞히면 100점 추가!");
    }else{
      center("빈자리 쟁탈전",193,25,gold);
      portrait(role.avatar,116,241,2.1,-1,0,0,0,null,true);
      portrait(2,332,241,2.1);
      center("VS",314,29);
      const share=reduceTrainMotion.matches?61:Math.round(48+16*(1-Math.cos(t*3))/2);
      panel(124,431,316,23,11,"#ff957a");panel(124,431,316*share/100,23,11,mint);
      panel(280,423,4,39,2,"#fff");
      center("나  "+share+"%     ·     상대  "+(100-share)+"%",494,21);
      center("3초 뒤 내 비율이 50%를 넘으면 승리!",544,19,mint);
      title("신호가 뜨면 Space 연타!");
      text("주 1회 일반 경쟁 외에 빌런과도 겨뤄요. 쩍벌마스터는 다리 싸움!",559,263,18,ink,650);
      row(327,"기회 −1","오답 · 시간 초과 · 경쟁 패배");
      row(390,"다음 칸","기회 1회 사용 · 마지막 기회엔 이동 불가");
      row(453,"착석 점수","남은 기회당 100점  ·  빌런 승리는 100점");
      tip("스피커맨의 분홍 대사는 가짜! 좌석 번호가 있는 통화를 보세요.");
    }
    pill(70,635,195,64,guidePage?"←  이전 장":"승객 도감","#314957","#fff",20);
    pill(284,635,200,64,"연습하기","#314957","#fff",20);
    text("←  →   장 넘기기     "+(guidePage+1)+" / 3",675,668,18,"#c3d6dc",650,"center");
    pill(887,635,323,64,guidePage<2?"다음 장   ·   "+stops[guidePage+1]+"  →":role.name+" 모드 시작  →",mint,ink,21);
  }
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
        if(i===2 && !special && rider.destinations.length<stationPool.length){
          text(rider.destinations.slice(0,3).join(" · "),216,579,16,"#fff",650);
          text(rider.destinations.slice(3).join(" · "),216,606,16,"#fff",650);
        }else text(value,216,466+i*61,i===2?16:20,"#fff",650);
      }
      drawRoster(entry);
      text(special?"같은 칸에서 재도전해도 빌런은 남아 있어요.":"목적지 후보와 행동, 통화 내용을 함께 살펴보세요.",70,691,17,sub,600);
    }else manual();
  }
  function drawRoster(active=-1){
    passengerTypes.forEach((t,i)=>{
      const x=680+i%4*134,y=99+Math.floor(i/4)*153;
      ctx.fillStyle=i===active?"#416b67":"#243946";roundRect(ctx,x,y,122,143,16);ctx.fill();
      if(i===active){ctx.strokeStyle="#baf1cf";ctx.lineWidth=3;ctx.stroke();}
      portrait(i,x+23,y+5,1.35);
      text(t.label,x+61,y+122,16,"#e1eee4",700,"center");
    });
    villains.forEach((v,i)=>{
      const x=680+i%2*268;
      ctx.save();ctx.translate(0,i<2?-84:0);
      ctx.fillStyle=active===specialIndex+i?"#416b67":"#243946";
      roundRect(ctx,x,644,256,77,16);ctx.fill();
      ctx.strokeStyle="#ffdc91";ctx.lineWidth=2;ctx.stroke();
      v.draw(x+40,682,.83,0);
      text("스페셜 빌런",x+86,669,13,"#ffdc91",800);
      text(v.label,x+86,696,18,"#fff",800);
      ctx.restore();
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
  const reduceTrainMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
  function drawPlatform(){
    const ink="#102338",mint="#74e5ba",light="#fff2c4";
    const sky=ctx.createLinearGradient(0,0,0,760);
    sky.addColorStop(0,"#29406a");sky.addColorStop(.59,"#ffac82");sky.addColorStop(1,ink);
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    const line=(x,y,u,v,w,c)=>{
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke();
    };
    panel(655,184,100,100,50,"#ffdd98");
    for(let i=0;i<18;i++){
      const x=530+i*45,y=250+i*63%143;
      panel(x,y,44,480-y,2,"#445477");
      for(let j=0;j<5;j++)panel(x+8,y+10+j*21,22,7,1,j%3?"#607394":"#ffd596");
    }
    panel(0,460,W,300,0,ink);
    for(let i=0;i<11;i++)panel(650,460+i*i*3,630,4+i,1,"#294159");
    for(const d of [-1,1])line(960+d*45,460,960+d*256,760,12,"#92a6b3");
    panel(0,0,W,86,0,"#15293c");
    for(let i=0;i<8;i++)line(530+i*108,0,635+i*88,86,9,"#233c52");
    panel(535,55,750,10,4,light);
    for(const x of [645,1240])panel(x,80,27,434,2,"#2b4056");
    panel(0,0,646,760,0,"#122a3b");
    for(let i=0;i<14;i++)for(let j=0;j<12;j++)panel(i*50-25*(j%2),j*62,48,60,2,"#172f40");
    panel(0,112,645,7,2,"#327669");
    panel(60,89,540,50,20,"#172f40");
    pill(70,96,163,36,"②  SUBWAY WAR",mint,ink,16);
    panel(615,0,18,760,2,"#203d50");
    panel(632,0,6,760,1,"#476076");
    // Fixed platform foreground, moving carriages behind it.
    ctx.save();
    ctx.beginPath();ctx.rect(639,0,641,H);ctx.clip();
    panel(639,555,641,135,0,ink);
    panel(639,666,641,7,0,"#65768a");
    const distance=reduceTrainMotion.matches?0:performance.now()*.136;
    const pitch=744, first=Math.floor(distance/pitch);
    const metal=ctx.createLinearGradient(0,224,0,618);
    metal.addColorStop(0,"#91aabe");metal.addColorStop(.09,"#fff7e4");
    metal.addColorStop(.62,"#e2edf0");metal.addColorStop(1,"#95b2c2");
    function windowPane(x,w,riders){
      panel(x,317,w,173,16,ink);
      ctx.save();roundRect(ctx,x+6,323,w-12,161,11);ctx.clip();
      panel(x,323,w,161,0,"#476682");
      panel(x,330,w,7,1,light);
      for(let j=32;j<w;j+=80){
        line(x+j,338,x+j,355,4,mint);
        line(x+j,355,x+j-10,371,4,mint);
        line(x+j,355,x+j+10,371,4,mint);
        line(x+j-10,371,x+j+10,371,4,mint);
      }
      riders.forEach((id,j)=>portrait(id%passengerTypes.length,x+8+j*94,377+(j%2)*9,1.5));
      for(let j=0;j<w;j+=160)line(x+j+105,319,x+j+5,490,25,"#ffffff1c");
      ctx.restore();
    }
    for(let n=first;n<=first+1;n++){
      ctx.save();ctx.translate(639+n*pitch-distance,0);
      panel(-35,289,60,294,5,"#26384c");
      for(let i=-23;i<0;i+=8)panel(i,299,4,270,2,"#435566");
      panel(67,215,241,42,15,"#8198aa");
      for(let i=86;i<280;i+=13)panel(i,220,6,13,2,"#425668");
      panel(35,609,655,32,8,"#35485b");
      for(const x of [72,168,550,646]){
        panel(x-29,608,58,58,29,"#48586d");
        panel(x-20,617,40,40,20,ink);
        panel(x-8,629,16,16,8,"#718697");
      }
      panel(0,230,720,392,24,ink);
      panel(5,235,710,380,19,metal);
      panel(5,259,710,6,0,"#768ea0");
      panel(5,510,710,48,0,"#0a907c");
      panel(5,510,710,6,0,mint);
      panel(5,600,710,6,0,"#718ea2");
      const k=n*6;
      windowPane(29,300,[k+1,k,k+4]);
      windowPane(582,106,[k+2]);
      panel(347,275,218,340,12,ink);
      for(const x of [352,459]){
        panel(x,281,101,326,7,metal);
        panel(x,510,101,48,0,"#0a907c");
        panel(x,510,101,6,0,mint);
        windowPane(x+6,89,[k+(x===352?3:5)]);
      }
      pill(70,272,216,35,"●   "+(role.avatar?"신촌":"강남")+" 방면    급행",ink,"#ffcf76",17);
      text("②   SEOUL  METRO",48,536,16,"#fff",800);
      text("20"+String(n%10+10),634,536,17,"#fff",750,"center");
      ctx.restore();
    }
    ctx.restore();
    panel(639,690,641,70,0,"#526579");
    panel(639,690,641,8,0,"#cfdbdd");
    panel(639,711,641,31,1,"#ffc75d");
    for(let i=0;i<39;i++)panel(648+i*17,718,8,17,4,"#dc9841");
    panel(763,85,396,61,9,ink);
    text("월",798,116,18,mint,800,"center");
    line(826,116,1090,116,5,mint);
    for(let i=0;i<5;i++)panel(818+i*66,108,16,16,8,"#fff");
    text("금",1121,116,18,mint,800,"center");
  }
  function drawTitle() {
    ctx.save();drawPlatform();ctx.restore();
    drawCaption("앉을래 말래",190);
    drawCaption("애매하긴 해★",264);
    text(role.line, 71, 329, 17, "#c5d1ce", 500);
    text("환승역 25곳 중 하루 한 역씩, 5일간 자리를 잡아 보세요.", 71, 357, 17, "#c5d1ce", 500);
    text("오늘의 주인공",70,395,14,"#d2e0df",700);
    text("← → 선택    ·    SPACE 시작",584,395,13,"#adc1c7",600,"right");
    roles.forEach((r,i)=>{
      const x=70+i*264, active=r===role;
      ctx.fillStyle=active?r.color:"#253946";
      roundRect(ctx,x,415,250,98,15);ctx.fill();
      portrait(r.avatar,x+14,424,1,-1,0,0,0,null,true);
      text(r.name,x+86,448,21,active?"#142630":"#e7f0ee",800);
      text(r.route+" · "+r.seconds+"초",x+86,480,16,active?"#305466":r.color,650);
      pill(x+171,433,69,29,r.difficulty,i?"#ffcc80":"#d6eeff","#142630",15);
    });
    ctx.fillStyle=role.color;roundRect(ctx,70,540,514,56,13);ctx.fill();
    text(role.verb+" 시작하기   →",327,568,19,"#142630",800,"center");
    text("최고 기록   "+String(state.savedBest).padStart(4,"0"),584,114,16,"#c5d1ce",650,"right");
    menuItems.forEach((name,i)=>pill(70+i*175,617,164,58,name,"#324d5e","#ddfff0",18));
  }
  let endingStart=0;
  function endingMotion(win,t){
    const ink="#102338",mint="#74e5ba", student=role.avatar;
    const wave=Math.sin(t*1.65), sway=Math.sin(t*3)+.21*Math.sin(t*7);
    const x=400+(win?3*wave:16*sway), y=win?203+3*wave:155+5*Math.sin(t*6);
    function stroke(points,c,w){
      ctx.beginPath();ctx.lineJoin=ctx.lineCap="round";
      for(const [a,b] of points)ctx.lineTo(a,b);
      ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
    }
    ctx.save();
    ctx.translate(400,380);
    const zoom=.92+.08*ease(t/1.2);
    ctx.scale(zoom,zoom);ctx.translate(-400,-380);
    // A close-up through the same carriage window as the title.
    panel(48,56,704,648,46,ink);
    roundRect(ctx,55,63,690,634,40);ctx.clip();
    panel(55,63,690,634,0,"#dbe8e9");
    panel(55,77,690,8,0,"#abc1ca");
    pill(274,97,252,39,"●   "+(student?"신촌":"강남")+" 방면    급행",ink,"#ffcf76",19);
    panel(83,151,634,465,35,ink);
    ctx.save();roundRect(ctx,94,162,612,443,25);ctx.clip();
    const sky=ctx.createLinearGradient(0,160,0,476);
    sky.addColorStop(0,"#345374");sky.addColorStop(1,win?"#ffd295":"#ed9077");
    ctx.fillStyle=sky;ctx.fillRect(94,162,612,443);
    panel(186,270,82,82,41,"#ffe8a9");
    for(let j=0;j<2;j++){
      const speed=t*(j?152:57);
      for(let i=0;i<10;i++){
        const n=i+Math.floor(speed/80), left=94+i*80-speed%80;
        const top=299+57*j+(n*47)%93;
        panel(left,top,78,210,3,j?"#435873":"#85829a");
        for(let k=0;k<4;k++)panel(left+12,top+13+k*21,36,7,2,"#ffe3ad99");
      }
    }
    panel(94,443,612,162,0,"#284561");
    for(let i=0;i<3;i++){
      panel(96+i*204,451,200,91,15,"#4877b2");
      panel(96+i*204,544,200,34,12,"#668ed3");
    }
    panel(94,171,612,11,4,"#fff1c7");
    for(const a of [161,267,548,649]){
      const b=a+6*sway;
      stroke([[a,183],[b,224],[b-25,264],[b+25,264],[b,224]],mint,9);
    }
    if(!win){
      for(const [k,u,v] of [[5,47,252],[7,188,230],[4,442,231],[2,572,251]])
        portrait(k,u+8*sway,v,3.6);
      panel(94,162,612,443,0,"#12233755");
      const coat=student?varsitySleeve:passengerTypes[student].color;
      stroke([[x+86,y+231],[x+144,342],[548+6*sway,277]],coat,45);
      if(student)panel(526+6*sway,281,45,16,5,varsityGreen);
      panel(526+6*sway,246,44,43,17,heroSkin);
    }
    if(!win){
      // Standing riders extend below the window sill.
      panel(94,476,612,130,0,"#253850");
      for(const leg of [-1,1]){
        panel(x+leg*52-35,467,70,146,16,"#38475e");
      }
    }
    portrait(student,x-148.4,y,5.3,win?3:-1,0,0,0,{win,wave});
    if(win){
      for(let i=0;i<3;i++){
        const phase=(t*.41+i/3)%1;
        ctx.globalAlpha=Math.sin(phase*Math.PI);
        text("Z",505+82*phase,362-147*phase,23+23*phase,"#fff8d5",900,"center");
      }
      ctx.globalAlpha=1;
    }else{
      for(const a of [-1,1]){
        const d=(t*.8+(a+1)*.25)%1;
        ctx.globalAlpha=Math.sin(Math.PI*d);
        panel(x+a*76-7,y+133+44*d*d,15,23,7,"#cff6ff");
      }
      ctx.globalAlpha=1;
      portrait(3,12+12*sway,369,4.8);
      portrait(6,514+10*sway,365,4.8);
    }
    stroke([[231,162],[65,558]],"#ffffff12",50);
    stroke([[760,234],[587,650]],"#ffffff12",18);
    ctx.restore();
    panel(55,637,690,60,0,"#0a907c");
    panel(55,637,690,7,0,mint);
    text("②   SEOUL  METRO",102,669,18,"#fff",850);
    text("월       화       수       목       금",686,669,17,"#fff",750,"right");
    ctx.restore();
  }
  function drawEnding(){
    const win=state.screen==="clear", student=role.avatar;
    const t=(performance.now()-endingStart)/1000;
    const accent=win?"#baf1cf":"#ffba90", ink="#192538";
    ctx.save();
    const glow=ctx.createRadialGradient(390,370,40,390,370,570);
    glow.addColorStop(0,win?"#355967":"#483b54");
    glow.addColorStop(1,"#102032");
    ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
    endingMotion(win,reduceTrainMotion.matches?1.4:t);
    ctx.globalAlpha=ease((t-.25)/.65);
    pill(822,130,197,39,dayNames[state.day]+"  ·  "+role.route,accent,ink,17);
    text(win?"이번 주도 착석 성공!":"오늘은 서서 간다…",822,232,39,"#fff",850);
    text(win?(student?"1교시까지 조금만 더 자자.":"회의 전까지 눈 좀 붙이자."):(student?"강의실까지 걸어갈 힘은 남았나…":"출근도 전에 다리가 풀린다…"),823,290,20,"#bdd0de",600);
    ctx.fillStyle="#496075";ctx.fillRect(822,349,353,1);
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
      if(villainPending() && sceneAge>=2){
        state.focus=commotion.id;
        commotion.vacated=true;
        startDuel();
      }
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
    return state.screen==="play" && !villainPending() && !duel && !transfer && !intro && state.misses<2;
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
    if(canChangeCar() && onCarButton(x,y)){nextCar("새 승객을 살펴보세요");return;}
    if(duel || transfer)return;
    if(state.screen==="practice"){practiceClick(x,y);return;}
    if(["guide","book"].includes(state.screen)){
      if(x>=1020&&x<=1210&&y>=48&&y<=96)home();
      else if(state.screen==="book"){
        const i=cardIndex(x,y);if(i>=0)entry=i;
      }else guideClick(x,y);
      return;
    }
    if(state.screen==="title"){
      const menu=menuIndex(x,y);
      if(menu===0){guidePage=0;state.screen="guide";return;}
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
    if(state.screen==="guide"){
      if(key==="arrowright"||key==="arrowleft"){
        ev.preventDefault();
        if(!ev.repeat)guidePage=clamp(guidePage+(key==="arrowright"?1:-1),0,stops.length-1);
      }
      return;
    }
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
