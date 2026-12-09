(function (global) {
  "use strict";

  const NS = (global.ShadowCoop = global.ShadowCoop || {});

  const GHOST_COLORS = ["#38e8ff", "#60a5fa", "#2dd4bf", "#a78bfa"];

  // Ambient dust motes generated once
  const ambientMotes = [];
  for (let i = 0; i < 28; i++) {
    ambientMotes.push({
      x: Math.random() * 840,
      y: Math.random() * 520,
      r: 0.9 + Math.random() * 1.5,
      vx: (Math.random() - 0.5) * 10,
      vy: -4 - Math.random() * 10,
      alpha: 0.12 + Math.random() * 0.22
    });
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  NS.Renderer = {
    updateAmbient(dt, W, H) {
      for (const m of ambientMotes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < 10) { m.y = H - 10; m.x = Math.random() * W; }
        if (m.x < 10) m.x = W - 10;
        if (m.x > W - 10) m.x = 10;
      }
    },

    draw(ctx, state) {
      const { W, H, PLAYER_R, GHOST_SHIELD_R, LOOP_DURATION } = NS.WORLD;
      const lv = state.level;
      const now = performance.now() * 0.001;

      ctx.save();

      // Screen shake
      if (state.shake > 0.01) {
        const mag = state.shake * 8;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Deep cyber background
      const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.45, 40, W * 0.5, H * 0.5, W * 0.65);
      bgGrad.addColorStop(0, "#0e1729");
      bgGrad.addColorStop(1, "#070b14");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Grid
      ctx.strokeStyle = "rgba(56, 232, 255, 0.045)";
      ctx.lineWidth = 1;
      for (let x = 24; x < W; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 24; y < H; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

      // Ambient motes
      for (const m of ambientMotes) {
        ctx.fillStyle = `rgba(120, 220, 255, ${m.alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 1. Energy Wires (Plate -> Door, Plate -> Switchable Laser)
      const dashOffset = -(now * 36);
      for (const d of lv.doors) {
        const open = d.need.every((id) => state.plateStates[id]);
        for (const pid of d.need) {
          const p = lv.plates.find((pl) => pl.id === pid);
          if (!p) continue;
          const active = !!state.plateStates[pid];
          ctx.save();
          ctx.strokeStyle = active ? (open ? d.color : p.color) : "rgba(142, 164, 200, 0.2)";
          ctx.lineWidth = active ? 2.5 : 1.5;
          ctx.setLineDash([7, 7]);
          ctx.lineDashOffset = active ? dashOffset : 0;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(d.x + d.w / 2, d.y + d.h / 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      for (const l of lv.lasers) {
        if (!l.disableBy || !l.disableBy.length) continue;
        for (const pid of l.disableBy) {
          const p = lv.plates.find((pl) => pl.id === pid);
          if (!p) continue;
          const active = !!state.plateStates[pid];
          ctx.save();
          ctx.strokeStyle = active ? p.color : "rgba(255, 77, 109, 0.22)";
          ctx.lineWidth = active ? 2.5 : 1.5;
          ctx.setLineDash([5, 6]);
          ctx.lineDashOffset = active ? dashOffset : 0;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(l.x1, l.y1);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Portal subtle link
      for (const pt of lv.portals || []) {
        ctx.save();
        ctx.strokeStyle = "rgba(192, 132, 252, 0.16)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 8]);
        ctx.lineDashOffset = dashOffset * 0.6;
        ctx.beginPath();
        ctx.moveTo(pt.a.x, pt.a.y);
        ctx.lineTo(pt.b.x, pt.b.y);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Walls
      for (const w of lv.walls) {
        ctx.save();
        ctx.fillStyle = "#162238";
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeStyle = "#2b426d";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);
        // Subtle top bevel highlight
        ctx.fillStyle = "rgba(130, 185, 255, 0.08)";
        ctx.fillRect(w.x + 1, w.y + 1, w.w - 2, Math.min(4, w.h - 2));
        ctx.restore();
      }

      // 3. Portals
      for (const pt of lv.portals || []) {
        const col = pt.color || "#c084fc";
        [pt.a, pt.b].forEach((end, idx) => {
          ctx.save();
          const pulse = 1 + Math.sin(now * 4 + idx * Math.PI) * 0.07;
          const grad = ctx.createRadialGradient(end.x, end.y, 2, end.x, end.y, pt.r * 1.2);
          grad.addColorStop(0, "rgba(233, 213, 255, 0.55)");
          grad.addColorStop(0.55, "rgba(192, 132, 252, 0.25)");
          grad.addColorStop(1, "rgba(192, 132, 252, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(end.x, end.y, pt.r * 1.25, 0, Math.PI * 2);
          ctx.fill();

          ctx.translate(end.x, end.y);
          ctx.rotate(now * (idx === 0 ? 1.8 : -1.8));
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.arc(0, 0, pt.r * pulse, 0, Math.PI * 2);
          ctx.stroke();

          ctx.rotate(-now * (idx === 0 ? 3.2 : -3.2));
          ctx.setLineDash([4, 5]);
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = "#f3e8ff";
          ctx.beginPath();
          ctx.arc(0, 0, pt.r * 0.56, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        });
      }

      // 4. Pressure Plates
      for (const p of lv.plates) {
        const active = !!state.plateStates[p.id];
        ctx.save();
        if (active) {
          const ripple = (now * 1.6) % 1;
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = (1 - ripple) * 0.5;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r + ripple * 14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = active ? p.color : "rgba(255, 255, 255, 0.05)";
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = p.color;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r - 6, 0, Math.PI * 2);
        ctx.strokeStyle = active ? "rgba(8, 16, 28, 0.35)" : "rgba(255, 255, 255, 0.12)";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = active ? "#07111e" : p.color;
        ctx.font = "bold 13px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.id, p.x, p.y + 0.5);
        ctx.restore();
      }

      // 5. Doors
      for (const d of lv.doors) {
        const activeCount = d.need.filter((id) => state.plateStates[id]).length;
        const open = activeCount === d.need.length;
        ctx.save();
        if (open) {
          ctx.strokeStyle = d.color;
          ctx.globalAlpha = 0.38;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.strokeRect(d.x + 1, d.y + 1, d.w - 2, d.h - 2);
        } else {
          ctx.shadowColor = d.color;
          ctx.shadowBlur = 10;
          ctx.fillStyle = d.color;
          ctx.globalAlpha = 0.85;
          drawRoundedRect(ctx, d.x, d.y, d.w, d.h, 4);
          ctx.fill();
          ctx.shadowBlur = 0;

          // Subtle energy stripes
          ctx.save();
          ctx.beginPath();
          ctx.rect(d.x, d.y, d.w, d.h);
          ctx.clip();
          ctx.strokeStyle = "rgba(8, 14, 26, 0.32)";
          ctx.lineWidth = 4;
          for (let offset = -d.h; offset < d.w + d.h; offset += 14) {
            ctx.beginPath();
            ctx.moveTo(d.x + offset, d.y);
            ctx.lineTo(d.x + offset - d.h, d.y + d.h);
            ctx.stroke();
          }
          ctx.restore();

          // Requirement pips when multi-plate
          if (d.need.length > 1) {
            const cx = d.x + d.w / 2;
            const cy = d.y + d.h / 2;
            const spacing = 12;
            const startY = cy - ((d.need.length - 1) * spacing) / 2;
            d.need.forEach((pid, i) => {
              const lit = !!state.plateStates[pid];
              ctx.beginPath();
              ctx.arc(cx, startY + i * spacing, 3.8, 0, Math.PI * 2);
              ctx.fillStyle = lit ? "#ffffff" : "rgba(8, 16, 28, 0.7)";
              ctx.fill();
              ctx.strokeStyle = "#08101c";
              ctx.lineWidth = 1;
              ctx.stroke();
            });
          }
        }
        ctx.restore();
      }

      // 6. Energy Cores
      const cores = lv.cores || [];
      const collectedMap = state.collectedCores || {};
      let collectedCount = 0;
      for (const c of cores) {
        const got = !!collectedMap[c.id];
        if (got) collectedCount++;
        ctx.save();
        ctx.translate(c.x, c.y);
        if (got) {
          ctx.strokeStyle = "rgba(74, 222, 128, 0.35)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const bob = Math.sin(now * 4 + c.x) * 2.5;
          ctx.translate(0, bob);
          ctx.shadowColor = "#38e8ff";
          ctx.shadowBlur = 14;
          ctx.rotate(now * 1.4);
          ctx.fillStyle = "#38e8ff";
          ctx.beginPath();
          ctx.moveTo(0, -12);
          ctx.lineTo(10, 0);
          ctx.lineTo(0, 12);
          ctx.lineTo(-10, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#e0fcff";
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(5, 0);
          ctx.lineTo(0, 6);
          ctx.lineTo(-5, 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 7. Goal
      const goalUnlocked = cores.length === 0 || collectedCount === cores.length;
      const pulse = 1 + Math.sin(now * 5.2) * 0.08;
      ctx.save();
      if (goalUnlocked) {
        const gGrad = ctx.createRadialGradient(lv.goal.x, lv.goal.y, 2, lv.goal.x, lv.goal.y, lv.goal.r * 1.5);
        gGrad.addColorStop(0, "rgba(74, 222, 128, 0.45)");
        gGrad.addColorStop(1, "rgba(74, 222, 128, 0)");
        ctx.fillStyle = gGrad;
        ctx.beginPath();
        ctx.arc(lv.goal.x, lv.goal.y, lv.goal.r * 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(lv.goal.x, lv.goal.y, lv.goal.r * pulse, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(74, 222, 128, 0.2)";
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#4ade80";
        ctx.stroke();

        ctx.translate(lv.goal.x, lv.goal.y);
        ctx.rotate(now * 1.2);
        ctx.strokeStyle = "rgba(187, 247, 208, 0.65)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, lv.goal.r + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.rotate(-now * 1.2);

        ctx.fillStyle = "#86efac";
        ctx.font = "bold 12px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("终点", 0, 0.5);
      } else {
        ctx.beginPath();
        ctx.arc(lv.goal.x, lv.goal.y, lv.goal.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(148, 163, 184, 0.12)";
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = "#64748b";
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#94a3b8";
        ctx.font = "bold 11px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${collectedCount}/${cores.length}`, lv.goal.x, 0.5 + lv.goal.y);
      }
      ctx.restore();

      // 8. Spawn Marker
      ctx.save();
      ctx.strokeStyle = "rgba(255, 190, 79, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(lv.spawn.x, lv.spawn.y, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 9. Ghosts & Trails
      const blockingSet = state.blockingGhosts || new Set();
      state.ghosts.forEach((track, idx) => {
        const gColor = GHOST_COLORS[idx % GHOST_COLORS.length];
        if (track.length > 1) {
          ctx.save();
          ctx.strokeStyle = gColor;
          ctx.globalAlpha = 0.16;
          ctx.lineWidth = 2;
          ctx.beginPath();
          let started = false;
          for (let i = 0; i < track.length; i += 2) {
            const pt = track[i];
            if (!started || pt.warp) {
              ctx.moveTo(pt.x, pt.y);
              started = true;
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          }
          ctx.stroke();
          ctx.restore();
        }

        const gp = state.ghostPositions[idx];
        if (gp) {
          const isBlocking = blockingSet.has(idx);
          const endT = track[track.length - 1].t;
          const holding = state.timeElapsed >= endT;

          ctx.save();
          // Chrono-Barrier Shield Ring (shows laser-blocking aura!)
          ctx.beginPath();
          ctx.arc(gp.x, gp.y, GHOST_SHIELD_R, 0, Math.PI * 2);
          ctx.strokeStyle = isBlocking ? "#7df9ff" : gColor;
          ctx.globalAlpha = isBlocking ? 0.78 : 0.2;
          ctx.lineWidth = isBlocking ? 2.5 : 1.2;
          if (!isBlocking) ctx.setLineDash([3, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
          if (isBlocking) {
            ctx.fillStyle = "rgba(56, 232, 255, 0.14)";
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          // Ghost body
          ctx.shadowColor = gColor;
          ctx.shadowBlur = isBlocking ? 16 : 8;
          ctx.beginPath();
          ctx.arc(gp.x, gp.y, PLAYER_R, 0, Math.PI * 2);
          ctx.fillStyle = holding ? "rgba(56, 232, 255, 0.34)" : "rgba(56, 232, 255, 0.22)";
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = gColor;
          ctx.stroke();
          ctx.shadowBlur = 0;

          ctx.fillStyle = "#e6fbff";
          ctx.font = "bold 11px -apple-system, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("影" + (idx + 1), gp.x, gp.y + 0.5);
          ctx.restore();
        }
      });

      // 10. Lasers
      for (const info of state.laserStates) {
        const l = info.laser;
        ctx.save();
        if (info.disabled) {
          ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 7]);
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y1);
          ctx.lineTo(l.x2, l.y2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = "#64748b";
          ctx.beginPath();
          ctx.arc(l.x1, l.y1, 6, 0, Math.PI * 2);
          ctx.fill();
        } else if (!info.active) {
          // Pulsing laser OFF / Telegraph warning
          const warn = info.warning;
          ctx.strokeStyle = warn ? "rgba(255, 130, 100, 0.65)" : "rgba(255, 77, 109, 0.18)";
          ctx.lineWidth = warn ? 2.5 : 1.5;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y1);
          ctx.lineTo(l.x2, l.y2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = warn ? "#fb923c" : "#7f1d1d";
          ctx.beginPath();
          ctx.arc(l.x1, l.y1, 6.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Active lethal laser beam
          ctx.strokeStyle = "rgba(255, 77, 109, 0.28)";
          ctx.lineWidth = 12;
          ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(info.endX, info.endY); ctx.stroke();

          ctx.strokeStyle = "#ff4d6d";
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(info.endX, info.endY); ctx.stroke();

          ctx.strokeStyle = "#ffe4e9";
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(info.endX, info.endY); ctx.stroke();

          // Emitter housing
          ctx.fillStyle = "#ff4d6d";
          ctx.beginPath(); ctx.arc(l.x1, l.y1, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fff1f2";
          ctx.beginPath(); ctx.arc(l.x1, l.y1, 2.5, 0, Math.PI * 2); ctx.fill();

          // Impact flare when blocked by ghost
          if (info.blocked) {
            ctx.fillStyle = "#7df9ff";
            ctx.shadowColor = "#38e8ff";
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(info.endX, info.endY, 5.5 + Math.sin(now * 30) * 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // 11. Player motion trail
      if (state.playerTrail && state.playerTrail.length > 1) {
        for (let i = 0; i < state.playerTrail.length; i++) {
          const tp = state.playerTrail[i];
          const frac = (i + 1) / state.playerTrail.length;
          ctx.fillStyle = `rgba(255, 190, 79, ${frac * 0.22})`;
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, PLAYER_R * (0.4 + frac * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 12. Player
      const remainRatio = Math.max(0, 1 - state.timeElapsed / LOOP_DURATION);
      const urgent = LOOP_DURATION - state.timeElapsed <= 2.5;
      ctx.save();
      // Countdown ring around player
      ctx.beginPath();
      ctx.arc(
        state.player.x,
        state.player.y,
        PLAYER_R + 5,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * remainRatio
      );
      ctx.strokeStyle = urgent ? "#ff4d6d" : "rgba(255, 224, 130, 0.72)";
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.shadowColor = "#ffbe4f";
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(state.player.x, state.player.y, PLAYER_R, 0, Math.PI * 2);
      ctx.fillStyle = "#ffbe4f";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#fff8e1";
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Subtle directional eye/dot
      if (state.facing && (state.facing.x !== 0 || state.facing.y !== 0)) {
        ctx.fillStyle = "#2b1900";
        ctx.beginPath();
        ctx.arc(
          state.player.x + state.facing.x * 6,
          state.player.y + state.facing.y * 6,
          2.6,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();

      // 13. Rewind Shockwave
      if (state.rewindWave && state.rewindWave.alpha > 0.01) {
        ctx.save();
        ctx.strokeStyle = state.rewindWave.color || "#38e8ff";
        ctx.globalAlpha = state.rewindWave.alpha;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(state.rewindWave.x, state.rewindWave.y, state.rewindWave.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 14. Particles
      for (const pt of state.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pt.life * 1.8));
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size || 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 15. Virtual Analog Joystick (Touch)
      if (state.joystick && state.joystick.active) {
        const j = state.joystick;
        ctx.save();
        ctx.strokeStyle = "rgba(56, 232, 255, 0.45)";
        ctx.fillStyle = "rgba(18, 26, 43, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(j.originX, j.originY, j.maxR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "rgba(56, 232, 255, 0.78)";
        ctx.beginPath();
        ctx.arc(j.knobX, j.knobY, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 16. Floating Toast Banner inside Canvas
      if (state.toast && state.toast.alpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, state.toast.alpha);
        ctx.font = "600 13px -apple-system, BlinkMacSystemFont, sans-serif";
        const text = state.toast.text;
        const tw = ctx.measureText(text).width + 28;
        const bx = (W - tw) / 2;
        const by = 36;
        ctx.fillStyle = "rgba(10, 16, 28, 0.88)";
        ctx.strokeStyle = state.toast.color || "#38e8ff";
        ctx.lineWidth = 1.5;
        drawRoundedRect(ctx, bx, by, tw, 30, 15);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#eef6ff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, W / 2, by + 15.5);
        ctx.restore();
      }

      // 17. Manual Pause Banner
      if (state.manualPause) {
        ctx.save();
        ctx.fillStyle = "rgba(6, 10, 20, 0.55)";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#38e8ff";
        ctx.font = "700 24px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("已暂停 · 按 P 继续", W / 2, H / 2);
        ctx.restore();
      }

      ctx.restore();
    }
  };
})(window);
