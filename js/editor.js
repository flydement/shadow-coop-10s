(function (global) {
  "use strict";

  const NS = (global.ShadowCoop = global.ShadowCoop || {});
  const CUSTOM_KEY = "shadow_coop_custom_levels_v1";

  const PLATE_COLORS = { A: "#ffbe4f", B: "#38e8ff", C: "#4ade80", D: "#f472b6" };

  function snap(v) {
    return Math.round(v / 20) * 20;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function createBlankLevel(name) {
    return {
      id: "custom_" + Date.now(),
      custom: true,
      name: name || "我的自制关卡",
      tags: ["自制关卡"],
      parGhosts: 1,
      maxGhosts: 3,
      objective: "玩家自制关卡：抵达绿色终点即可通关！",
      hint: "这是自制关卡，试试与残影配合找到最优解吧！",
      spawn: { x: 84, y: 264 },
      goal: { x: 756, y: 264, r: 22 },
      walls: NS.withOuter([]),
      plates: [],
      doors: [],
      lasers: [],
      portals: [],
      cores: [],
      boosts: []
    };
  }

  function cloneLevel(lv) {
    return JSON.parse(JSON.stringify(lv));
  }

  function loadCustomLevels() {
    try {
      const raw = localStorage.getItem(CUSTOM_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveCustomLevels(arr) {
    try {
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(arr));
    } catch (e) {}
  }

  function encodeShareCode(lv) {
    const payload = {
      v: 1,
      name: lv.name,
      maxGhosts: lv.maxGhosts,
      parGhosts: lv.parGhosts,
      spawn: lv.spawn,
      goal: lv.goal,
      walls: lv.walls.slice(4), // strip outer 4 walls
      plates: lv.plates,
      doors: lv.doors,
      lasers: lv.lasers,
      portals: lv.portals,
      cores: lv.cores,
      boosts: lv.boosts || []
    };
    const json = JSON.stringify(payload);
    return "SC10:" + btoa(unescape(encodeURIComponent(json)));
  }

  function decodeShareCode(code) {
    const trimmed = String(code || "").trim();
    const rawB64 = trimmed.startsWith("SC10:") ? trimmed.slice(5) : trimmed;
    const json = decodeURIComponent(escape(atob(rawB64)));
    const p = JSON.parse(json);
    if (!p || !p.spawn || !p.goal) throw new Error("Invalid level payload");
    return {
      id: "custom_" + Date.now(),
      custom: true,
      name: String(p.name || "导入的关卡").slice(0, 24),
      tags: ["分享导入"],
      parGhosts: clamp(Number(p.parGhosts) || 1, 1, 4),
      maxGhosts: clamp(Number(p.maxGhosts) || 3, 1, 5),
      objective: "导入关卡：集齐核心（如有）并抵达绿色终点！",
      hint: "来自玩家分享的自定义关卡，善用残影与所有机关！",
      spawn: { x: clamp(p.spawn.x, 40, 800), y: clamp(p.spawn.y, 40, 480) },
      goal: { x: clamp(p.goal.x, 40, 800), y: clamp(p.goal.y, 40, 480), r: 22 },
      walls: NS.withOuter(Array.isArray(p.walls) ? p.walls : []),
      plates: Array.isArray(p.plates) ? p.plates : [],
      doors: Array.isArray(p.doors) ? p.doors : [],
      lasers: Array.isArray(p.lasers) ? p.lasers : [],
      portals: Array.isArray(p.portals) ? p.portals : [],
      cores: Array.isArray(p.cores) ? p.cores : [],
      boosts: Array.isArray(p.boosts) ? p.boosts : []
    };
  }

  NS.Editor = {
    createBlankLevel,
    cloneLevel,
    loadCustomLevels,
    saveCustomLevels,
    encodeShareCode,
    decodeShareCode,
    PLATE_COLORS,
    snap,

    createController(opts) {
      const { canvas, onUpdate, onToast } = opts;
      const { W, H } = NS.WORLD;

      let active = false;
      let draft = createBlankLevel("我的时空谜题");
      let history = [];
      let tool = "wall";
      let plateId = "A";
      let plateHold = 0;
      let laserMode = "solid"; // solid | pulse | switch
      let dragging = false;
      let startPt = null;
      let curPt = null;
      let pendingPortal = null;

      function pushHistory() {
        history.push(cloneLevel(draft));
        if (history.length > 25) history.shift();
      }

      function toCanvas(e) {
        const r = canvas.getBoundingClientRect();
        return {
          x: clamp(snap(((e.clientX - r.left) / r.width) * W), 24, W - 24),
          y: clamp(snap(((e.clientY - r.top) / r.height) * H), 24, H - 24)
        };
      }

      function eraseAt(pt) {
        // Check cores, plates, portals, doors, lasers, boosts, inner walls
        for (let i = draft.cores.length - 1; i >= 0; i--) {
          if (Math.hypot(draft.cores[i].x - pt.x, draft.cores[i].y - pt.y) < 22) {
            pushHistory(); draft.cores.splice(i, 1); return true;
          }
        }
        for (let i = draft.plates.length - 1; i >= 0; i--) {
          if (Math.hypot(draft.plates[i].x - pt.x, draft.plates[i].y - pt.y) < 28) {
            pushHistory(); draft.plates.splice(i, 1); return true;
          }
        }
        for (let i = draft.portals.length - 1; i >= 0; i--) {
          const p = draft.portals[i];
          if (Math.hypot(p.a.x - pt.x, p.a.y - pt.y) < 26 || Math.hypot(p.b.x - pt.x, p.b.y - pt.y) < 26) {
            pushHistory(); draft.portals.splice(i, 1); return true;
          }
        }
        for (let i = draft.doors.length - 1; i >= 0; i--) {
          const d = draft.doors[i];
          if (pt.x >= d.x - 8 && pt.x <= d.x + d.w + 8 && pt.y >= d.y - 8 && pt.y <= d.y + d.h + 8) {
            pushHistory(); draft.doors.splice(i, 1); return true;
          }
        }
        for (let i = draft.lasers.length - 1; i >= 0; i--) {
          const l = draft.lasers[i];
          const dx = l.x2 - l.x1, dy = l.y2 - l.y1;
          const l2 = dx * dx + dy * dy || 1;
          const t = clamp(((pt.x - l.x1) * dx + (pt.y - l.y1) * dy) / l2, 0, 1);
          const dist = Math.hypot(pt.x - (l.x1 + t * dx), pt.y - (l.y1 + t * dy));
          if (dist < 16) {
            pushHistory(); draft.lasers.splice(i, 1); return true;
          }
        }
        for (let i = (draft.boosts || []).length - 1; i >= 0; i--) {
          const b = draft.boosts[i];
          if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
            pushHistory(); draft.boosts.splice(i, 1); return true;
          }
        }
        for (let i = draft.walls.length - 1; i >= 4; i--) {
          const w = draft.walls[i];
          if (pt.x >= w.x && pt.x <= w.x + w.w && pt.y >= w.y && pt.y <= w.y + w.h) {
            pushHistory(); draft.walls.splice(i, 1); return true;
          }
        }
        return false;
      }

      canvas.addEventListener("pointerdown", (e) => {
        if (!active) return;
        const pt = toCanvas(e);
        curPt = pt;
        if (tool === "wall" || tool === "door" || tool === "laser" || tool === "boost") {
          dragging = true;
          startPt = pt;
        } else if (tool === "spawn") {
          pushHistory();
          draft.spawn = { x: pt.x, y: pt.y };
          NS.Audio.playClick();
          onUpdate();
        } else if (tool === "goal") {
          pushHistory();
          draft.goal = { x: pt.x, y: pt.y, r: 22 };
          NS.Audio.playClick();
          onUpdate();
        } else if (tool === "plate") {
          pushHistory();
          draft.plates = draft.plates.filter((p) => p.id !== plateId);
          draft.plates.push({
            id: plateId,
            x: pt.x,
            y: pt.y,
            r: 23,
            color: PLATE_COLORS[plateId] || "#ffbe4f",
            holdTime: plateHold > 0 ? plateHold : undefined
          });
          NS.Audio.playPlateOn();
          onToast(`已放置压力板 ${plateId}${plateHold > 0 ? "（延迟 " + plateHold + "s）" : ""}`);
          onUpdate();
        } else if (tool === "core") {
          pushHistory();
          draft.cores.push({ id: "c" + (draft.cores.length + 1) + "_" + Date.now(), x: pt.x, y: pt.y });
          NS.Audio.playCorePickup();
          onUpdate();
        } else if (tool === "portal") {
          if (!pendingPortal) {
            pendingPortal = pt;
            NS.Audio.playClick();
            onToast("请再点击放置配对传送门出口", "#c084fc");
          } else {
            if (Math.hypot(pt.x - pendingPortal.x, pt.y - pendingPortal.y) >= 40) {
              pushHistory();
              draft.portals.push({
                id: "p" + (draft.portals.length + 1),
                a: { x: pendingPortal.x, y: pendingPortal.y },
                b: { x: pt.x, y: pt.y },
                r: 21,
                color: draft.portals.length % 2 === 0 ? "#c084fc" : "#f472b6"
              });
              NS.Audio.playPortal();
              onToast("已放置成对传送门", "#c084fc");
            }
            pendingPortal = null;
            onUpdate();
          }
        } else if (tool === "erase") {
          if (eraseAt(pt)) {
            NS.Audio.playUndo();
            onUpdate();
          }
        }
      });

      canvas.addEventListener("pointermove", (e) => {
        if (!active) return;
        curPt = toCanvas(e);
      });

      window.addEventListener("pointerup", () => {
        if (!active || !dragging || !startPt || !curPt) {
          dragging = false;
          return;
        }
        dragging = false;
        const x = Math.min(startPt.x, curPt.x);
        const y = Math.min(startPt.y, curPt.y);
        const w = Math.max(20, Math.abs(curPt.x - startPt.x));
        const h = Math.max(20, Math.abs(curPt.y - startPt.y));

        if (tool === "wall") {
          pushHistory();
          draft.walls.push({ x, y, w, h });
          NS.Audio.playClick();
        } else if (tool === "door") {
          pushHistory();
          draft.doors.push({
            id: "d" + (draft.doors.length + 1) + "_" + Date.now(),
            need: [plateId],
            x,
            y,
            w: Math.max(20, Math.min(w, 40) === w ? w : w),
            h,
            color: PLATE_COLORS[plateId] || "#ffbe4f"
          });
          NS.Audio.playDoorOpen();
          onToast(`已放置关联压力板 ${plateId} 的能量门`);
        } else if (tool === "boost") {
          const dx = curPt.x - startPt.x;
          const dy = curPt.y - startPt.y;
          const horiz = Math.abs(dx) >= Math.abs(dy);
          const vx = horiz ? (dx >= 0 ? 220 : -220) : 0;
          const vy = !horiz ? (dy >= 0 ? 220 : -220) : 0;
          pushHistory();
          draft.boosts = draft.boosts || [];
          draft.boosts.push({ x, y, w: Math.max(40, w), h: Math.max(40, h), vx, vy });
          NS.Audio.playBoost();
          onToast("已放置时空加速带");
        } else if (tool === "laser") {
          if (Math.hypot(curPt.x - startPt.x, curPt.y - startPt.y) >= 30) {
            pushHistory();
            const l = {
              id: "l" + (draft.lasers.length + 1) + "_" + Date.now(),
              x1: startPt.x,
              y1: startPt.y,
              x2: curPt.x,
              y2: curPt.y
            };
            if (laserMode === "pulse") {
              l.cycle = 3.2;
              l.onDuration = 1.6;
              l.phase = 0;
            } else if (laserMode === "switch") {
              l.disableBy = [plateId];
            }
            draft.lasers.push(l);
            NS.Audio.playClick();
            onToast(
              laserMode === "pulse"
                ? "已放置脉冲激光"
                : laserMode === "switch"
                ? `已放置由板 ${plateId} 断电的激光`
                : "已放置常亮激光"
            );
          }
        }
        startPt = null;
        onUpdate();
      });

      return {
        isActive: () => active,
        open(baseLevel) {
          active = true;
          if (baseLevel) draft = cloneLevel(baseLevel);
          pendingPortal = null;
          dragging = false;
          onUpdate();
        },
        close() {
          active = false;
          pendingPortal = null;
          dragging = false;
        },
        getDraft: () => draft,
        setTool(t) {
          tool = t;
          pendingPortal = null;
        },
        getTool: () => tool,
        setPlateId(id) { plateId = id; },
        setPlateHold(sec) { plateHold = Number(sec) || 0; },
        setLaserMode(m) { laserMode = m; },
        setMeta(name, maxGhosts) {
          if (name != null) draft.name = name.trim() || "我的自制关卡";
          if (maxGhosts != null) {
            draft.maxGhosts = clamp(Number(maxGhosts) || 3, 1, 5);
            draft.parGhosts = Math.min(draft.parGhosts, draft.maxGhosts);
          }
        },
        undo() {
          if (!history.length) return false;
          draft = history.pop();
          pendingPortal = null;
          NS.Audio.playUndo();
          onUpdate();
          return true;
        },
        clear() {
          pushHistory();
          draft = createBlankLevel(draft.name);
          pendingPortal = null;
          NS.Audio.playClear();
          onUpdate();
        },
        getOverlay() {
          let dragRect = null;
          let dragLine = null;
          if (dragging && startPt && curPt) {
            if (tool === "wall" || tool === "door" || tool === "boost") {
              dragRect = {
                x: Math.min(startPt.x, curPt.x),
                y: Math.min(startPt.y, curPt.y),
                w: Math.max(20, Math.abs(curPt.x - startPt.x)),
                h: Math.max(20, Math.abs(curPt.y - startPt.y))
              };
            } else if (tool === "laser") {
              dragLine = { x1: startPt.x, y1: startPt.y, x2: curPt.x, y2: curPt.y };
            }
          }
          return {
            dragRect,
            dragLine,
            pendingPortal,
            cursor: curPt,
            color: tool === "door" ? PLATE_COLORS[plateId] : "#38e8ff"
          };
        }
      };
    }
  };
})(window);
