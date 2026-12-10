(function (global) {
  "use strict";

  const NS = (global.ShadowCoop = global.ShadowCoop || {});

  let audioCtx = null;
  let muted = false;

  function ensureCtx() {
    if (!audioCtx) {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function tone(freq, duration, opts) {
    if (muted) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    const o = opts || {};
    const now = ctx.currentTime + (o.delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (o.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.endFreq), now + duration);
    }
    const vol = o.gain != null ? o.gain : 0.07;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  NS.Audio = {
    setMuted(val) {
      muted = !!val;
    },
    isMuted() {
      return muted;
    },
    playGhostSpawn() {
      tone(392, 0.14, { type: "triangle", endFreq: 587, gain: 0.08 });
      tone(587, 0.18, { type: "sine", endFreq: 784, gain: 0.06, delay: 0.06 });
    },
    playUndo() {
      tone(440, 0.12, { type: "triangle", endFreq: 260, gain: 0.07 });
    },
    playClear() {
      tone(340, 0.14, { type: "sine", endFreq: 180, gain: 0.07 });
      tone(240, 0.16, { type: "triangle", endFreq: 140, gain: 0.05, delay: 0.05 });
    },
    playPlateOn() {
      tone(520, 0.09, { type: "sine", endFreq: 660, gain: 0.055 });
    },
    playPlateOff() {
      tone(420, 0.08, { type: "sine", endFreq: 310, gain: 0.035 });
    },
    playDoorOpen() {
      tone(587, 0.15, { type: "triangle", endFreq: 880, gain: 0.075 });
      tone(880, 0.16, { type: "sine", gain: 0.045, delay: 0.07 });
    },
    playCorePickup() {
      tone(659, 0.11, { type: "sine", gain: 0.07 });
      tone(987, 0.16, { type: "triangle", gain: 0.07, delay: 0.06 });
    },
    playPortal() {
      tone(300, 0.2, { type: "sine", endFreq: 960, gain: 0.07 });
      tone(620, 0.18, { type: "triangle", endFreq: 420, gain: 0.05, delay: 0.05 });
    },
    playBoost() {
      tone(420, 0.1, { type: "sine", endFreq: 720, gain: 0.04 });
    },
    playClick() {
      tone(540, 0.05, { type: "triangle", gain: 0.04 });
    },
    playLaserHit() {
      tone(190, 0.24, { type: "sawtooth", endFreq: 75, gain: 0.09 });
      tone(120, 0.2, { type: "square", endFreq: 55, gain: 0.05, delay: 0.03 });
    },
    playTick(urgent) {
      tone(urgent ? 880 : 660, 0.045, { type: "sine", gain: urgent ? 0.05 : 0.03 });
    },
    playWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        tone(n, i === notes.length - 1 ? 0.34 : 0.14, {
          type: "triangle",
          gain: 0.085,
          delay: i * 0.09
        });
      });
    }
  };
})(window);
