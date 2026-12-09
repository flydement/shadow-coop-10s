(function () {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const W = 840;
  const H = 520;
  const LOOP_DURATION = 10.0;
  const PLAYER_R = 14;
  const PLAYER_SPEED = 230;

  function setupDPR() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  setupDPR();
  window.addEventListener("resize", setupDPR);

  const levelSelect = document.getElementById("levelSelect");
  const hudLevel = document.getElementById("hudLevel");
  const hudTimer = document.getElementById("hudTimer");
  const timerFill = document.getElementById("timerFill");
  const hudGhosts = document.getElementById("hudGhosts");
  const hudHint = document.getElementById("hudHint");
  const overlay = document.getElementById("overlay");
  const modalTitle = document.getElementById("modalTitle");
  const modalDesc = document.getElementById("modalDesc");
  const btnNextLoop = document.getElementById("btnNextLoop");
  const btnClearGhosts = document.getElementById("btnClearGhosts");
  const btnReset = document.getElementById("btnReset");
  const btnMute = document.getElementById("btnMute");
  const btnModalNext = document.getElementById("btnModalNext");
  const btnModalReplay = document.getElementById("btnModalReplay");

  const STORE_KEY = "shadow_coop_10s_save_v1";
  let save = { cleared: {}, minGhosts: {}, muted: false };
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        save = {
          cleared: parsed.cleared || {},
          minGhosts: parsed.minGhosts || {},
          muted: !!parsed.muted
        };
      }
    }
  } catch (e) {}

  function persistSave() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(save)); } catch (e) {}
  }

  let audioCtx = null;
  let muted = save.muted;
  btnMute.textContent = muted ? "🔇" : "🔊";

  function playTone(freq, duration, type, gainVal) {
    if (muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(gainVal || 0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (e) {}
  }

  const LEVELS = [
    {
      name: "第 1 关 · 初遇残影",
      maxGhosts: 2,
      hint: "先站到金色压力板上保持几秒，按 Space 结束本轮生成残影；下一轮残影会自动帮你踩板，你直接穿过右门！",
      spawn: { x: 90, y: 260 },
      goal: { x: 750, y: 260, r: 22 },
      walls: [
        { x: 0, y: 0, w: W, h: 24 },
        { x: 0, y: H - 24, w: W, h: 24 },
        { x: 0, y: 0, w: 24, h: H },
        { x: W - 24, y: 0, w: 24, h: H },
        { x: 520, y: 24, w: 26, h: 175 },
        { x: 520, y: 320, w: 26, h: 176 }
      ],
      plates: [{ id: "A", x: 260, y: 120, r: 24, color: "#ffbe4f" }],
      doors: [{ id: "d1", need: ["A"], x: 520, y: 199, w: 26, h: 121, color: "#ffbe4f" }],
      lasers: []
    },
    {
      name: "第 2 关 · 以身挡光",
      maxGhosts: 2,
      hint: "红色激光会瞬间重置本体，但时间残影可以挡住激光！让残影站到激光发射器前当盾牌，再绕去终点。",
      spawn: { x: 90, y: 420 },
      goal: { x: 750, y: 100, r: 22 },
      walls: [
        { x: 0, y: 0, w: W, h: 24 },
        { x: 0, y: H - 24, w: W, h: 24 },
        { x: 0, y: 0, w: 24, h: H },
        { x: W - 24, y: 0, w: 24, h: H },
        { x: 260, y: 180, w: 26, h: 316 },
        { x: 540, y: 24, w: 26, h: 310 }
      ],
      plates: [],
      doors: [],
      lasers: [{ x1: 286, y1: 260, x2: 540, y2: 260 }]
    },
    {
      name: "第 3 关 · 双门接力",
      maxGhosts: 3,
      hint: "两扇门分别由两个压力板控制：第 1 个残影踩左下板开第一扇门，第 2 个残影穿过第一扇门去踩中上板，本体一口气冲过双门！",
      spawn: { x: 80, y: 260 },
      goal: { x: 760, y: 260, r: 22 },
      walls: [
        { x: 0, y: 0, w: W, h: 24 },
        { x: 0, y: H - 24, w: W, h: 24 },
        { x: 0, y: 0, w: 24, h: H },
        { x: W - 24, y: 0, w: 24, h: H },
        { x: 300, y: 24, w: 24, h: 180 },
        { x: 300, y: 316, w: 24, h: 180 },
        { x: 580, y: 24, w: 24, h: 180 },
        { x: 580, y: 316, w: 24, h: 180 }
      ],
      plates: [
        { id: "A", x: 180, y: 420, r: 24, color: "#ffbe4f" },
        { id: "B", x: 440, y: 100, r: 24, color: "#38e8ff" }
      ],
      doors: [
        { id: "d1", need: ["A"], x: 300, y: 204, w: 24, h: 112, color: "#ffbe4f" },
        { id: "d2", need: ["B"], x: 580, y: 204, w: 24, h: 112, color: "#38e8ff" }
      ],
      lasers: []
    },
    {
      name: "第 4 关 · 同频共振",
      maxGhosts: 3,
      hint: "终点大门需要 A、B 两个压力板同时被踩住才会开启！分别派 2 个残影占住上下两块板，本体从中间直通终点。",
      spawn: { x: 90, y: 260 },
      goal: { x: 755, y: 260, r: 22 },
      walls: [
        { x: 0, y: 0, w: W, h: 24 },
        { x: 0, y: H - 24, w: W, h: 24 },
        { x: 0, y: 0, w: 24, h: H },
        { x: W - 24, y: 0, w: 24, h: H },
        { x: 220, y: 170, w: 24, h: 180 },
        { x: 560, y: 24, w: 26, h: 180 },
        { x: 560, y: 316, w: 26, h: 180 }
      ],
      plates: [
        { id: "A", x: 390, y: 95, r: 24, color: "#ffbe4f" },
        { id: "B", x: 390, y: 425, r: 24, color: "#4ade80" }
      ],
      doors: [{ id: "d1", need: ["A", "B"], x: 560, y: 204, w: 26, h: 112, color: "#4ade80" }],
      lasers: []
    },
    {
      name: "第 5 关 · 三重协奏",
      maxGhosts: 4,
      hint: "终极挑战：残影 1 挡住下方激光，残影 2 踩左上方金板开第一门，残影 3 踩中下青板开终点门，本体一鼓作气通关！",
      spawn: { x: 80, y: 420 },
      goal: { x: 760, y: 100, r: 22 },
      walls: [
        { x: 0, y: 0, w: W, h: 24 },
        { x: 0, y: H - 24, w: W, h: 24 },
        { x: 0, y: 0, w: 24, h: H },
        { x: W - 24, y: 0, w: 24, h: H },
        { x: 260, y: 24, w: 24, h: 280 },
        { x: 560, y: 200, w: 24, h: 296 }
      ],
      plates: [
        { id: "A", x: 140, y: 100, r: 23, color: "#ffbe4f" },
        { id: "B", x: 420, y: 420, r: 23, color: "#38e8ff" }
      ],
      doors: [
        { id: "d1", need: ["A"], x: 260, y: 304, w: 24, h: 192, color: "#ffbe4f" },
        { id: "d2", need: ["B"], x: 560, y: 24, w: 24, h: 176, color: "#38e8ff" }
      ],
      lasers: [{ x1: 284, y1: 260, x2: 560, y2: 260 }]
    }
  ];

  let levelIdx = 0;
  let timeElapsed = 0;
  let player = { x: 0, y: 0 };
  let currentRecording = [];
  let ghosts = [];
  let keys = {};
  let paused = false;
  let particles = [];
  let plateStates = {};
  let prevDoorOpen = {};

  function populateSelect() {
    levelSelect.innerHTML = "";
    LEVELS.forEach((lv, i) => {
      const opt = document.createElement("option");
      opt.value = i;
      const mark = save.cleared[i] ? "✓ " : "";
      const best = typeof save.minGhosts[i] === "number" ? ` (最少${save.minGhosts[i]}影)` : "";
      opt.textContent = mark + lv.name + best;
      levelSelect.appendChild(opt);
    });
    levelSelect.value = levelIdx;
  }

  function loadLevel(idx, keepGhosts) {
    levelIdx = idx;
    levelSelect.value = idx;
    const lv = LEVELS[levelIdx];
    player = { x: lv.spawn.x, y: lv.spawn.y };
    timeElapsed = 0;
    currentRecording = [{ t: 0, x: player.x, y: player.y }];
    if (!keepGhosts) ghosts = [];
    paused = false;
    overlay.classList.add("hidden");
    prevDoorOpen = {};
    updateHUD();
  }

  function updateHUD() {
    const lv = LEVELS[levelIdx];
    hudLevel.textContent = `${levelIdx + 1} / ${LEVELS.length}`;
    const remain = Math.max(0, LOOP_DURATION - timeElapsed);
    hudTimer.textContent = remain.toFixed(1) + "s";
    timerFill.style.width = ((remain / LOOP_DURATION) * 100).toFixed(1) + "%";
    hudGhosts.textContent = `${ghosts.length} / ${lv.maxGhosts}`;
    hudHint.textContent = lv.hint;
  }

  function finishLoopAndSpawnGhost() {
    const lv = LEVELS[levelIdx];
    if (currentRecording.length > 2) {
      ghosts.push(currentRecording);
      if (ghosts.length > lv.maxGhosts) ghosts.shift();
      playTone(520, 0.16, "triangle", 0.08);
    }
    loadLevel(levelIdx, true);
  }

  function getGhostPos(track, t) {
    if (!track || track.length === 0) return null;
    if (t >= track[track.length - 1].t) {
      const last = track[track.length - 1];
      return { x: last.x, y: last.y };
    }
    let lo = 0, hi = track.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (track[mid].t <= t) lo = mid;
      else hi = mid;
    }
    const a = track[lo], b = track[hi];
    const span = Math.max(0.0001, b.t - a.t);
    const ratio = Math.min(1, Math.max(0, (t - a.t) / span));
    return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio };
  }

  function resolveRect(ent, rect) {
    const nx = Math.max(rect.x, Math.min(ent.x, rect.x + rect.w));
    const ny = Math.max(rect.y, Math.min(ent.y, rect.y + rect.h));
    const dx = ent.x - nx;
    const dy = ent.y - ny;
    const d2 = dx * dx + dy * dy;
    if (d2 < PLAYER_R * PLAYER_R) {
      const d = Math.sqrt(d2) || 0.001;
      const overlap = PLAYER_R - d;
      ent.x += (dx / d) * overlap;
      ent.y += (dy / d) * overlap;
    }
  }

  function computeLaserEnd(laser, ghostPositions) {
    const dx = laser.x2 - laser.x1;
    const dy = laser.y2 - laser.y1;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    let minT = len;
    let blocked = false;
    for (const gp of ghostPositions) {
      const fx = gp.x - laser.x1;
      const fy = gp.y - laser.y1;
      const proj = fx * ux + fy * uy;
      if (proj < 0 || proj > len) continue;
      const perp = Math.abs(fx * (-uy) + fy * ux);
      if (perp <= PLAYER_R + 3) {
        const hitT = Math.max(0, proj - PLAYER_R);
        if (hitT < minT) {
          minT = hitT;
          blocked = true;
        }
      }
    }
    return { x: laser.x1 + ux * minT, y: laser.y1 + uy * minT, blocked };
  }

  function pointSegDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const l2 = dx * dx + dy * dy;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
      particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 0.4 + Math.random() * 0.35, color });
    }
  }

  function update(dt) {
    if (paused) return;
    const lv = LEVELS[levelIdx];
    timeElapsed += dt;

    let mx = 0, my = 0;
    if (keys["KeyW"] || keys["ArrowUp"]) my -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) my += 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) mx -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) mx += 1;
    if (mx !== 0 && my !== 0) {
      const inv = 1 / Math.SQRT2;
      mx *= inv;
      my *= inv;
    }
    player.x += mx * PLAYER_SPEED * dt;
    player.y += my * PLAYER_SPEED * dt;

    const ghostPositions = ghosts.map((g) => getGhostPos(g, timeElapsed)).filter(Boolean);

    plateStates = {};
    for (const p of lv.plates) {
      let pressed = Math.hypot(player.x - p.x, player.y - p.y) < p.r + PLAYER_R - 4;
      if (!pressed) {
        for (const gp of ghostPositions) {
          if (Math.hypot(gp.x - p.x, gp.y - p.y) < p.r + PLAYER_R - 4) {
            pressed = true;
            break;
          }
        }
      }
      plateStates[p.id] = pressed;
    }

    for (const w of lv.walls) resolveRect(player, w);
    for (const d of lv.doors) {
      const open = d.need.every((id) => plateStates[id]);
      if (open && !prevDoorOpen[d.id]) playTone(680, 0.14, "sine", 0.07);
      prevDoorOpen[d.id] = open;
      if (!open) resolveRect(player, d);
    }

    for (const l of lv.lasers) {
      const end = computeLaserEnd(l, ghostPositions);
      if (end.blocked && Math.random() < 0.35) spawnParticles(end.x, end.y, "#38e8ff", 1);
      const dist = pointSegDist(player.x, player.y, l.x1, l.y1, end.x, end.y);
      if (dist < PLAYER_R - 1) {
        playTone(170, 0.22, "sawtooth", 0.09);
        spawnParticles(player.x, player.y, "#ff4d6d", 14);
        loadLevel(levelIdx, true);
        return;
      }
    }

    const lastRec = currentRecording[currentRecording.length - 1];
    if (!lastRec || timeElapsed - lastRec.t >= 0.025) {
      currentRecording.push({ t: timeElapsed, x: player.x, y: player.y });
    }

    if (Math.hypot(player.x - lv.goal.x, player.y - lv.goal.y) < lv.goal.r + PLAYER_R - 4) {
      paused = true;
      save.cleared[levelIdx] = true;
      if (typeof save.minGhosts[levelIdx] !== "number" || ghosts.length < save.minGhosts[levelIdx]) {
        save.minGhosts[levelIdx] = ghosts.length;
      }
      persistSave();
      populateSelect();

      playTone(523, 0.12, "triangle", 0.09);
      setTimeout(() => playTone(659, 0.12, "triangle", 0.09), 110);
      setTimeout(() => playTone(784, 0.25, "triangle", 0.1), 220);
      spawnParticles(lv.goal.x, lv.goal.y, "#4ade80", 28);
      if (levelIdx < LEVELS.length - 1) {
        modalTitle.textContent = `通过 ${lv.name}！`;
        modalDesc.textContent = `你仅用了 ${ghosts.length} 个时间残影完成协作（历史最佳 ${save.minGhosts[levelIdx]} 影）。`;
        btnModalNext.style.display = "inline-block";
      } else {
        modalTitle.textContent = "全部 5 关完美通关！";
        modalDesc.textContent = "你已经彻底掌握了时间残影的协作艺术。可以重玩任意关卡挑战更少残影！";
        btnModalNext.style.display = "none";
      }
      overlay.classList.remove("hidden");
    }

    if (timeElapsed >= LOOP_DURATION) {
      finishLoopAndSpawnGhost();
      return;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    updateHUD();
  }

  function draw() {
    const lv = LEVELS[levelIdx];
    ctx.clearRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(56, 232, 255, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    for (const d of lv.doors) {
      const open = d.need.every((id) => plateStates[id]);
      for (const pid of d.need) {
        const p = lv.plates.find((pl) => pl.id === pid);
        if (!p) continue;
        ctx.save();
        ctx.strokeStyle = open ? d.color : "rgba(142, 164, 200, 0.25)";
        ctx.lineWidth = open ? 2.5 : 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(d.x + d.w / 2, d.y + d.h / 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.fillStyle = "#1b2842";
    ctx.strokeStyle = "#2d436e";
    ctx.lineWidth = 1.5;
    for (const w of lv.walls) {
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    }

    for (const p of lv.plates) {
      const active = !!plateStates[p.id];
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = active ? p.color : "rgba(255, 190, 79, 0.14)";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = p.color;
      ctx.stroke();
      ctx.fillStyle = active ? "#08101c" : p.color;
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(p.id, p.x, p.y);
      ctx.restore();
    }

    for (const d of lv.doors) {
      const open = d.need.every((id) => plateStates[id]);
      ctx.save();
      if (open) {
        ctx.strokeStyle = d.color;
        ctx.globalAlpha = 0.35;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(d.x, d.y, d.w, d.h);
      } else {
        ctx.fillStyle = d.color;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(d.x, d.y, d.w, d.h);
      }
      ctx.restore();
    }

    const pulse = 1 + Math.sin(performance.now() * 0.006) * 0.1;
    ctx.save();
    ctx.beginPath();
    ctx.arc(lv.goal.x, lv.goal.y, lv.goal.r * pulse, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(74, 222, 128, 0.22)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#4ade80";
    ctx.stroke();
    ctx.fillStyle = "#4ade80";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("终点", lv.goal.x, lv.goal.y);
    ctx.restore();

    const ghostPositions = [];
    ghosts.forEach((track, idx) => {
      if (track.length > 1) {
        ctx.save();
        ctx.strokeStyle = "rgba(56, 232, 255, 0.16)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(track[0].x, track[0].y);
        for (let i = 1; i < track.length; i += 2) ctx.lineTo(track[i].x, track[i].y);
        ctx.stroke();
        ctx.restore();
      }
      const gp = getGhostPos(track, timeElapsed);
      if (gp) {
        ghostPositions.push(gp);
        ctx.save();
        ctx.beginPath();
        ctx.arc(gp.x, gp.y, PLAYER_R, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(56, 232, 255, 0.28)";
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#38e8ff";
        ctx.stroke();
        ctx.fillStyle = "#d9fbff";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("影" + (idx + 1), gp.x, gp.y);
        ctx.restore();
      }
    });

    for (const l of lv.lasers) {
      const end = computeLaserEnd(l, ghostPositions);
      ctx.save();
      ctx.strokeStyle = "rgba(255, 77, 109, 0.35)";
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(end.x, end.y); ctx.stroke();
      ctx.strokeStyle = "#ff4d6d";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(end.x, end.y); ctx.stroke();
      ctx.fillStyle = "#ff4d6d";
      ctx.beginPath(); ctx.arc(l.x1, l.y1, 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.strokeStyle = "rgba(255, 190, 79, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(lv.spawn.x, lv.spawn.y, 18, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.shadowColor = "#ffbe4f";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_R, 0, Math.PI * 2);
    ctx.fillStyle = "#ffbe4f";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#fff5d6";
    ctx.stroke();
    ctx.restore();

    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life * 1.6);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // Touch drag steering directly on canvas
  let touchDragging = false;
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" && !paused) touchDragging = true;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!touchDragging || paused) return;
    const r = canvas.getBoundingClientRect();
    const tx = ((e.clientX - r.left) / r.width) * W;
    const ty = ((e.clientY - r.top) / r.height) * H;
    keys["ArrowLeft"] = tx < player.x - 14;
    keys["ArrowRight"] = tx > player.x + 14;
    keys["ArrowUp"] = ty < player.y - 14;
    keys["ArrowDown"] = ty > player.y + 14;
  });
  function stopTouch() {
    if (!touchDragging) return;
    touchDragging = false;
    keys["ArrowLeft"] = keys["ArrowRight"] = keys["ArrowUp"] = keys["ArrowDown"] = false;
  }
  window.addEventListener("pointerup", stopTouch);
  window.addEventListener("pointercancel", stopTouch);
  window.addEventListener("blur", () => { keys = {}; touchDragging = false; });

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    keys[e.code] = true;
    if (e.code === "Space" && !paused) finishLoopAndSpawnGhost();
    if (e.code === "KeyR") loadLevel(levelIdx, true);
    if (e.code === "KeyC") loadLevel(levelIdx, false);
    if (e.code === "Enter" && paused && levelIdx < LEVELS.length - 1) loadLevel(levelIdx + 1, false);
  });

  window.addEventListener("keyup", (e) => { keys[e.code] = false; });

  levelSelect.addEventListener("change", () => loadLevel(Number(levelSelect.value), false));
  btnNextLoop.addEventListener("click", () => { if (!paused) finishLoopAndSpawnGhost(); });
  btnClearGhosts.addEventListener("click", () => loadLevel(levelIdx, false));
  btnReset.addEventListener("click", () => loadLevel(levelIdx, true));
  btnMute.addEventListener("click", () => {
    muted = !muted;
    save.muted = muted;
    btnMute.textContent = muted ? "🔇" : "🔊";
    persistSave();
  });
  btnModalNext.addEventListener("click", () => {
    if (levelIdx < LEVELS.length - 1) loadLevel(levelIdx + 1, false);
  });
  btnModalReplay.addEventListener("click", () => loadLevel(levelIdx, false));

  populateSelect();
  loadLevel(0, false);
  requestAnimationFrame(loop);
})();
