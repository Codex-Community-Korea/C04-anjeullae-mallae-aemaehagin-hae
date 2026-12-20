(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const toast = document.getElementById("toast");
  const W = canvas.width, H = canvas.height;
  const stations = ["홍대입구", "강남", "신촌", "종로3가", "잠실"];
  const stationSigns = [
    { code: "239", line: "2\uD638\uC120", color: "#00A84F", dark: "#08723b", before: "\ud569\uc815", beforeCode: "238", after: "\uc2e0\ucd0c", afterCode: "240", transfer: [] },
    { code: "222", line: "2\uD638\uC120", color: "#00A84F", dark: "#08723b", before: "\uc5ed\uc0bc", beforeCode: "221", after: "\uad50\ub300", afterCode: "223", transfer: [{ n: "S", color: "#D4003B" }] },
    { code: "240", line: "2\uD638\uC120", color: "#00A84F", dark: "#08723b", before: "\uc774\ub300", beforeCode: "241", after: "\ud64d\ub300\uc785\uad6c", afterCode: "239", transfer: [] },
    { code: "329", line: "3\uD638\uC120", color: "#EF7C1C", dark: "#A64F14", before: "\uc744\uc9c0\ub85c3\uac00", beforeCode: "330", after: "\uc548\uad6d", afterCode: "328", transfer: [{ n: "1", color: "#0052A4" }, { n: "5", color: "#8B50A4" }] },
    { code: "216", line: "2\uD638\uC120", color: "#00A84F", dark: "#08723b", before: "\uc7a0\uc2e4\uc0c8\ub0b4", beforeCode: "217", after: "\uc7a0\uc2e4\ub098\ub8e8", afterCode: "215", transfer: [{ n: "8", color: "#E6186C" }] }
  ];
  const passengerTypes = [
    { id: "office", label: "회사원", item: "서류 가방", icon: "▣", color: "#4a6980", destinations: ["강남", "종로3가", "홍대입구"] },
    { id: "student", label: "학생", item: "전공책", icon: "▤", color: "#6b788d", destinations: ["신촌", "홍대입구", "종로3가"] },
    { id: "camera", label: "나들이객", item: "카메라", icon: "▣", color: "#a37050", destinations: ["홍대입구", "잠실", "신촌"] },
    { id: "shopper", label: "쇼핑객", item: "쇼핑백", icon: "▱", color: "#9a6b72", destinations: ["잠실", "홍대입구", "종로3가"] },
    { id: "gym", label: "운동인", item: "운동 가방", icon: "◉", color: "#567b70", destinations: ["강남", "잠실", "신촌"] },
    { id: "coffee", label: "직장인", item: "텀블러", icon: "▯", color: "#92745b", destinations: ["종로3가", "강남", "홍대입구"] }
  ];
  const actions = ["문 쪽을 살핀다", "가방을 정리한다", "휴대폰을 확인한다", "잠시 졸고 있다"];
  const actionIcon = ["↗", "⌑", "▣", "z"];
  const dayNames = ["월요일", "화요일", "수요일", "목요일", "금요일"];
  const daySeconds = [10, 9, 8, 7, 6];
  const successArt = new Image();
  successArt.src = "assets/commute-success.png";
  const failureArt = new Image();
  failureArt.src = "assets/commute-fail.png";

  const state = {
    screen: "title", day: 0, score: 0, misses: 0, stop: 0,
    timeLeft: 10, focus: 0, passengers: [], lastTick: 0,
    result: null, savedBest: Number(localStorage.getItem("sitBest") || 0), flash: 0,
    hover: -1, clickButton: null, help: false
  };

  const rand = n => Math.floor(Math.random() * n);
  const pick = xs => xs[rand(xs.length)];
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const roundRect = (c, x, y, w, h, r) => {
    c.beginPath(); c.roundRect(x, y, w, h, r);
  };

  function seatBox(i) {
    const coach = Math.floor(i / 14), within = i % 14;
    const row = Math.floor(within / 7), col = within % 7;
    return { coach, row, col, x: 74 + coach * 568 + col * 70, y: row === 0 ? 267 : 439, w: 56, h: 78 };
  }
  function nearestFocus(px, py) {
    let best = 0, d = Infinity;
    for (let i = 0; i < 28; i++) {
      const b = seatBox(i), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      const nd = (px - cx) ** 2 + (py - cy) ** 2;
      if (nd < d) { d = nd; best = i; }
    }
    return best;
  }
  function showToast(text) {
    toast.textContent = text; toast.classList.add("show");
    clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove("show"), 1250);
  }

  function newRound() {
    state.timeLeft = daySeconds[state.day];
    const targetStation = stations[state.day];
    state.passengers = Array.from({ length: 28 }, (_, i) => {
      const type = pick(passengerTypes);
      const destination = pick(type.destinations);
      const isTarget = destination === targetStation;
      const action = Math.random() < (isTarget ? .68 : .30) ? pick([0, 1]) : pick([2, 3]);
      return { type, destination, action, id: i, left: false };
    });
    if (!state.passengers.some(p => p.destination === targetStation)) {
      const chosen = state.passengers[rand(28)];
      const candidates = passengerTypes.filter(t => t.destinations.includes(targetStation));
      chosen.type = pick(candidates);
      chosen.destination = targetStation;
      chosen.action = Math.random() < .68 ? pick([0, 1]) : pick([2, 3]);
    }
    state.focus = rand(28);
    state.lastTick = performance.now();
  }
  function startGame() {
    state.screen = "play"; state.day = 0; state.score = 0; state.misses = 0; state.stop = 0; state.help = false;
    newRound();
  }
  function selectedPassenger() { return state.passengers[state.focus]; }

  function attemptSeat() {
    if (state.screen !== "play") return;
    const p = selectedPassenger();
    state.flash = 1;
    if (p.destination === stations[state.day]) {
      const points = Math.max(100, 300 - state.stop * 100);
      state.score += points;
      showToast(`${points}점 · 자리를 잡았다!`);
      state.result = { kind: "day", points, passenger: p, station: stations[state.day] };
      if (state.day === 4) {
        state.screen = "clear";
        if (state.score > state.savedBest) {
          state.savedBest = state.score;
          localStorage.setItem("sitBest", String(state.score));
        }
      } else {
        state.day++;
        state.misses = 0;
        state.stop = 0;
        newRound();
      }
      return;
    }
    state.misses++; state.stop++;
    if (state.misses >= 3) {
      state.screen = "over";
      return;
    }
    showToast(`앗, 계속 타시네요 · 기회 ${3 - state.misses}번 남음`);
    newRound();
  }

  function moveFocus(dx, dy) {
    if (state.screen !== "play") return;
    const b = seatBox(state.focus);
    let coach = b.coach, row = b.row, col = b.col;
    if (dx) {
      col += dx;
      if (col < 0) { coach = Math.max(0, coach - 1); col = 6; }
      if (col > 6) { coach = Math.min(1, coach + 1); col = 0; }
    }
    if (dy) row = clamp(row + dy, 0, 1);
    state.focus = coach * 14 + row * 7 + col;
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
    text("출근길", 36, 25, 11, "#8ea1ac", 700);
    text(dayNames[state.day], 36, 50, 20, "#f4f5f1", 800);
    const progressX = 147, progressW = 260;
    for (let i = 0; i < 5; i++) {
      const x = progressX + i * 52;
      ctx.fillStyle = i < state.day ? "#9bd9b2" : (i === state.day ? "#eeb477" : "#354654");
      roundRect(ctx, x, 39, 37, 4, 2); ctx.fill();
      text(["월", "화", "수", "목", "금"][i], x + 18, 57, 9, i === state.day ? "#f3f2e9" : "#7d8a95", 600, "center");
    }
    text("\uC774\uBC88 \uC5ED", 520, 39, 14, "#c4f0d2", 750);
    text("\uD0D0\uC0C9 \uC2DC\uAC04", 640, 18, 10, "#8ea1ac", 600, "center");
    text(`${Math.ceil(state.timeLeft)}\uCD08`, 640, 40, 18, state.timeLeft <= 3 ? "#ffad68" : "#f4f5f1", 800, "center");
    ctx.fillStyle = "#283946"; roundRect(ctx, 568, 57, 144, 5, 3); ctx.fill();
    ctx.fillStyle = state.timeLeft <= 3 ? "#f19c6d" : "#b5e5c6";
    roundRect(ctx, 568, 57, Math.max(0, 144 * state.timeLeft / daySeconds[state.day]), 5, 3); ctx.fill();
    text("점수", 1011, 23, 10, "#8ea1ac", 600);
    text(String(state.score).padStart(4, "0"), 1011, 50, 19, "#f4f5f1", 800);
    text("\uC5ED \uAE30\uD68C", 1128, 23, 10, "#8ea1ac", 600);
    for (let i = 0; i < 3; i++) {
      const x = 1128 + i * 25;
      ctx.beginPath(); ctx.arc(x + 5, 50, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < 3 - state.misses ? "#f2a879" : "#34424d"; ctx.fill();
      if (i < 3 - state.misses) { ctx.beginPath(); ctx.arc(x + 5, 50, 2.2, 0, Math.PI * 2); ctx.fillStyle = "#593d3a"; ctx.fill(); }
    }
  }
  function drawStation() {
    const sign = stationSigns[state.day];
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
    text(stations[state.day], 649, 130, 25, "#17221d", 850, "center");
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
    ctx.fillStyle = "rgba(11,18,23,.72)"; roundRect(ctx, 282, 183, 716, 20, 10); ctx.fill();
    text("\uC774\uBC88 \uC5ED\uC5D0\uC11C \uB0B4\uB9B4 \uC2B9\uAC1D\uC744 \uCC3E\uC544 \uADF8 \uC55E\uC5D0 \uC11C\uC138\uC694.", 640, 193, 10, "#d9e4dc", 650, "center");
  }
  function drawCoach(coach) {
    const x = 44 + coach * 568, y = 205, w = 550, h = 388;
    ctx.fillStyle = "#253744"; roundRect(ctx, x, y, w, h, 20); ctx.fill();
    ctx.strokeStyle = "rgba(213,232,222,.26)"; ctx.lineWidth = 1.2; roundRect(ctx, x, y, w, h, 20); ctx.stroke();
    ctx.fillStyle = "#304651"; roundRect(ctx, x + 12, y + 12, w - 24, 84, 11); ctx.fill();
    ctx.fillStyle = "#a9c6bd"; ctx.globalAlpha = .65;
    for (let j = 0; j < 7; j++) {
      const wx = x + 28 + j * 71;
      ctx.fillStyle = j % 2 ? "#314753" : "#3b5360"; roundRect(ctx, wx, y + 22, 60, 60, 6); ctx.fill();
      ctx.fillStyle = "rgba(207,228,213,.12)"; ctx.fillRect(wx + 4, y + 26, 52, 2);
      ctx.fillStyle = j % 2 ? "#c6a379" : "#718c8a";
      ctx.beginPath(); ctx.arc(wx + 18, y + 64, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(wx + 11, y + 72, 14, 9);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#1b2933"; roundRect(ctx, x + 12, y + 119, w - 24, 140, 13); ctx.fill();
    ctx.fillStyle = "rgba(221,238,229,.035)"; ctx.fillRect(x + 22, y + 185, w - 44, 3);
    ctx.fillStyle = "#2d404b"; roundRect(ctx, x + 10, y + 274, w - 20, 100, 12); ctx.fill();
    ctx.fillStyle = "#4b5c61"; roundRect(ctx, x + 14, y + 286, w - 28, 3, 2); ctx.fill();
    text(coach === 0 ? "01호차" : "02호차", x + 24, y + 362, 9, "#7f929a", 700);
    if (coach === 0) {
      ctx.fillStyle = "#334853"; roundRect(ctx, x - 3, y + 150, 20, 93, 7); ctx.fill();
    } else {
      ctx.fillStyle = "#334853"; roundRect(ctx, x + w - 17, y + 150, 20, 93, 7); ctx.fill();
    }
  }
  function drawItemIcon(type, cx, cy, size) {
    const scale = size / 28;
    ctx.save(); ctx.translate(cx - 14 * scale, cy - 14 * scale); ctx.scale(scale, scale);
    ctx.fillStyle = type.color; ctx.beginPath(); ctx.arc(14, 14, 13.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff9ed"; ctx.fillStyle = "#fff9ed"; ctx.lineWidth = 1.8; ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (type.id === "office") {
      roundRect(ctx, 5, 10, 18, 12, 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, 10); ctx.lineTo(10, 7); ctx.lineTo(18, 7); ctx.lineTo(18, 10); ctx.moveTo(5, 15); ctx.lineTo(23, 15); ctx.moveTo(12, 15); ctx.lineTo(12, 17); ctx.lineTo(16, 17); ctx.lineTo(16, 15); ctx.stroke();
    } else if (type.id === "student") {
      ctx.beginPath(); ctx.moveTo(5, 8); ctx.quadraticCurveTo(10, 7, 14, 10); ctx.quadraticCurveTo(18, 7, 23, 8); ctx.lineTo(23, 21); ctx.quadraticCurveTo(18, 20, 14, 23); ctx.quadraticCurveTo(10, 20, 5, 21); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, 10); ctx.lineTo(14, 22); ctx.moveTo(8, 12); ctx.lineTo(11, 13); ctx.moveTo(17, 13); ctx.lineTo(20, 12); ctx.stroke();
    } else if (type.id === "camera") {
      roundRect(ctx, 5, 10, 18, 12, 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(9, 10); ctx.lineTo(11, 7); ctx.lineTo(17, 7); ctx.lineTo(19, 10); ctx.stroke();
      ctx.beginPath(); ctx.arc(14, 16, 4, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(14, 16, 1, 0, Math.PI * 2); ctx.fill();
    } else if (type.id === "shopper") {
      roundRect(ctx, 6, 11, 16, 12, 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, 12); ctx.quadraticCurveTo(10, 6, 14, 6); ctx.quadraticCurveTo(18, 6, 18, 12); ctx.stroke();
    } else if (type.id === "gym") {
      ctx.beginPath(); ctx.moveTo(7, 14); ctx.lineTo(21, 14); ctx.moveTo(9, 10); ctx.lineTo(9, 18); ctx.moveTo(6, 11); ctx.lineTo(6, 17); ctx.moveTo(19, 10); ctx.lineTo(19, 18); ctx.moveTo(22, 11); ctx.lineTo(22, 17); ctx.stroke();
    } else {
      roundRect(ctx, 8, 9, 12, 15, 3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(7, 8); ctx.lineTo(21, 8); ctx.moveTo(10, 6); ctx.lineTo(18, 6); ctx.moveTo(11, 13); ctx.lineTo(17, 13); ctx.stroke();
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
      ctx.strokeStyle = "#c2f0d2"; ctx.lineWidth = 1.5; roundRect(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 10); ctx.stroke();
    }
    ctx.fillStyle = seatColor; roundRect(ctx, b.x + 4, b.y + 9, b.w - 8, b.h - 18, 9); ctx.fill();
    ctx.strokeStyle = "rgba(177,198,225,.36)"; ctx.lineWidth = 1; roundRect(ctx, b.x + 4, b.y + 9, b.w - 8, b.h - 18, 9); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.08)"; roundRect(ctx, b.x + 8, b.y + 13, b.w - 16, 5, 3); ctx.fill();
    const center = b.x + b.w / 2, headY = b.y + 26;
    ctx.fillStyle = ["#dbb796", "#c99a78", "#e1b994", "#b98268", "#d8ad8a"][i % 5];
    ctx.beginPath(); ctx.arc(center, headY, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i % 3 === 0 ? "#293640" : "#51443d";
    ctx.beginPath(); ctx.arc(center, headY - 4, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.type.color; roundRect(ctx, center - 16, headY + 11, 32, 22, 9); ctx.fill();
    ctx.strokeStyle = "rgba(236,240,226,.25)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(center - 9, headY + 16); ctx.lineTo(center - 10, headY + 28); ctx.moveTo(center + 9, headY + 16); ctx.lineTo(center + 10, headY + 28); ctx.stroke();
    // Large pictograms make each passenger's carried item readable at a glance.
    drawItemIcon(p.type, b.x + b.w - 8, b.y + b.h - 12, 28);
    if (focused) {
      ctx.fillStyle = "#d5f5dc"; roundRect(ctx, center - 3, b.y - 15, 6, 6, 3); ctx.fill();
    }
  }
  function drawPlayer() {
    const b = seatBox(state.focus);
    const px = b.x + b.w / 2, py = b.row === 0 ? b.y + 99 : b.y - 19;
    ctx.fillStyle = "rgba(7,13,19,.4)"; ctx.beginPath(); ctx.ellipse(px, py + 15, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f4b377"; ctx.beginPath(); ctx.arc(px, py - 5, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f0eee4"; roundRect(ctx, px - 8, py + 3, 16, 19, 6); ctx.fill();
    ctx.fillStyle = "#243845"; roundRect(ctx, px - 9, py + 19, 7, 9, 3); ctx.fill(); roundRect(ctx, px + 2, py + 19, 7, 9, 3); ctx.fill();
    ctx.strokeStyle = "#f4c08c"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py + 5); ctx.lineTo(px + 9, py + 10); ctx.stroke();
    pill(px - 24, py - 38, 48, 17, "나", "#f0b477", "#1b2732", 9);
  }
  function drawGameScene() {
    drawBg(); drawHud(); drawStation(); drawCoach(0); drawCoach(1);
    for (let i = 0; i < 28; i++) drawPassenger(i);
    drawPlayer();
    const p = selectedPassenger(), b = seatBox(state.focus);
    ctx.fillStyle = "#314650"; roundRect(ctx, 36, 610, 380, 111, 12); ctx.fill();
    text("\uC790\uB9AC \uCC3E\uAE30", 56, 632, 10, "#91a4ad", 700);
    pill(56, 648, 130, 25, "\uBC29\uD5A5\uD0A4 / WASD", "#405762", "#e3ece6", 9);
    text("\uC2B9\uAC1D \uC120\uD0DD", 198, 661, 11, "#c0cbc6", 600);
    pill(56, 683, 94, 24, "ENTER / E", "#c2ebce", "#172631", 9);
    text("\uC790\uB9AC \uC7A1\uAE30", 164, 695, 11, "#c0cbc6", 600);
    ctx.fillStyle = "rgba(10,17,25,.9)"; roundRect(ctx, 432, 610, 812, 111, 12); ctx.fill();
    ctx.strokeStyle = "rgba(198,224,209,.14)"; roundRect(ctx, 432, 610, 812, 111, 12); ctx.stroke();
    text("\uC120\uD0DD\uD55C \uC2B9\uAC1D", 454, 632, 11, "#8fa3ad", 650);
    text(`${b.coach + 1}\uD638\uCC28 \u00b7 ${b.row === 0 ? "\uCC3D\uAC00" : "\uD1B5\uB85C"} ${b.col + 1}\uBC88`, 1222, 632, 11, "#9aadb3", 550, "right");
    drawItemIcon(p.type, 490, 676, 48);
    text(p.type.label, 528, 658, 21, "#f0f2eb", 800);
    text(`${p.type.item}  \u00b7  ${actions[p.action]}`, 528, 692, 15, "#c5d4cd", 600);
  }

  function drawTitle() {
    drawBg();
    ctx.save();
    ctx.fillStyle = "rgba(210,233,218,.035)"; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 7; i++) {
      const x = 718 + (i % 4) * 127, y = 135 + Math.floor(i / 4) * 160;
      ctx.fillStyle = "rgba(192,222,207,.08)"; roundRect(ctx, x, y, 94, 134, 16); ctx.fill();
      ctx.fillStyle = "rgba(203,228,212,.12)"; ctx.beginPath(); ctx.arc(x + 47, y + 47, 19, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(203,228,212,.13)"; roundRect(ctx, x + 23, y + 72, 48, 44, 14); ctx.fill();
    }
    ctx.restore();
    pill(69, 100, 145, 28, "MORNING RUSH · 01", "rgba(185,239,207,.12)", "#c0efd0", 10);
    text("앉을래 말래,", 67, 207, 50, "#f2f3ed", 850);
    text("애매하긴 해", 67, 267, 50, "#c5efcf", 850);
    text("빈자리를 기다리는 사람들 사이", 71, 329, 17, "#c5d1ce", 500);
    text("누가 다음 역에서 내릴지 맞혀보세요.", 71, 357, 17, "#c5d1ce", 500);
    ctx.fillStyle = "rgba(224,239,228,.06)"; roundRect(ctx, 70, 407, 514, 95, 13); ctx.fill();
    text("월요일부터 금요일까지, 자리를 향한 눈치 싸움.", 91, 433, 14, "#e8eee6", 700);
    text("승객의 소지품과 행동을 관찰하고 먼저 자리를 선점하세요.", 91, 463, 12, "#a6b9b4", 500);
    ctx.fillStyle = "#c0edcd"; roundRect(ctx, 70, 542, 202, 54, 12); ctx.fill();
    text("출근 시작하기", 171, 569, 15, "#142630", 800, "center");
    text("ENTER", 294, 569, 9, "#7f9499", 700);
    text("기록 점수", 70, 653, 10, "#82959e", 600);
    text(String(state.savedBest).padStart(4, "0"), 70, 682, 19, "#e1eee4", 800);
    text("조작", 285, 653, 10, "#82959e", 600);
    text("방향키 / WASD 이동     ENTER / E 자리 잡기", 285, 682, 11, "#c0cbc6", 500);
    text("\uC5ED마다 \uAE30\uD68C 3\uBC88", 1202, 701, 10, "#687e87", 600, "right");
  }
  function drawIllustration(image, x, y, w, h) {
    ctx.fillStyle = "#111c26"; roundRect(ctx, x, y, w, h, 14); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.clip();
    if (image.complete && image.naturalWidth > 0) {
      const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
      const dw = image.naturalWidth * scale, dh = image.naturalHeight * scale;
      ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(213,235,221,.22)"; ctx.lineWidth = 1;
    roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  }
  function drawOverlay(title, subtitle, buttonText, color = "#c1efce", secondary = "") {
    ctx.fillStyle = "rgba(7,12,19,.78)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#1c2b38"; roundRect(ctx, 355, 110, 570, 540, 22); ctx.fill();
    ctx.strokeStyle = "rgba(213,235,221,.22)"; ctx.lineWidth = 1; roundRect(ctx, 355, 110, 570, 540, 22); ctx.stroke();
    drawIllustration(state.screen === "clear" ? successArt : failureArt, 405, 142, 470, 245);
    text(title, 640, 420, 28, "#f1f2ec", 800, "center");
    text(subtitle, 640, 456, 13, "#aebfba", 500, "center");
    text(`${String(state.score).padStart(4, "0")}  \u00b7  \uCD5C\uC885 \uC810\uC218`, 640, 495, 14, color, 750, "center");
    if (secondary) text(secondary, 640, 523, 11, "#879ca3", 500, "center");
    ctx.fillStyle = color; roundRect(ctx, 528, 565, 224, 48, 11); ctx.fill();
    text(buttonText, 640, 589, 14, "#182a34", 800, "center");
  }
  function render() {
    if (state.screen === "title") drawTitle();
    else if (state.screen === "play") drawGameScene();
    else if (state.screen === "clear") { drawGameScene(); drawOverlay("이번 주 출근, 성공!", "드디어 앉아서 갈 수 있겠네요.", "한 판 더 하기", "#c1efce", `최고 점수  ${String(state.savedBest).padStart(4, "0")}`); }
    else if (state.screen === "over") { drawGameScene(); drawOverlay("오늘도 서서 갑니다…", "세 번의 눈치 싸움에서 자리를 찾지 못했어요.", "다시 도전", "#ffbd8b", `도착한 요일  ${dayNames[state.day]} · 기록 ${String(state.savedBest).padStart(4, "0")}`); }
  }
  function tick(now) {
    if (state.screen === "play") {
      const dt = Math.min(100, now - state.lastTick); state.lastTick = now;
      state.timeLeft -= dt / 1000;
      if (state.timeLeft <= 0) { state.timeLeft = 0; attemptSeat(); }
    }
    render(); requestAnimationFrame(tick);
  }

  function activateAt(x, y) {
    if (state.screen === "title") {
      if (x > 30 && x < 630 && y > 500 && y < 625) startGame();
      return;
    }
    if (state.screen === "clear" || state.screen === "over") {
      if (x > 510 && x < 770 && y > 550 && y < 625) startGame();
      return;
    }
    if (state.screen === "play") {
      for (let i = 0; i < 28; i++) {
        const b = seatBox(i);
        if (x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 6) { state.focus = i; return; }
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
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) ev.preventDefault();
    if (state.screen === "title") {
      if (key === "enter" || key === " ") startGame();
      return;
    }
    if (state.screen === "clear" || state.screen === "over") {
      if (key === "enter" || key === " ") startGame();
      return;
    }
    if (key === "arrowleft" || key === "a") moveFocus(-1, 0);
    else if (key === "arrowright" || key === "d") moveFocus(1, 0);
    else if (key === "arrowup" || key === "w") moveFocus(0, -1);
    else if (key === "arrowdown" || key === "s") moveFocus(0, 1);
    else if (key === "enter" || key === "e" || key === " ") attemptSeat();
  });

  requestAnimationFrame(tick);
})();
