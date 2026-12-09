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

  NS.WORLD = { W, H, LOOP_DURATION: 10.0, PLAYER_R: 14, PLAYER_SPEED: 240, GHOST_SHIELD_R: 24 };

  NS.LEVELS = [
    {
      id: "lv1",
      name: "第 1 关 · 初遇残影",
      tags: ["压力板", "基础协作"],
      parGhosts: 1,
      maxGhosts: 2,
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
      cores: []
    },
    {
      id: "lv2",
      name: "第 2 关 · 以身挡光",
      tags: ["残影护盾", "激光"],
      parGhosts: 1,
      maxGhosts: 2,
      hint: "红色激光会重置本体，但时间残影拥有青色护盾可挡住激光！贴近激光上方安全位置按 Space 留下残影挡光，再绕去终点。",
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
      cores: []
    },
    {
      id: "lv3",
      name: "第 3 关 · 双门接力",
      tags: ["双门接力", "压力板"],
      parGhosts: 2,
      maxGhosts: 3,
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
      cores: []
    },
    {
      id: "lv4",
      name: "第 4 关 · 同频共振",
      tags: ["同步联动", "双压力板"],
      parGhosts: 2,
      maxGhosts: 3,
      hint: "终点大门需要 A、B 两块压力板同时被踩住才会开启。派 2 个残影分别占住上下两板，本体从中间直通终点。",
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
      cores: []
    },
    {
      id: "lv5",
      name: "第 5 关 · 双翼采集",
      tags: ["能量核心", "分头行动"],
      parGhosts: 1,
      maxGhosts: 2,
      hint: "新机制【能量核心】：需集齐全部核心才能解锁终点（残影也能代你拾取！）。让残影走上路拿核心并踩板 A，本体走下路拿另一颗核心冲门。",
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
      ]
    },
    {
      id: "lv6",
      name: "第 6 关 · 脉冲防线",
      tags: ["脉冲激光", "能量核心"],
      parGhosts: 1,
      maxGhosts: 3,
      hint: "新机制【脉冲激光】：周期性启停，发射前会有虚线预警。看准间隙穿行：残影去上方踩板 A，本体取下方核心后穿过开启的大门。",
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
      cores: [{ id: "c1", x: 430, y: 425 }]
    },
    {
      id: "lv7",
      name: "第 7 关 · 折跃回廊",
      tags: ["传送门", "空间折叠"],
      parGhosts: 1,
      maxGhosts: 3,
      hint: "新机制【成对传送门】：踏入紫色传送门即可瞬移进封闭密室。派残影折跃进密室踩板 A，本体绕中路取核心直奔终点！",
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
      cores: [{ id: "c1", x: 390, y: 95 }]
    },
    {
      id: "lv8",
      name: "第 8 关 · 断电协议",
      tags: ["激光开关", "脉冲激光"],
      parGhosts: 2,
      maxGhosts: 3,
      hint: "新机制【激光开关】：踩住金板 A 可切断首道激光电源！残影 1 断电，残影 2 踩下中下青板 B 开终点门，本体避开脉冲光束取核心过关。",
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
      cores: [{ id: "c1", x: 495, y: 95 }]
    },
    {
      id: "lv9",
      name: "第 9 关 · 三重协奏",
      tags: ["残影护盾", "多影协作"],
      parGhosts: 3,
      maxGhosts: 4,
      hint: "残影 1 踩左上金板 A 开首门；残影 2 穿门后贴近激光下方用护盾挡光；残影 3 踩中下青板 B 开终点门；本体一鼓作气通关！",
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
      cores: []
    },
    {
      id: "lv10",
      name: "第 10 关 · 时空终章",
      tags: ["终极挑战", "全机制融合"],
      parGhosts: 3,
      maxGhosts: 4,
      hint: "残影 1 踩金板 A 切断下路激光；残影 2 进传送门取上核心并踩青板 B；残影 3 穿下路踩绿板 C 开终点门；本体取下核心冲向终局！",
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
      ]
    }
  ];
})(window);
