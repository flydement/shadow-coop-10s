(function (global) {
  "use strict";

  const NS = (global.ShadowCoop = global.ShadowCoop || {});
  const W = 840;
  const H = 520;

  const OUTER_WALLS = [
    { x: 0, y: 0, w: W, h: 24 },
    { x: 0, y: H - 24, w: W, h: 24 },
    { x: 0, y: 0, w: 24, h: H },
    { x: W - 24, y: 0, w: 24, h: H }
  ];

  function withOuter(inner) {
    return OUTER_WALLS.concat(inner || []);
  }

  NS.OUTER_WALLS = OUTER_WALLS;
  NS.withOuter = withOuter;
  NS.WORLD = { W, H, LOOP_DURATION: 10.0, PLAYER_R: 14, PLAYER_SPEED: 240, GHOST_SHIELD_R: 24 };

  NS.LEVELS = [
    {
      id: "lv1",
      name: "第 1 关 · 初遇残影",
      tags: ["压力板", "基础协作"],
      parGhosts: 1,
      maxGhosts: 2,
      objective: "利用残影踩住压力板 A，开启右侧大门抵达终点。",
      hint: "站到金色压力板 A 上，按 Space 结束本轮留下残影；下一轮残影会自动帮你踩板，你直接穿过右门！",
      spawn: { x: 90, y: 260 },
      goal: { x: 750, y: 260, r: 22 },
      walls: withOuter([
        { x: 520, y: 24, w: 26, h: 175 },
        { x: 520, y: 320, w: 26, h: 176 }
      ]),
      plates: [{ id: "A", x: 260, y: 120, r: 24, color: "#ffbe4f" }],
      doors: [{ id: "d1", need: ["A"], x: 520, y: 199, w: 26, h: 121, color: "#ffbe4f" }],
      lasers: [],
      portals: [],
      cores: [],
      boosts: []
    },
    {
      id: "lv2",
      name: "第 2 关 · 以身挡光",
      tags: ["残影护盾", "激光"],
      parGhosts: 1,
      maxGhosts: 2,
      objective: "用残影的青色护盾截断红色激光，安全绕行至终点。",
      hint: "贴近激光上方安全位置按 Space 留下残影挡光，下一轮从残影右侧安全穿过通道抵达终点。",
      spawn: { x: 90, y: 420 },
      goal: { x: 750, y: 100, r: 22 },
      walls: withOuter([
        { x: 260, y: 180, w: 26, h: 316 },
        { x: 540, y: 24, w: 26, h: 310 }
      ]),
      plates: [],
      doors: [],
      lasers: [{ id: "l1", x1: 286, y1: 260, x2: 540, y2: 260 }],
      portals: [],
      cores: [],
      boosts: []
    },
    {
      id: "lv3",
      name: "第 3 关 · 双门接力",
      tags: ["双门接力", "压力板"],
      parGhosts: 2,
      maxGhosts: 3,
      objective: "依次开启两道能量门，完成接力突破。",
      hint: "残影 1 踩左下金板 A 开第一扇门；残影 2 穿过第一扇门去踩中上青板 B；本体一口气冲过双门！",
      spawn: { x: 80, y: 260 },
      goal: { x: 760, y: 260, r: 22 },
      walls: withOuter([
        { x: 300, y: 24, w: 24, h: 180 },
        { x: 300, y: 316, w: 24, h: 180 },
        { x: 580, y: 24, w: 24, h: 180 },
        { x: 580, y: 316, w: 24, h: 180 }
      ]),
      plates: [
        { id: "A", x: 180, y: 420, r: 24, color: "#ffbe4f" },
        { id: "B", x: 440, y: 100, r: 24, color: "#38e8ff" }
      ],
      doors: [
        { id: "d1", need: ["A"], x: 300, y: 204, w: 24, h: 112, color: "#ffbe4f" },
        { id: "d2", need: ["B"], x: 580, y: 204, w: 24, h: 112, color: "#38e8ff" }
      ],
      lasers: [],
      portals: [],
      cores: [],
      boosts: []
    },
    {
      id: "lv4",
      name: "第 4 关 · 同频共振",
      tags: ["同步联动", "双压力板"],
      parGhosts: 2,
      maxGhosts: 3,
      objective: "同时激活压力板 A 与 B，解锁联动大门。",
      hint: "派 2 个残影分别占住上下两块压力板，本体直接从中间通道直通终点。",
      spawn: { x: 90, y: 260 },
      goal: { x: 755, y: 260, r: 22 },
      walls: withOuter([
        { x: 220, y: 170, w: 24, h: 180 },
        { x: 560, y: 24, w: 26, h: 180 },
        { x: 560, y: 316, w: 26, h: 180 }
      ]),
      plates: [
        { id: "A", x: 390, y: 95, r: 24, color: "#ffbe4f" },
        { id: "B", x: 390, y: 425, r: 24, color: "#4ade80" }
      ],
      doors: [{ id: "d1", need: ["A", "B"], x: 560, y: 204, w: 26, h: 112, color: "#4ade80" }],
      lasers: [],
      portals: [],
      cores: [],
      boosts: []
    },
    {
      id: "lv5",
      name: "第 5 关 · 双翼采集",
      tags: ["能量核心", "分头行动"],
      parGhosts: 1,
      maxGhosts: 2,
      objective: "集齐 2 颗能量核心解锁终点，并开启右侧大门。",
      hint: "残影也能代你拾取核心！让残影走上路拿核心并踩板 A，本体走下路拿另一颗核心冲门。",
      spawn: { x: 90, y: 260 },
      goal: { x: 755, y: 260, r: 22 },
      walls: withOuter([
        { x: 230, y: 248, w: 300, h: 24 },
        { x: 620, y: 24, w: 24, h: 180 },
        { x: 620, y: 316, w: 24, h: 180 }
      ]),
      plates: [{ id: "A", x: 510, y: 100, r: 24, color: "#ffbe4f" }],
      doors: [{ id: "d1", need: ["A"], x: 620, y: 204, w: 24, h: 112, color: "#ffbe4f" }],
      lasers: [],
      portals: [],
      cores: [
        { id: "c1", x: 370, y: 100 },
        { id: "c2", x: 400, y: 420 }
      ],
      boosts: []
    },
    {
      id: "lv6",
      name: "第 6 关 · 脉冲防线",
      tags: ["脉冲激光", "能量核心"],
      parGhosts: 1,
      maxGhosts: 3,
      objective: "把握周期脉冲激光的间隙，收集核心并开启终点门。",
      hint: "脉冲激光发射前有虚线预警。残影看准间隙去上方踩板 A，本体取下方核心后穿过开启的大门。",
      spawn: { x: 80, y: 260 },
      goal: { x: 760, y: 260, r: 22 },
      walls: withOuter([
        { x: 260, y: 24, w: 24, h: 156 },
        { x: 260, y: 340, w: 24, h: 156 },
        { x: 570, y: 24, w: 24, h: 180 },
        { x: 570, y: 316, w: 24, h: 180 }
      ]),
      plates: [{ id: "A", x: 430, y: 95, r: 24, color: "#ffbe4f" }],
      doors: [{ id: "d1", need: ["A"], x: 570, y: 204, w: 24, h: 112, color: "#ffbe4f" }],
      lasers: [
        { id: "l1", x1: 350, y1: 24, x2: 350, y2: 496, cycle: 3.4, onDuration: 1.7, phase: 0 },
        { id: "l2", x1: 284, y1: 260, x2: 570, y2: 260, cycle: 3.4, onDuration: 1.7, phase: 1.7 }
      ],
      portals: [],
      cores: [{ id: "c1", x: 430, y: 425 }],
      boosts: []
    },
    {
      id: "lv7",
      name: "第 7 关 · 折跃回廊",
      tags: ["传送门", "空间折叠"],
      parGhosts: 1,
      maxGhosts: 3,
      objective: "借助紫色传送门进入封闭密室踩板，并收集能量核心。",
      hint: "派残影踏入左上紫色传送门折跃进密室踩板 A，本体绕中路取核心直奔终点！",
      spawn: { x: 90, y: 410 },
      goal: { x: 750, y: 410, r: 22 },
      walls: withOuter([
        { x: 260, y: 170, w: 24, h: 326 },
        { x: 500, y: 24, w: 24, h: 220 },
        { x: 500, y: 220, w: 316, h: 24 },
        { x: 540, y: 244, w: 24, h: 100 },
        { x: 540, y: 444, w: 24, h: 52 }
      ]),
      plates: [{ id: "A", x: 730, y: 125, r: 24, color: "#ffbe4f" }],
      doors: [{ id: "d1", need: ["A"], x: 540, y: 344, w: 24, h: 100, color: "#ffbe4f" }],
      lasers: [],
      portals: [
        { id: "p1", a: { x: 130, y: 95 }, b: { x: 590, y: 125 }, r: 22, color: "#c084fc" }
      ],
      cores: [{ id: "c1", x: 390, y: 95 }],
      boosts: []
    },
    {
      id: "lv8",
      name: "第 8 关 · 断电协议",
      tags: ["激光开关", "脉冲激光"],
      parGhosts: 2,
      maxGhosts: 3,
      objective: "切断首道激光电源，开启终点门并收集能量核心。",
      hint: "残影 1 踩金板 A 切断首道激光，残影 2 踩中下青板 B 开终点门，本体避开脉冲光束取核心过关。",
      spawn: { x: 85, y: 260 },
      goal: { x: 760, y: 260, r: 22 },
      walls: withOuter([
        { x: 270, y: 24, w: 24, h: 175 },
        { x: 270, y: 320, w: 24, h: 176 },
        { x: 560, y: 24, w: 24, h: 175 },
        { x: 560, y: 320, w: 24, h: 176 }
      ]),
      plates: [
        { id: "A", x: 145, y: 100, r: 24, color: "#ffbe4f" },
        { id: "B", x: 425, y: 425, r: 24, color: "#38e8ff" }
      ],
      doors: [{ id: "d1", need: ["B"], x: 560, y: 199, w: 24, h: 121, color: "#38e8ff" }],
      lasers: [
        { id: "l1", x1: 282, y1: 199, x2: 282, y2: 320, disableBy: ["A"] },
        { id: "l2", x1: 425, y1: 24, x2: 425, y2: 330, cycle: 3.2, onDuration: 1.6, phase: 0 }
      ],
      portals: [],
      cores: [{ id: "c1", x: 495, y: 95 }],
      boosts: []
    },
    {
      id: "lv9",
      name: "第 9 关 · 三重协奏",
      tags: ["残影护盾", "多影协作"],
      parGhosts: 3,
      maxGhosts: 4,
      objective: "结合双门接力与残影挡光，打通通往右上终点的路线。",
      hint: "残影 1 踩左上金板 A 开首门；残影 2 穿门后贴近激光下方用护盾挡光；残影 3 踩中下青板 B 开终点门；本体冲关！",
      spawn: { x: 80, y: 420 },
      goal: { x: 760, y: 100, r: 22 },
      walls: withOuter([
        { x: 260, y: 24, w: 24, h: 280 },
        { x: 560, y: 200, w: 24, h: 296 }
      ]),
      plates: [
        { id: "A", x: 140, y: 100, r: 23, color: "#ffbe4f" },
        { id: "B", x: 420, y: 420, r: 23, color: "#38e8ff" }
      ],
      doors: [
        { id: "d1", need: ["A"], x: 260, y: 304, w: 24, h: 192, color: "#ffbe4f" },
        { id: "d2", need: ["B"], x: 560, y: 24, w: 24, h: 176, color: "#38e8ff" }
      ],
      lasers: [{ id: "l1", x1: 284, y1: 260, x2: 560, y2: 260 }],
      portals: [],
      cores: [],
      boosts: []
    },
    {
      id: "lv10",
      name: "第 10 关 · 时空终章",
      tags: ["传送门", "全机制融合"],
      parGhosts: 3,
      maxGhosts: 4,
      objective: "集齐 2 颗能量核心并同步激活 B、C 两板开启终点大门。",
      hint: "残影 1 踩金板 A 切断下路激光；残影 2 进传送门取上核心并踩青板 B；残影 3 穿下路踩绿板 C；本体取下核心冲向终点！",
      spawn: { x: 85, y: 420 },
      goal: { x: 755, y: 100, r: 22 },
      walls: withOuter([
        { x: 240, y: 24, w: 24, h: 300 },
        { x: 264, y: 240, w: 220, h: 24 },
        { x: 580, y: 24, w: 24, h: 170 },
        { x: 580, y: 300, w: 24, h: 196 }
      ]),
      plates: [
        { id: "A", x: 130, y: 100, r: 23, color: "#ffbe4f" },
        { id: "B", x: 500, y: 100, r: 23, color: "#38e8ff" },
        { id: "C", x: 425, y: 420, r: 23, color: "#4ade80" }
      ],
      doors: [
        { id: "d1", need: ["B", "C"], x: 580, y: 194, w: 24, h: 106, color: "#4ade80" }
      ],
      lasers: [
        { id: "l1", x1: 252, y1: 324, x2: 252, y2: 496, disableBy: ["A"] },
        { id: "l2", x1: 360, y1: 264, x2: 360, y2: 496, cycle: 3.4, onDuration: 1.5, phase: 0 }
      ],
      portals: [
        { id: "p1", a: { x: 130, y: 240 }, b: { x: 390, y: 120 }, r: 21, color: "#c084fc" }
      ],
      cores: [
        { id: "c1", x: 315, y: 120 },
        { id: "c2", x: 515, y: 420 }
      ],
      boosts: []
    },
    {
      id: "lv11",
      name: "第 11 关 · 延缓脉冲",
      tags: ["延迟压力板", "单影冲刺"],
      parGhosts: 1,
      maxGhosts: 3,
      objective: "新机制【延迟压力板】：离开后仍会保持通电数秒！仅用 1 影即可三星过关。",
      hint: "残影 1 先踩延迟板 A（松开后仍亮 3 秒）再穿过首门踩住 B；本体踩一下 A 后趁 3 秒缓冲期拾取核心并一口气冲过双门！",
      spawn: { x: 85, y: 260 },
      goal: { x: 755, y: 260, r: 22 },
      walls: withOuter([
        { x: 300, y: 24, w: 24, h: 180 },
        { x: 300, y: 316, w: 24, h: 180 },
        { x: 570, y: 24, w: 24, h: 180 },
        { x: 570, y: 316, w: 24, h: 180 }
      ]),
      plates: [
        { id: "A", x: 175, y: 105, r: 24, color: "#ffbe4f", holdTime: 3.2 },
        { id: "B", x: 435, y: 420, r: 24, color: "#38e8ff", holdTime: 2.6 }
      ],
      doors: [
        { id: "d1", need: ["A"], x: 300, y: 204, w: 24, h: 112, color: "#ffbe4f" },
        { id: "d2", need: ["A", "B"], x: 570, y: 204, w: 24, h: 112, color: "#38e8ff" }
      ],
      lasers: [],
      portals: [],
      cores: [{ id: "c1", x: 435, y: 105 }],
      boosts: []
    },
    {
      id: "lv12",
      name: "第 12 关 · 时空疾行",
      tags: ["加速带", "能量核心"],
      parGhosts: 1,
      maxGhosts: 2,
      objective: "新机制【时空加速带】：借力高速冲刺，集齐 3 颗能量核心并开门通关。",
      hint: "残影 1 乘上方加速带（避开脉冲激光）顺路拿上核心并踩板 A；本体拿中路核心后乘下方加速带收尾冲向终点！",
      spawn: { x: 80, y: 420 },
      goal: { x: 760, y: 420, r: 22 },
      walls: withOuter([
        { x: 220, y: 175, w: 400, h: 24 },
        { x: 620, y: 199, w: 24, h: 150 },
        { x: 620, y: 450, w: 24, h: 46 }
      ]),
      plates: [{ id: "A", x: 740, y: 100, r: 24, color: "#ffbe4f" }],
      doors: [{ id: "d1", need: ["A"], x: 620, y: 349, w: 24, h: 101, color: "#ffbe4f" }],
      lasers: [
        { id: "l1", x1: 340, y1: 24, x2: 340, y2: 175, cycle: 3.0, onDuration: 1.3, phase: 0 }
      ],
      portals: [],
      cores: [
        { id: "c1", x: 470, y: 92 },
        { id: "c2", x: 430, y: 275 },
        { id: "c3", x: 410, y: 420 }
      ],
      boosts: [
        { x: 200, y: 56, w: 460, h: 72, vx: 230, vy: 0 },
        { x: 220, y: 384, w: 360, h: 72, vx: 220, vy: 0 }
      ]
    },
    {
      id: "lv13",
      name: "第 13 关 · 逆流护盾",
      tags: ["加速带", "残影护盾", "传送门"],
      parGhosts: 2,
      maxGhosts: 3,
      objective: "在中央加速走廊中用残影挡住垂直激光，同时派残影折跃进密室开门。",
      hint: "残影 1 进左上紫色传送门去底部密室踩板 A；残影 2 贴近垂直激光左侧上方用护盾挡光；本体借加速带一飞冲天！",
      spawn: { x: 85, y: 260 },
      goal: { x: 755, y: 260, r: 22 },
      walls: withOuter([
        { x: 250, y: 24, w: 24, h: 180 },
        { x: 250, y: 316, w: 24, h: 180 },
        { x: 580, y: 24, w: 24, h: 180 },
        { x: 580, y: 316, w: 24, h: 180 },
        { x: 330, y: 350, w: 250, h: 24 },
        { x: 330, y: 350, w: 24, h: 146 }
      ]),
      plates: [{ id: "A", x: 515, y: 435, r: 23, color: "#ffbe4f" }],
      doors: [{ id: "d1", need: ["A"], x: 580, y: 204, w: 24, h: 112, color: "#ffbe4f" }],
      lasers: [{ id: "l1", x1: 420, y1: 24, x2: 420, y2: 350 }],
      portals: [
        { id: "p1", a: { x: 135, y: 95 }, b: { x: 410, y: 435 }, r: 21, color: "#c084fc" }
      ],
      cores: [{ id: "c1", x: 515, y: 95 }],
      boosts: [{ x: 286, y: 224, w: 274, h: 72, vx: 210, vy: 0 }]
    },
    {
      id: "lv14",
      name: "第 14 关 · 量子接力",
      tags: ["双传送门", "延迟压力板", "脉冲激光"],
      parGhosts: 2,
      maxGhosts: 4,
      objective: "利用双传送门链分别占据两间密室压力板，本体穿越交替脉冲走廊。",
      hint: "残影 1 进紫门占住左密室板 A；残影 2 经紫门再进粉门占住右密室板 B；本体把握交替脉冲激光节奏收齐 2 颗核心过关！",
      spawn: { x: 85, y: 420 },
      goal: { x: 755, y: 420, r: 22 },
      walls: withOuter([
        { x: 24, y: 220, w: 250, h: 24 },
        { x: 274, y: 24, w: 24, h: 220 },
        { x: 540, y: 24, w: 24, h: 220 },
        { x: 540, y: 220, w: 276, h: 24 },
        { x: 610, y: 244, w: 24, h: 110 },
        { x: 610, y: 456, w: 24, h: 40 }
      ]),
      plates: [
        { id: "A", x: 155, y: 165, r: 23, color: "#ffbe4f", holdTime: 3.5 },
        { id: "B", x: 735, y: 125, r: 23, color: "#38e8ff", holdTime: 2.5 }
      ],
      doors: [{ id: "d1", need: ["A", "B"], x: 610, y: 354, w: 24, h: 102, color: "#38e8ff" }],
      lasers: [
        { id: "l1", x1: 360, y1: 244, x2: 360, y2: 496, cycle: 3.2, onDuration: 1.45, phase: 0 },
        { id: "l2", x1: 485, y1: 244, x2: 485, y2: 496, cycle: 3.2, onDuration: 1.45, phase: 1.6 }
      ],
      portals: [
        { id: "p1", a: { x: 120, y: 300 }, b: { x: 100, y: 95 }, r: 21, color: "#c084fc" },
        { id: "p2", a: { x: 215, y: 95 }, b: { x: 625, y: 105 }, r: 21, color: "#f472b6" }
      ],
      cores: [
        { id: "c1", x: 422, y: 305 },
        { id: "c2", x: 422, y: 430 }
      ],
      boosts: []
    },
    {
      id: "lv15",
      name: "第 15 关 · 永劫回廊",
      tags: ["终极试炼", "全机制"],
      parGhosts: 3,
      maxGhosts: 4,
      objective: "融合加速带、延迟板、双脉冲激光、断电开关与传送门的终极协奏。",
      hint: "残影 1 踩金板 A 切断下路激光；残影 2 经传送门取上核心并踩板 B；残影 3 借加速带取下核心并踩板 C；本体冲过终点门！",
      spawn: { x: 80, y: 425 },
      goal: { x: 760, y: 95, r: 22 },
      walls: withOuter([
        { x: 230, y: 24, w: 24, h: 296 },
        { x: 254, y: 240, w: 260, h: 24 },
        { x: 590, y: 24, w: 24, h: 160 },
        { x: 590, y: 290, w: 24, h: 206 }
      ]),
      plates: [
        { id: "A", x: 125, y: 95, r: 23, color: "#ffbe4f", holdTime: 2.0 },
        { id: "B", x: 510, y: 100, r: 23, color: "#38e8ff" },
        { id: "C", x: 455, y: 320, r: 23, color: "#4ade80", holdTime: 2.5 }
      ],
      doors: [
        { id: "d1", need: ["B", "C"], x: 590, y: 184, w: 24, h: 106, color: "#4ade80" }
      ],
      lasers: [
        { id: "l1", x1: 242, y1: 320, x2: 242, y2: 496, disableBy: ["A"] },
        { id: "l2", x1: 395, y1: 264, x2: 395, y2: 496, cycle: 3.0, onDuration: 1.35, phase: 0 },
        { id: "l3", x1: 435, y1: 24, x2: 435, y2: 240, cycle: 3.0, onDuration: 1.35, phase: 1.5 }
      ],
      portals: [
        { id: "p1", a: { x: 125, y: 250 }, b: { x: 335, y: 115 }, r: 21, color: "#c084fc" }
      ],
      cores: [
        { id: "c1", x: 435, y: 175 },
        { id: "c2", x: 535, y: 320 }
      ],
      boosts: [
        { x: 280, y: 392, w: 260, h: 66, vx: 210, vy: 0 }
      ]
    }
  ];
})(window);
