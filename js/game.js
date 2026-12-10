(function (global) {
  "use strict";

  const NS = (global.ShadowCoop = global.ShadowCoop || {});
  const { W, H, LOOP_DURATION, PLAYER_R, PLAYER_SPEED, GHOST_SHIELD_R } = NS.WORLD;
  const OFFICIAL_LEVELS = NS.LEVELS;
  const Audio = NS.Audio;
  const Renderer = NS.Renderer;
  const EditorNS = NS.Editor;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  function setupDPR() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  setupDPR();
  window.addEventListener("resize", setupDPR);

  // DOM Elements
  const hudLevel = document.getElementById("hudLevel");
  const hudLevelName = document.getElementById("hudLevelName");
  const hudTimer = document.getElementById("hudTimer");
  const timerFill = document.getElementById("timerFill");
  const hudGhosts = document.getElementById("hudGhosts");
  const hudStars = document.getElementById("hudStars");
  const hudHint = document.getElementById("hudHint");
  const btnToggleHint = document.getElementById("btnToggleHint");

  const timelinePanel = document.getElementById("timelinePanel");
  const timelinePlayhead = document.getElementById("timelinePlayhead");
  const timelineTracks = document.getElementById("timelineTracks");
  const timelineMeta = document.getElementById("timelineMeta");

  const hudWrap = document.getElementById("hudWrap");
  const editorPanel = document.getElementById("editorPanel");
  const testBanner = document.getElementById("testBanner");
  const btnReturnEditor = document.getElementById("btnReturnEditor");

  const overlay = document.getElementById("overlay");
  const modalTitle = document.getElementById("modalTitle");
  const modalStars = document.getElementById("modalStars");
  const modalDesc = document.getElementById("modalDesc");
  const modalStats = document.getElementById("modalStats");
  const btnModalNext = document.getElementById("btnModalNext");
  const btnModalReplay = document.getElementById("btnModalReplay");

  const levelModal = document.getElementById("levelModal");
  const levelGrid = document.getElementById("levelGrid");
  const progressSummary = document.getElementById("progressSummary");
  const btnCloseLevels = document.getElementById("btnCloseLevels");
  const tabOfficial = document.getElementById("tabOfficial");
  const tabCustom = document.getElementById("tabCustom");

  const btnLevels = document.getElementById("btnLevels");
  const btnPrevLevel = document.getElementById("btnPrevLevel");
  const btnNextLevel = document.getElementById("btnNextLevel");
  const btnEditor = document.getElementById("btnEditor");
  const btnNextLoop = document.getElementById("btnNextLoop");
  const btnUndoGhost = document.getElementById("btnUndoGhost");
  const btnClearGhosts = document.getElementById("btnClearGhosts");
  const btnReset = document.getElementById("btnReset");
  const btnPause = document.getElementById("btnPause");
  const btnMute = document.getElementById("btnMute");

  // Editor toolbar elements
  const edNameInput = document.getElementById("edName");
  const edMaxGhosts = document.getElementById("edMaxGhosts");
  const edPlateId = document.getElementById("edPlateId");
  const edPlateHold = document.getElementById("edPlateHold");
  const edLaserMode = document.getElementById("edLaserMode");
  const btnEdTest = document.getElementById("btnEdTest");
  const btnEdSave = document.getElementById("btnEdSave");
  const btnEdExport = document.getElementById("btnEdExport");
  const btnEdImport = document.getElementById("btnEdImport");
  const btnEdUndo = document.getElementById("btnEdUndo");
  const btnEdClear = document.getElementById("btnEdClear");
  const btnEdClose = document.getElementById("btnEdClose");
  const edToolBtns = Array.from(document.querySelectorAll("[data-ed-tool]"));

  // Save System (v2 with v1 migration)
  const STORE_KEY_V2 = "shadow_coop_10s_save_v2";
  const STORE_KEY_V1 = "shadow_coop_10s_save_v1";
  let save = { cleared: {}, minGhosts: {}, bestTime: {}, stars: {}, muted: false };

  function loadSave() {
    try {
      const rawV2 = localStorage.getItem(STORE_KEY_V2);
      if (rawV2) {
        const parsed = JSON.parse(rawV2);
        if (parsed && typeof parsed === "object") {
          save = {
            cleared: parsed.cleared || {},
            minGhosts: parsed.minGhosts || {},
            bestTime: parsed.bestTime || {},
            stars: parsed.stars || {},
            muted: !!parsed.muted
          };
          return;
        }
      }
      const rawV1 = localStorage.getItem(STORE_KEY_V1);
      if (rawV1) {
        const old = JSON.parse(rawV1);
        if (old && typeof old === "object") {
          save.muted = !!old.muted;
          const mapIdx = { 0: "lv1", 1: "lv2", 2: "lv3", 3: "lv4", 4: "lv9" };
          Object.keys(mapIdx).forEach((k) => {
            const id = mapIdx[k];
            if (old.cleared && old.cleared[k]) {
              save.cleared[id] = true;
              save.stars[id] = 2;
            }
            if (old.minGhosts && typeof old.minGhosts[k] === "number") {
              save.minGhosts[id] = old.minGhosts[k];
            }
          });
          persistSave();
        }
      }
    } catch (e) {}
  }

  function persistSave() {
    try { localStorage.setItem(STORE_KEY_V2, JSON.stringify(save)); } catch (e) {}
  }

  loadSave();
  Audio.setMuted(save.muted);
  btnMute.textContent = save.muted ? "🔇" : "🔊";

  // Custom levels & active level state
  let customLevels = EditorNS.loadCustomLevels();
  let levelIdx = 0;
  let activeLevel = OFFICIAL_LEVELS[0];
  let isCustomPlaying = false;
  let isTestingEditor = false;
  let modalTab = "official";

  let timeElapsed = 0;
  let player = { x: 0, y: 0 };
  let facing = { x: 1, y: 0 };
  let playerTrail = [];
  let currentRecording = [];
  let ghosts = [];
  let keys = {};
  let paused = false;
  let manualPause = false;
  let hintRevealed = false;
  let hoveredGhostIdx = -1;
  let particles = [];
  let plateStates = {};
  let prevPlateStates = {};
  let plateHoldTimers = {};
  let prevDoorOpen = {};
  let collectedCores = {};
  let portalCooldown = 0;
  let inBoostPrev = false;
  let shake = 0;
  let rewindWave = null;
  let toast = null;
  let lastCountdownSec = null;

  const joystick = {
    active: false,
    pointerId: null,
    originX: 0,
    originY: 0,
    knobX: 0,
    knobY: 0,
    maxR: 48,
    dx: 0,
    dy: 0
  };

  function showToast(text, color) {
    toast = { text, color: color || "#38e8ff", alpha: 1.9 };
  }

  function triggerRewindWave(x, y, color) {
    rewindWave = { x, y, r: 10, alpha: 0.9, color: color || "#38e8ff" };
  }

  function spawnParticles(x, y, color, count, speedScale) {
    const sc = speedScale || 1;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (45 + Math.random() * 125) * sc;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.35 + Math.random() * 0.35,
        size: 2 + Math.random() * 2.5,
        color
      });
    }
  }

  // Editor Controller
  const editor = EditorNS.createController({
    canvas,
    onUpdate() {
      syncEditorInputs();
    },
    onToast(msg, col) {
      showToast(msg, col);
    }
  });

  function syncEditorInputs() {
    const d = editor.getDraft();
    if (document.activeElement !== edNameInput) edNameInput.value = d.name || "";
    edMaxGhosts.value = String(d.maxGhosts || 3);
  }

  function openEditor(baseLevel) {
    paused = false;
    manualPause = false;
    isTestingEditor = false;
    testBanner.classList.add("hidden");
    overlay.classList.add("hidden");
    editor.open(baseLevel);
    editorPanel.classList.remove("hidden");
    hudWrap.classList.add("hidden");
    timelinePanel.classList.add("hidden");
    btnEditor.classList.add("active-toggle");
    syncEditorInputs();
    showToast("关卡工坊已开启 · 拖拽绘制墙体/门/激光/加速带", "#38e8ff");
  }

  function closeEditor() {
    editor.close();
    editorPanel.classList.add("hidden");
    hudWrap.classList.remove("hidden");
    timelinePanel.classList.remove("hidden");
    testBanner.classList.add("hidden");
    btnEditor.classList.remove("active-toggle");
    isTestingEditor = false;
    if (isCustomPlaying) {
      loadCustomLevel(activeLevel, false);
    } else {
      loadOfficialLevel(levelIdx, false);
    }
  }

  function startTestFromEditor() {
    const draftCopy = EditorNS.cloneLevel(editor.getDraft());
    editor.close();
    editorPanel.classList.add("hidden");
    hudWrap.classList.remove("hidden");
    timelinePanel.classList.remove("hidden");
    testBanner.classList.remove("hidden");
    btnEditor.classList.remove("active-toggle");
    isTestingEditor = true;
    isCustomPlaying = true;
    activeLevel = draftCopy;
    resetLevelRun(false, false);
    showToast("试玩模式 · 点击上方按钮可随时返回编辑", "#4ade80");
  }

  function calcStars(lv, ghostCount) {
    if (ghostCount <= lv.parGhosts) return 3;
    if (ghostCount <= lv.parGhosts + 1) return 2;
    return 1;
  }

  function renderStarString(count) {
    const n = count || 0;
    return "★".repeat(n) + "☆".repeat(3 - n);
  }

  function resetLevelRun(keepGhosts, silent) {
    const lv = activeLevel;
    player = { x: lv.spawn.x, y: lv.spawn.y };
    facing = { x: 1, y: 0 };
    playerTrail = [];
    timeElapsed = 0;
    currentRecording = [{ t: 0, x: player.x, y: player.y }];
    if (!keepGhosts) {
      ghosts = [];
      hintRevealed = false;
    }
    hoveredGhostIdx = -1;
    paused = false;
    manualPause = false;
    btnPause.textContent = "⏸";
    overlay.classList.add("hidden");
    plateStates = {};
    prevPlateStates = {};
    plateHoldTimers = {};
    prevDoorOpen = {};
    collectedCores = {};
    portalCooldown = 0;
    inBoostPrev = false;
    lastCountdownSec = null;
    if (!silent) {
      triggerRewindWave(lv.spawn.x, lv.spawn.y, "#38e8ff");
    }
    rebuildTimelineTracks();
    updateHUD();
  }

  function loadOfficialLevel(idx, keepGhosts, silent) {
    levelIdx = Math.max(0, Math.min(OFFICIAL_LEVELS.length - 1, idx));
    isCustomPlaying = false;
    isTestingEditor = false;
    testBanner.classList.add("hidden");
    activeLevel = OFFICIAL_LEVELS[levelIdx];
    resetLevelRun(keepGhosts, silent);
  }

  function loadCustomLevel(lv, keepGhosts, silent) {
    isCustomPlaying = true;
    isTestingEditor = false;
    testBanner.classList.add("hidden");
    activeLevel = EditorNS.cloneLevel(lv);
    resetLevelRun(keepGhosts, silent);
  }

  function finishLoopAndSpawnGhost() {
    const lv = activeLevel;
    if (currentRecording.length > 2) {
      let replaced = false;
      ghosts.push(currentRecording);
      if (ghosts.length > lv.maxGhosts) {
        ghosts.shift();
        replaced = true;
      }
      Audio.playGhostSpawn();
      showToast(
        replaced
          ? `残影已达上限(${lv.maxGhosts})，已替换最早残影`
          : `残影 #${ghosts.length} 已同步至时间轴`,
        "#38e8ff"
      );
    } else {
      showToast("本轮时间过短，未生成残影", "#ffbe4f");
    }
    resetLevelRun(true);
  }

  function undoLastGhost() {
    if (paused || editor.isActive()) return;
    if (ghosts.length === 0) {
      showToast("当前没有可撤销的残影", "#8ea4c8");
      return;
    }
    ghosts.pop();
    Audio.playUndo();
    showToast(`已撤销上一个残影（剩余 ${ghosts.length} 个）`, "#ffbe4f");
    resetLevelRun(true);
  }

  function clearAllGhosts() {
    if (editor.isActive()) return;
    if (ghosts.length > 0) {
      Audio.playClear();
      showToast("已清空本关全部残影", "#ffbe4f");
    }
    resetLevelRun(false);
  }

  function removeGhostAt(index) {
    if (paused || index < 0 || index >= ghosts.length) return;
    ghosts.splice(index, 1);
    Audio.playUndo();
    showToast(`已移除残影 #${index + 1}`, "#ffbe4f");
    resetLevelRun(true);
  }

  function rebuildTimelineTracks() {
    const lv = activeLevel;
    timelineTracks.innerHTML = "";
    const colors = ["#38e8ff", "#60a5fa", "#2dd4bf", "#a78bfa"];
    if (ghosts.length === 0) {
      const empty = document.createElement("div");
      empty.className = "timeline-empty";
      empty.textContent = "暂无残影 · 移动后按 Space 或等待 10 秒结束本轮，轨迹将在此同步重放";
      timelineTracks.appendChild(empty);
    } else {
      ghosts.forEach((track, idx) => {
        const dur = Math.min(LOOP_DURATION, track[track.length - 1].t);
        const pct = Math.max(4, (dur / LOOP_DURATION) * 100);
        const row = document.createElement("div");
        row.className = "timeline-row";
        row.title = `残影 #${idx + 1}：录制 ${dur.toFixed(1)}s · 悬停高亮轨迹 · 点击 × 删除`;

        row.addEventListener("mouseenter", () => { hoveredGhostIdx = idx; });
        row.addEventListener("mouseleave", () => { if (hoveredGhostIdx === idx) hoveredGhostIdx = -1; });

        const badge = document.createElement("span");
        badge.className = "timeline-badge";
        badge.style.color = colors[idx % colors.length];
        badge.textContent = `影${idx + 1}`;

        const barWrap = document.createElement("div");
        barWrap.className = "timeline-bar-wrap";

        const seg = document.createElement("div");
        seg.className = "timeline-seg";
        seg.style.width = pct.toFixed(1) + "%";
        seg.style.background = colors[idx % colors.length];

        const hold = document.createElement("div");
        hold.className = "timeline-hold";
        hold.style.left = pct.toFixed(1) + "%";
        hold.style.width = Math.max(0, 100 - pct).toFixed(1) + "%";

        barWrap.appendChild(seg);
        barWrap.appendChild(hold);

        const delBtn = document.createElement("button");
        delBtn.className = "timeline-del";
        delBtn.type = "button";
        delBtn.textContent = "×";
        delBtn.title = `删除残影 #${idx + 1}`;
        delBtn.addEventListener("click", () => removeGhostAt(idx));

        row.appendChild(badge);
        row.appendChild(barWrap);
        row.appendChild(delBtn);
        timelineTracks.appendChild(row);
      });
    }
    timelineMeta.textContent = `残影 ${ghosts.length}/${lv.maxGhosts} · 三星目标 ≤ ${lv.parGhosts} 影`;
  }

  function updateHUD() {
    const lv = activeLevel;
    hudLevel.textContent = isCustomPlaying ? (isTestingEditor ? "试玩" : "自制") : `${levelIdx + 1} / ${OFFICIAL_LEVELS.length}`;
    hudLevelName.textContent = lv.name;
    const remain = Math.max(0, LOOP_DURATION - timeElapsed);
    hudTimer.textContent = remain.toFixed(1) + "s";
    const pct = (remain / LOOP_DURATION) * 100;
    timerFill.style.width = pct.toFixed(1) + "%";
    timerFill.classList.toggle("urgent", remain <= 2.5);
    hudTimer.classList.toggle("urgent", remain <= 2.5);
    hudGhosts.textContent = `${ghosts.length} / ${lv.maxGhosts}`;
    hudStars.textContent = renderStarString(save.stars[lv.id] || 0);
    hudHint.textContent = hintRevealed ? lv.hint : (lv.objective || lv.hint);
    btnToggleHint.textContent = hintRevealed ? "隐藏提示 (H)" : "💡 思路提示 (H)";

    const playPct = Math.min(100, (timeElapsed / LOOP_DURATION) * 100);
    timelinePlayhead.style.left = playPct.toFixed(2) + "%";

    btnUndoGhost.disabled = ghosts.length === 0;
    btnPrevLevel.disabled = isCustomPlaying || levelIdx === 0;
    btnNextLevel.disabled = isCustomPlaying || levelIdx === OFFICIAL_LEVELS.length - 1;
  }

  function renderLevelModal() {
    levelGrid.innerHTML = "";
    tabOfficial.classList.toggle("active", modalTab === "official");
    tabCustom.classList.toggle("active", modalTab === "custom");

    let clearedCount = 0;
    let totalStars = 0;
    OFFICIAL_LEVELS.forEach((lv) => {
      if (save.cleared[lv.id]) clearedCount++;
      totalStars += save.stars[lv.id] || 0;
    });
    progressSummary.textContent = `官方通关 ${clearedCount} / ${OFFICIAL_LEVELS.length} · 累计星数 ${totalStars} / ${OFFICIAL_LEVELS.length * 3} ★ · 自制 ${customLevels.length} 关`;

    if (modalTab === "official") {
      OFFICIAL_LEVELS.forEach((lv, i) => {
        const isCleared = !!save.cleared[lv.id];
        const st = save.stars[lv.id] || 0;
        const card = document.createElement("button");
        card.type = "button";
        card.className = "level-card" + (!isCustomPlaying && i === levelIdx ? " active" : "") + (isCleared ? " cleared" : "");
        const bestG = typeof save.minGhosts[lv.id] === "number" ? `最佳 ${save.minGhosts[lv.id]} 影` : `目标 ≤ ${lv.parGhosts} 影`;
        const bestT = typeof save.bestTime[lv.id] === "number" ? ` · ${save.bestTime[lv.id].toFixed(1)}s` : "";

        card.innerHTML = `
          <div class="lc-top">
            <span class="lc-num">LV.${String(i + 1).padStart(2, "0")}</span>
            <span class="lc-stars">${renderStarString(st)}</span>
          </div>
          <div class="lc-title">${lv.name.replace(/^第 \d+ 关 · /, "")}</div>
          <div class="lc-tags">${lv.tags.map((t) => `<span>${t}</span>`).join("")}</div>
          <div class="lc-meta">${bestG}${bestT}</div>
        `;
        card.addEventListener("click", () => {
          levelModal.classList.add("hidden");
          if (editor.isActive()) closeEditor();
          loadOfficialLevel(i, false);
        });
        levelGrid.appendChild(card);
      });
    } else {
      if (customLevels.length === 0) {
        const empty = document.createElement("div");
        empty.className = "custom-empty";
        empty.innerHTML = `<p>还没有保存的自制关卡</p><button type="button" class="btn primary" id="btnGoEditor">打开关卡工坊创作</button>`;
        levelGrid.appendChild(empty);
        empty.querySelector("#btnGoEditor").addEventListener("click", () => {
          levelModal.classList.add("hidden");
          openEditor(EditorNS.createBlankLevel("我的时空谜题"));
        });
        return;
      }
      customLevels.forEach((lv, i) => {
        const card = document.createElement("div");
        card.className = "level-card custom-card" + (isCustomPlaying && activeLevel.id === lv.id ? " active" : "");
        card.innerHTML = `
          <div class="lc-top">
            <span class="lc-num">CUSTOM #${i + 1}</span>
            <span class="lc-stars">${renderStarString(save.stars[lv.id] || 0)}</span>
          </div>
          <div class="lc-title">${lv.name}</div>
          <div class="lc-meta">残影上限 ${lv.maxGhosts} · 压力板 ${lv.plates.length} · 激光 ${lv.lasers.length}</div>
          <div class="custom-card-actions">
            <button type="button" class="btn primary btn-sm" data-act="play">游玩</button>
            <button type="button" class="btn btn-sm" data-act="edit">编辑</button>
            <button type="button" class="btn btn-sm" data-act="del">删除</button>
          </div>
        `;
        card.querySelector('[data-act="play"]').addEventListener("click", () => {
          levelModal.classList.add("hidden");
          if (editor.isActive()) editor.close();
          editorPanel.classList.add("hidden");
          hudWrap.classList.remove("hidden");
          timelinePanel.classList.remove("hidden");
          btnEditor.classList.remove("active-toggle");
          loadCustomLevel(lv, false);
        });
        card.querySelector('[data-act="edit"]').addEventListener("click", () => {
          levelModal.classList.add("hidden");
          openEditor(lv);
        });
        card.querySelector('[data-act="del"]').addEventListener("click", () => {
          customLevels.splice(i, 1);
          EditorNS.saveCustomLevels(customLevels);
          renderLevelModal();
        });
        levelGrid.appendChild(card);
      });
    }
  }

  function openLevelModal() {
    renderLevelModal();
    levelModal.classList.remove("hidden");
  }

  // Physics & Geometry Helpers
  function getGhostPos(track, t) {
    if (!track || track.length === 0) return null;
    if (t >= track[track.length - 1].t) {
      const last = track[track.length - 1];
      return { x: last.x, y: last.y };
    }
    let lo = 0;
    let hi = track.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (track[mid].t <= t) lo = mid;
      else hi = mid;
    }
    const a = track[lo];
    const b = track[hi];
    if (b.warp) return { x: b.x, y: b.y };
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

  function evaluateLaser(laser, ghostPositions, t) {
    const disabled =
      laser.disableBy &&
      laser.disableBy.length > 0 &&
      laser.disableBy.every((id) => plateStates[id]);

    if (disabled) {
      return { laser, disabled: true, active: false, warning: false, endX: laser.x2, endY: laser.y2, blocked: false, blockerIdx: -1 };
    }

    let active = true;
    let warning = false;
    if (laser.cycle && laser.onDuration) {
      const phaseTime = (t + (laser.phase || 0)) % laser.cycle;
      active = phaseTime < laser.onDuration;
      if (!active) {
        const untilOn = laser.cycle - phaseTime;
        warning = untilOn <= 0.55;
      }
    }

    if (!active) {
      return { laser, disabled: false, active: false, warning, endX: laser.x2, endY: laser.y2, blocked: false, blockerIdx: -1 };
    }

    const dx = laser.x2 - laser.x1;
    const dy = laser.y2 - laser.y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    let minT = len;
    let blocked = false;
    let blockerIdx = -1;

    ghostPositions.forEach((gp, idx) => {
      if (!gp) return;
      const fx = gp.x - laser.x1;
      const fy = gp.y - laser.y1;
      const proj = fx * ux + fy * uy;
      if (proj < -GHOST_SHIELD_R || proj > len + GHOST_SHIELD_R) return;
      const perp = Math.abs(fx * -uy + fy * ux);
      if (perp <= GHOST_SHIELD_R) {
        const hitT = Math.max(0, proj - Math.sqrt(Math.max(0, GHOST_SHIELD_R * GHOST_SHIELD_R - perp * perp)));
        if (hitT < minT) {
          minT = hitT;
          blocked = true;
          blockerIdx = idx;
        }
      }
    });

    return {
      laser,
      disabled: false,
      active: true,
      warning: false,
      endX: laser.x1 + ux * minT,
      endY: laser.y1 + uy * minT,
      blocked,
      blockerIdx
    };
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

  let latestRenderState = null;

  function update(dt) {
    Renderer.updateAmbient(dt, W, H);

    if (shake > 0) shake = Math.max(0, shake - dt * 3.2);
    if (rewindWave) {
      rewindWave.r += dt * 420;
      rewindWave.alpha -= dt * 2.1;
      if (rewindWave.alpha <= 0) rewindWave = null;
    }
    if (toast) {
      toast.alpha -= dt * 0.85;
      if (toast.alpha <= 0) toast = null;
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    // Editor Mode Rendering State
    if (editor.isActive()) {
      const draft = editor.getDraft();
      const previewLasers = (draft.lasers || []).map((l) => ({
        laser: l,
        disabled: false,
        active: true,
        warning: false,
        endX: l.x2,
        endY: l.y2,
        blocked: false,
        blockerIdx: -1
      }));
      latestRenderState = {
        level: draft,
        timeElapsed: 0,
        player: draft.spawn,
        facing,
        playerTrail: [],
        ghosts: [],
        ghostPositions: [],
        plateStates: {},
        plateHoldTimers: {},
        collectedCores: {},
        laserStates: previewLasers,
        blockingGhosts: new Set(),
        particles,
        shake: 0,
        rewindWave: null,
        toast,
        joystick,
        manualPause: false,
        hoveredGhostIdx: -1,
        editorOverlay: editor.getOverlay()
      };
      return;
    }

    const lv = activeLevel;
    const ghostPositions = ghosts.map((g) => getGhostPos(g, timeElapsed));

    if (paused || manualPause) {
      const laserStates = lv.lasers.map((l) => evaluateLaser(l, ghostPositions, timeElapsed));
      const blockingGhosts = new Set(laserStates.filter((s) => s.blockerIdx >= 0).map((s) => s.blockerIdx));
      latestRenderState = {
        level: lv,
        timeElapsed,
        player,
        facing,
        playerTrail,
        ghosts,
        ghostPositions,
        plateStates,
        plateHoldTimers,
        collectedCores,
        laserStates,
        blockingGhosts,
        particles,
        shake,
        rewindWave,
        toast,
        joystick,
        manualPause,
        hoveredGhostIdx
      };
      return;
    }

    timeElapsed += dt;
    if (portalCooldown > 0) portalCooldown = Math.max(0, portalCooldown - dt);

    const remainSec = Math.ceil(LOOP_DURATION - timeElapsed);
    if (remainSec <= 2 && remainSec >= 1 && remainSec !== lastCountdownSec) {
      lastCountdownSec = remainSec;
      Audio.playTick(remainSec === 1);
    }

    let mx = 0;
    let my = 0;
    if (keys["KeyW"] || keys["ArrowUp"]) my -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) my += 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) mx -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) mx += 1;

    if (mx !== 0 || my !== 0) {
      const mag = Math.hypot(mx, my);
      mx /= mag;
      my /= mag;
    } else if (joystick.active) {
      mx = joystick.dx;
      my = joystick.dy;
    }

    if (Math.hypot(mx, my) > 0.08) {
      const mag = Math.hypot(mx, my);
      facing = { x: mx / mag, y: my / mag };
    }

    // Speed Boost Pads
    let boostVx = 0;
    let boostVy = 0;
    let inBoostNow = false;
    for (const b of lv.boosts || []) {
      if (player.x >= b.x && player.x <= b.x + b.w && player.y >= b.y && player.y <= b.y + b.h) {
        boostVx += b.vx || 0;
        boostVy += b.vy || 0;
        inBoostNow = true;
      }
    }
    if (inBoostNow && !inBoostPrev) Audio.playBoost();
    inBoostPrev = inBoostNow;
    if (inBoostNow && Math.random() < 0.45) {
      spawnParticles(player.x, player.y, "#38e8ff", 1, 0.55);
    }

    player.x += (mx * PLAYER_SPEED + boostVx) * dt;
    player.y += (my * PLAYER_SPEED + boostVy) * dt;

    const lastTr = playerTrail[playerTrail.length - 1];
    if (!lastTr || Math.hypot(player.x - lastTr.x, player.y - lastTr.y) > 5) {
      playerTrail.push({ x: player.x, y: player.y });
      if (playerTrail.length > 10) playerTrail.shift();
    }

    // Portals
    let justWarped = false;
    if (portalCooldown <= 0 && lv.portals && lv.portals.length) {
      for (const pt of lv.portals) {
        if (Math.hypot(player.x - pt.a.x, player.y - pt.a.y) < pt.r - 2) {
          player.x = pt.b.x;
          player.y = pt.b.y;
          portalCooldown = 0.65;
          justWarped = true;
          playerTrail = [];
          Audio.playPortal();
          spawnParticles(pt.a.x, pt.a.y, pt.color || "#c084fc", 12);
          spawnParticles(pt.b.x, pt.b.y, pt.color || "#c084fc", 14);
          break;
        }
        if (Math.hypot(player.x - pt.b.x, player.y - pt.b.y) < pt.r - 2) {
          player.x = pt.a.x;
          player.y = pt.a.y;
          portalCooldown = 0.65;
          justWarped = true;
          playerTrail = [];
          Audio.playPortal();
          spawnParticles(pt.b.x, pt.b.y, pt.color || "#c084fc", 12);
          spawnParticles(pt.a.x, pt.a.y, pt.color || "#c084fc", 14);
          break;
        }
      }
    }

    // Pressure Plates (with Delayed-Hold Timer support!)
    plateStates = {};
    for (const p of lv.plates) {
      let physicallyPressed = Math.hypot(player.x - p.x, player.y - p.y) < p.r + PLAYER_R - 4;
      if (!physicallyPressed) {
        for (const gp of ghostPositions) {
          if (gp && Math.hypot(gp.x - p.x, gp.y - p.y) < p.r + PLAYER_R - 4) {
            physicallyPressed = true;
            break;
          }
        }
      }
      if (p.holdTime && p.holdTime > 0) {
        if (physicallyPressed) {
          plateHoldTimers[p.id] = p.holdTime;
        } else if (plateHoldTimers[p.id] > 0) {
          plateHoldTimers[p.id] = Math.max(0, plateHoldTimers[p.id] - dt);
        }
      }
      const active = physicallyPressed || (plateHoldTimers[p.id] > 0);
      plateStates[p.id] = active;
      if (active && !prevPlateStates[p.id]) Audio.playPlateOn();
      else if (!active && prevPlateStates[p.id]) Audio.playPlateOff();
    }
    prevPlateStates = Object.assign({}, plateStates);

    // Energy Cores
    for (const c of lv.cores || []) {
      if (collectedCores[c.id]) continue;
      let hit = Math.hypot(player.x - c.x, player.y - c.y) < PLAYER_R + 14;
      if (!hit) {
        for (const gp of ghostPositions) {
          if (gp && Math.hypot(gp.x - c.x, gp.y - c.y) < PLAYER_R + 14) {
            hit = true;
            break;
          }
        }
      }
      if (hit) {
        collectedCores[c.id] = true;
        Audio.playCorePickup();
        spawnParticles(c.x, c.y, "#38e8ff", 16);
        const total = lv.cores.length;
        const got = Object.keys(collectedCores).length;
        showToast(
          got === total ? "全部能量核心已集齐 · 终点已解锁！" : `已采集能量核心 (${got}/${total})`,
          got === total ? "#4ade80" : "#38e8ff"
        );
      }
    }

    // Walls & Doors
    for (const w of lv.walls) resolveRect(player, w);
    for (const d of lv.doors) {
      const open = d.need.every((id) => plateStates[id]);
      if (open && !prevDoorOpen[d.id]) Audio.playDoorOpen();
      prevDoorOpen[d.id] = open;
      if (!open) resolveRect(player, d);
    }

    // Lasers
    const laserStates = lv.lasers.map((l) => evaluateLaser(l, ghostPositions, timeElapsed));
    const blockingGhosts = new Set();

    for (const info of laserStates) {
      if (info.blockerIdx >= 0) blockingGhosts.add(info.blockerIdx);
      if (!info.active) continue;
      if (info.blocked && Math.random() < 0.45) {
        spawnParticles(info.endX, info.endY, "#38e8ff", 1, 0.7);
      }
      const dist = pointSegDist(player.x, player.y, info.laser.x1, info.laser.y1, info.endX, info.endY);
      if (dist < PLAYER_R - 3) {
        Audio.playLaserHit();
        shake = 1.0;
        spawnParticles(player.x, player.y, "#ff4d6d", 18, 1.2);
        showToast("激光命中 · 本轮重置", "#ff4d6d");
        resetLevelRun(true, true);
        return;
      }
    }

    const lastRec = currentRecording[currentRecording.length - 1];
    if (justWarped || !lastRec || timeElapsed - lastRec.t >= 0.024) {
      currentRecording.push({ t: timeElapsed, x: player.x, y: player.y, warp: justWarped });
    }

    // Goal check
    const coresReady = !lv.cores || lv.cores.length === 0 || Object.keys(collectedCores).length === lv.cores.length;
    if (coresReady && Math.hypot(player.x - lv.goal.x, player.y - lv.goal.y) < lv.goal.r + PLAYER_R - 4) {
      paused = true;
      const gUsed = ghosts.length;
      const tUsed = timeElapsed;
      const earnedStars = calcStars(lv, gUsed);

      if (!isTestingEditor) {
        save.cleared[lv.id] = true;
        if (typeof save.minGhosts[lv.id] !== "number" || gUsed < save.minGhosts[lv.id]) {
          save.minGhosts[lv.id] = gUsed;
        }
        if (typeof save.bestTime[lv.id] !== "number" || tUsed < save.bestTime[lv.id]) {
          save.bestTime[lv.id] = tUsed;
        }
        if (!save.stars[lv.id] || earnedStars > save.stars[lv.id]) {
          save.stars[lv.id] = earnedStars;
        }
        persistSave();
      }

      Audio.playWin();
      spawnParticles(lv.goal.x, lv.goal.y, "#4ade80", 36, 1.4);
      spawnParticles(lv.goal.x, lv.goal.y, "#38e8ff", 22, 1.15);

      modalStars.textContent = renderStarString(earnedStars);
      if (isTestingEditor) {
        modalTitle.textContent = "试玩通关验证成功！";
        modalDesc.textContent = "你的自制关卡可正常通关，可以保存或生成分享码啦！";
        btnModalNext.style.display = "none";
      } else if (isCustomPlaying) {
        modalTitle.textContent = `通过自制关卡「${lv.name}」！`;
        modalDesc.textContent = `你仅用了 ${gUsed} 个时间残影完成挑战。`;
        btnModalNext.style.display = "none";
      } else if (levelIdx < OFFICIAL_LEVELS.length - 1) {
        modalTitle.textContent = `通过 ${lv.name}！`;
        modalDesc.textContent =
          earnedStars === 3
            ? "完美达成三星最少残影协作！"
            : `再少用 ${gUsed - lv.parGhosts} 个残影即可拿到三星（目标 ≤ ${lv.parGhosts} 影）。`;
        btnModalNext.style.display = "inline-flex";
      } else {
        modalTitle.textContent = `全部 ${OFFICIAL_LEVELS.length} 关完美通关！`;
        modalDesc.textContent = "你已彻底征服时间残影的全部机关与终极回廊，去关卡工坊创作你的专属谜题吧！";
        btnModalNext.style.display = "none";
      }
      const bestGText = typeof save.minGhosts[lv.id] === "number" ? `${save.minGhosts[lv.id]} 影` : `${gUsed} 影`;
      const bestTText = typeof save.bestTime[lv.id] === "number" ? `${save.bestTime[lv.id].toFixed(2)}s` : `${tUsed.toFixed(2)}s`;
      modalStats.innerHTML = `
        <div><span>本轮残影</span><strong>${gUsed} 个</strong></div>
        <div><span>本轮用时</span><strong>${tUsed.toFixed(2)}s</strong></div>
        <div><span>历史最佳</span><strong>${bestGText} / ${bestTText}</strong></div>
      `;
      overlay.classList.remove("hidden");
    }

    if (timeElapsed >= LOOP_DURATION && !paused) {
      finishLoopAndSpawnGhost();
      return;
    }

    latestRenderState = {
      level: lv,
      timeElapsed,
      player,
      facing,
      playerTrail,
      ghosts,
      ghostPositions,
      plateStates,
      plateHoldTimers,
      collectedCores,
      laserStates,
      blockingGhosts,
      particles,
      shake,
      rewindWave,
      toast,
      joystick,
      manualPause,
      hoveredGhostIdx
    };

    updateHUD();
  }

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    if (latestRenderState) Renderer.draw(ctx, latestRenderState);
    requestAnimationFrame(loop);
  }

  // Smooth Analog Virtual Joystick
  canvas.style.touchAction = "none";
  function toCanvasCoords(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * W,
      y: ((e.clientY - r.top) / r.height) * H
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (editor.isActive()) return;
    if (e.pointerType !== "touch" || paused || manualPause) return;
    const pt = toCanvasCoords(e);
    joystick.active = true;
    joystick.pointerId = e.pointerId;
    joystick.originX = pt.x;
    joystick.originY = pt.y;
    joystick.knobX = pt.x;
    joystick.knobY = pt.y;
    joystick.dx = 0;
    joystick.dy = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!joystick.active || e.pointerId !== joystick.pointerId) return;
    const pt = toCanvasCoords(e);
    const vx = pt.x - joystick.originX;
    const vy = pt.y - joystick.originY;
    const dist = Math.hypot(vx, vy);
    const clamped = Math.min(joystick.maxR, dist);
    const ang = Math.atan2(vy, vx);
    joystick.knobX = joystick.originX + Math.cos(ang) * clamped;
    joystick.knobY = joystick.originY + Math.sin(ang) * clamped;
    if (dist > 6) {
      const power = clamped / joystick.maxR;
      joystick.dx = Math.cos(ang) * power;
      joystick.dy = Math.sin(ang) * power;
    } else {
      joystick.dx = 0;
      joystick.dy = 0;
    }
  });

  function releaseJoystick(e) {
    if (!joystick.active) return;
    if (e && e.pointerId != null && e.pointerId !== joystick.pointerId) return;
    joystick.active = false;
    joystick.pointerId = null;
    joystick.dx = 0;
    joystick.dy = 0;
  }

  window.addEventListener("pointerup", releaseJoystick);
  window.addEventListener("pointercancel", releaseJoystick);
  window.addEventListener("blur", () => {
    keys = {};
    releaseJoystick();
  });

  function togglePause() {
    if (paused || editor.isActive()) return;
    manualPause = !manualPause;
    btnPause.textContent = manualPause ? "▶" : "⏸";
  }

  // Keyboard Controls
  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (!levelModal.classList.contains("hidden")) {
      if (e.code === "Escape") levelModal.classList.add("hidden");
      return;
    }
    if (editor.isActive()) {
      if (e.code === "KeyZ" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); editor.undo(); }
      if (e.code === "Escape") closeEditor();
      return;
    }
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    keys[e.code] = true;
    if (e.code === "Space" && !paused && !manualPause) finishLoopAndSpawnGhost();
    if (e.code === "KeyZ" && !paused) undoLastGhost();
    if (e.code === "KeyR") resetLevelRun(true);
    if (e.code === "KeyC") clearAllGhosts();
    if (e.code === "KeyH") { hintRevealed = !hintRevealed; updateHUD(); }
    if (e.code === "KeyE") openEditor(isCustomPlaying ? activeLevel : undefined);
    if (e.code === "BracketLeft" && !isCustomPlaying && levelIdx > 0) loadOfficialLevel(levelIdx - 1, false);
    if (e.code === "BracketRight" && !isCustomPlaying && levelIdx < OFFICIAL_LEVELS.length - 1) loadOfficialLevel(levelIdx + 1, false);
    if (e.code === "KeyP" || e.code === "Escape") togglePause();
    if (e.code === "Enter" && paused && !isCustomPlaying && levelIdx < OFFICIAL_LEVELS.length - 1) {
      loadOfficialLevel(levelIdx + 1, false);
    }
  });

  window.addEventListener("keyup", (e) => { keys[e.code] = false; });

  // Topbar & HUD Bindings
  btnLevels.addEventListener("click", openLevelModal);
  btnCloseLevels.addEventListener("click", () => levelModal.classList.add("hidden"));
  levelModal.addEventListener("click", (e) => { if (e.target === levelModal) levelModal.classList.add("hidden"); });
  tabOfficial.addEventListener("click", () => { modalTab = "official"; renderLevelModal(); });
  tabCustom.addEventListener("click", () => { modalTab = "custom"; renderLevelModal(); });

  btnPrevLevel.addEventListener("click", () => { if (!isCustomPlaying && levelIdx > 0) loadOfficialLevel(levelIdx - 1, false); });
  btnNextLevel.addEventListener("click", () => { if (!isCustomPlaying && levelIdx < OFFICIAL_LEVELS.length - 1) loadOfficialLevel(levelIdx + 1, false); });
  btnEditor.addEventListener("click", () => {
    if (editor.isActive()) closeEditor();
    else openEditor(isCustomPlaying ? activeLevel : undefined);
  });
  btnReturnEditor.addEventListener("click", () => openEditor(editor.getDraft()));
  btnToggleHint.addEventListener("click", () => { hintRevealed = !hintRevealed; updateHUD(); });
  btnNextLoop.addEventListener("click", () => { if (!paused && !manualPause && !editor.isActive()) finishLoopAndSpawnGhost(); });
  btnUndoGhost.addEventListener("click", undoLastGhost);
  btnClearGhosts.addEventListener("click", clearAllGhosts);
  btnReset.addEventListener("click", () => { if (!editor.isActive()) resetLevelRun(true); });
  btnPause.addEventListener("click", togglePause);
  btnMute.addEventListener("click", () => {
    const next = !Audio.isMuted();
    Audio.setMuted(next);
    save.muted = next;
    btnMute.textContent = next ? "🔇" : "🔊";
    persistSave();
  });
  btnModalNext.addEventListener("click", () => {
    if (!isCustomPlaying && levelIdx < OFFICIAL_LEVELS.length - 1) loadOfficialLevel(levelIdx + 1, false);
  });
  btnModalReplay.addEventListener("click", () => resetLevelRun(false));

  // Editor Toolbar Bindings
  edToolBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.getAttribute("data-ed-tool");
      editor.setTool(t);
      edToolBtns.forEach((b) => b.classList.toggle("active", b === btn));
    });
  });
  edNameInput.addEventListener("input", () => editor.setMeta(edNameInput.value, null));
  edMaxGhosts.addEventListener("change", () => editor.setMeta(null, edMaxGhosts.value));
  edPlateId.addEventListener("change", () => editor.setPlateId(edPlateId.value));
  edPlateHold.addEventListener("change", () => editor.setPlateHold(edPlateHold.value));
  edLaserMode.addEventListener("change", () => editor.setLaserMode(edLaserMode.value));
  btnEdTest.addEventListener("click", startTestFromEditor);
  btnEdUndo.addEventListener("click", () => editor.undo());
  btnEdClear.addEventListener("click", () => editor.clear());
  btnEdClose.addEventListener("click", closeEditor);

  btnEdSave.addEventListener("click", () => {
    editor.setMeta(edNameInput.value, edMaxGhosts.value);
    const saved = EditorNS.cloneLevel(editor.getDraft());
    const idx = customLevels.findIndex((c) => c.id === saved.id);
    if (idx >= 0) customLevels[idx] = saved;
    else customLevels.push(saved);
    EditorNS.saveCustomLevels(customLevels);
    Audio.playWin();
    showToast(`已保存「${saved.name}」至自制关卡库`, "#4ade80");
  });

  btnEdExport.addEventListener("click", () => {
    editor.setMeta(edNameInput.value, edMaxGhosts.value);
    const code = EditorNS.encodeShareCode(editor.getDraft());
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(
        () => showToast("关卡分享码已复制到剪贴板！", "#4ade80"),
        () => prompt("请复制下方关卡分享码：", code)
      );
    } else {
      prompt("请复制下方关卡分享码：", code);
    }
  });

  btnEdImport.addEventListener("click", () => {
    const code = prompt("请粘贴 SC10 关卡分享码：");
    if (!code) return;
    try {
      const lv = EditorNS.decodeShareCode(code);
      editor.open(lv);
      syncEditorInputs();
      Audio.playDoorOpen();
      showToast(`已导入关卡「${lv.name}」`, "#4ade80");
    } catch (err) {
      showToast("分享码格式无效，请检查后重试", "#ff4d6d");
    }
  });

  loadOfficialLevel(0, false, true);
  requestAnimationFrame(loop);
})(window);
