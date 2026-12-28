/* G0585: Cuckoo Bellows — Complete 20-Phase 2D Attic Game */
(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;   // 1280
  const H = canvas.height;  // 720

  // --- DOM Elements ---
  const levelBadge = document.getElementById("level-badge");
  const livesDisplay = document.getElementById("lives-display");
  const leftTempText = document.getElementById("left-temp-text");
  const rightTempText = document.getElementById("right-temp-text");
  const leftTempBar = document.getElementById("left-temp-bar");
  const rightTempBar = document.getElementById("right-temp-bar");
  const leftTargetZone = document.getElementById("left-target-zone");
  const rightTargetZone = document.getElementById("right-target-zone");
  const leftAirText = document.getElementById("left-air-text");
  const rightAirText = document.getElementById("right-air-text");
  const goalLabel = document.getElementById("goal-label");
  const goalBar = document.getElementById("goal-bar");
  const frictionBtn = document.getElementById("friction-btn");
  const muteBtn = document.getElementById("mute-btn");
  const restartBtn = document.getElementById("restart-btn");

  const startOverlay = document.getElementById("start-overlay");
  const winOverlay = document.getElementById("win-overlay");
  const loseOverlay = document.getElementById("lose-overlay");
  const winEyebrow = document.getElementById("win-eyebrow");
  const winTitle = document.getElementById("win-title");
  const winMessage = document.getElementById("win-message");
  const nextLevelBtn = document.getElementById("next-level-btn");
  const loseTitle = document.getElementById("lose-title");
  const loseMessage = document.getElementById("lose-message");

  document.getElementById("start-lvl1-btn").addEventListener("click", () => startLevel(1));
  document.getElementById("start-lvl2-btn").addEventListener("click", () => startLevel(2));
  document.getElementById("win-restart-btn").addEventListener("click", () => startLevel(state.level));
  document.getElementById("lose-restart-btn").addEventListener("click", () => startLevel(state.level));
  document.getElementById("lose-menu-btn").addEventListener("click", showMenu);
  nextLevelBtn.addEventListener("click", () => {
    if (state.level === 1) startLevel(2);
    else startLevel(1);
  });
  frictionBtn.addEventListener("click", () => {
    if (state.mode === "playing") toggleFriction();
  });
  restartBtn.addEventListener("click", () => {
    if (state.mode !== "menu") startLevel(state.level);
  });
  muteBtn.addEventListener("click", toggleMute);

  // --- Phase 19: Synthesized Web Audio SFX ---
  const audio = {
    ctx: null,
    muted: false,
    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },
    playBellows(side) {
      const ac = this.ensure();
      if (!ac) return;
      const dur = 0.16;
      const bufferSize = Math.floor(ac.sampleRate * dur);
      const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = ac.createBufferSource();
      noise.buffer = buffer;

      const filter = ac.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(side === "left" ? 360 : 440, ac.currentTime);
      filter.frequency.exponentialRampToValueAtTime(980, ac.currentTime + dur);
      filter.Q.value = 1.6;

      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.001, ac.currentTime);
      gain.gain.linearRampToValueAtTime(0.18, ac.currentTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);

      noise.connect(filter).connect(gain).connect(ac.destination);
      noise.start();
    },
    playTick(high) {
      const ac = this.ensure();
      if (!ac) return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(high ? 620 : 480, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(140, ac.currentTime + 0.035);
      gain.gain.setValueAtTime(0.035, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.04);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + 0.045);
    },
    playFriction(isZero) {
      const ac = this.ensure();
      if (!ac) return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = isZero ? "sine" : "square";
      osc.frequency.setValueAtTime(isZero ? 520 : 280, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(isZero ? 940 : 180, ac.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.16);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + 0.17);
    },
    playHit() {
      const ac = this.ensure();
      if (!ac) return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(170, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(55, ac.currentTime + 0.22);
      gain.gain.setValueAtTime(0.22, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.24);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + 0.25);
    },
    playAlarm() {
      const ac = this.ensure();
      if (!ac) return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(760, ac.currentTime);
      osc.frequency.setValueAtTime(600, ac.currentTime + 0.08);
      gain.gain.setValueAtTime(0.07, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.16);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + 0.17);
    },
    playWin() {
      const ac = this.ensure();
      if (!ac) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = "triangle";
        const t = ac.currentTime + i * 0.1;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain).connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    },
    playLose() {
      const ac = this.ensure();
      if (!ac) return;
      const notes = [330, 277, 220, 147];
      notes.forEach((freq, i) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = "sawtooth";
        const t = ac.currentTime + i * 0.12;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(gain).connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }
  };

  function toggleMute() {
    audio.muted = !audio.muted;
    muteBtn.textContent = audio.muted ? "🔇" : "🔊";
  }

  // --- Level Configs (Phases 16 & 17) ---
  const LEVELS = {
    1: {
      name: "Tutorial Attic",
      targetMin: 60,
      targetMax: 88,
      holdGoal: 4.5,
      coolRate: 3.4,
      heatPerAir: 0.42,
      overheatLimit: 100,
      overheatGrace: 2.6,
      pendulumSpeed: 1.55,
      hasWeights: false,
      weights: []
    },
    2: {
      name: "Clockwork Chaos",
      targetMin: 66,
      targetMax: 87,
      holdGoal: 7.0,
      coolRate: 5.4,
      heatPerAir: 0.47,
      overheatLimit: 100,
      overheatGrace: 1.7,
      pendulumSpeed: 2.15,
      hasWeights: true,
      weights: [
        // Unsynchronized periods & phase offsets
        { anchorX: 350, minY: 165, maxY: 545, swayAmp: 26, speed: 1.65, phase: 0.0, radius: 28, color: "#505359" },
        { anchorX: 640, minY: 155, maxY: 530, swayAmp: 46, speed: 2.25, phase: 1.9, radius: 31, color: "#4a3f3a" },
        { anchorX: 930, minY: 165, maxY: 545, swayAmp: 28, speed: 1.38, phase: 3.7, radius: 28, color: "#524c48" }
      ]
    }
  };

  // --- World Layout Constants ---
  const FLOOR_Y = 588;
  const WALL_LEFT = 48;
  const WALL_RIGHT = W - 48;

  // --- Input State ---
  const keys = new Set();
  const mouse = { x: W / 2, y: H / 2, down: false, heldSide: null };

  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
      e.preventDefault();
    }
    const firstPress = !keys.has(code);
    keys.add(code);

    if (code === "KeyM" && firstPress) toggleMute();
    if (code === "KeyR" && firstPress && state.mode !== "menu") {
      startLevel(state.level);
      return;
    }

    if (state.mode !== "playing") return;

    if (firstPress && (code === "KeyF" || code === "ShiftLeft" || code === "ShiftRight")) {
      toggleFriction();
    }
    if (firstPress && (code === "KeyQ" || code === "KeyZ")) {
      triggerPump("left");
    }
    if (firstPress && (code === "KeyE" || code === "KeyC")) {
      triggerPump("right");
    }
    if (firstPress && code === "Space") {
      const side = state.player.x < W / 2 ? "left" : "right";
      triggerPump(side);
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (state.mode !== "playing") return;
    const pt = getCanvasCoords(e);
    mouse.x = pt.x;
    mouse.y = pt.y;
    mouse.down = true;
    const hitSide = hitTestBladder(pt.x, pt.y);
    if (hitSide) {
      mouse.heldSide = hitSide;
      triggerPump(hitSide);
    } else if (pt.y > FLOOR_Y - 140) {
      // Friendly click anywhere near left or right side to pump
      const side = pt.x < W / 2 ? "left" : "right";
      mouse.heldSide = side;
      triggerPump(side);
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    const pt = getCanvasCoords(e);
    mouse.x = pt.x;
    mouse.y = pt.y;
  });

  window.addEventListener("pointerup", () => {
    mouse.down = false;
    mouse.heldSide = null;
  });

  // --- Game State ---
  let state = createInitialState(1, "menu");

  function createInitialState(levelNum, mode) {
    const cfg = LEVELS[levelNum];
    return {
      level: levelNum,
      mode, // "menu" | "playing" | "win" | "lose"
      time: 0,
      frictionMode: "high", // "high" | "zero"
      lives: 3,
      invulnTimer: 0,
      hitstop: 0,
      shake: 0,
      flashAlpha: 0,
      holdProgress: 0,
      alarmCooldown: 0,
      lastPendulumSign: 1,
      player: {
        x: W / 2,
        y: FLOOR_Y,
        vx: 0,
        vy: 0,
        w: 36,
        h: 60,
        facing: 1,
        walkPhase: 0,
        onGround: true,
        pumpAnim: 0
      },
      bladders: {
        left: {
          side: "left",
          x: 472,
          y: FLOOR_Y - 58,
          w: 118,
          h: 82,
          compression: 0, // 0 (open) .. 1 (compressed)
          airflow: 0,     // 0 .. 100
          pulse: 0
        },
        right: {
          side: "right",
          x: 808,
          y: FLOOR_Y - 58,
          w: 118,
          h: 82,
          compression: 0,
          airflow: 0,
          pulse: 0
        }
      },
      hearths: {
        left: {
          side: "left",
          x: 138,
          y: FLOOR_Y - 95,
          temp: 32,
          overheatTimer: 0,
          inZone: false,
          glow: 0
        },
        right: {
          side: "right",
          x: W - 138,
          y: FLOOR_Y - 95,
          temp: 28,
          overheatTimer: 0,
          inZone: false,
          glow: 0
        }
      },
      weights: cfg.weights.map((w) => ({
        ...w,
        x: w.anchorX,
        y: w.minY
      })),
      airPuffs: [],
      particles: [],
      floatingTexts: [],
      dustMotes: Array.from({ length: 28 }, () => ({
        x: Math.random() * W,
        y: Math.random() * (FLOOR_Y - 40),
        r: 1 + Math.random() * 2.2,
        speed: 8 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2
      })),
      gears: [
        { x: 255, y: 215, r: 58, teeth: 12, speed: 0.35, angle: 0 },
        { x: 332, y: 268, r: 34, teeth: 8, speed: -0.6, angle: 0.2 },
        { x: 1020, y: 205, r: 64, teeth: 14, speed: -0.28, angle: 0.4 },
        { x: 942, y: 274, r: 36, teeth: 9, speed: 0.52, angle: 0 }
      ]
    };
  }

  function showMenu() {
    state.mode = "menu";
    startOverlay.classList.add("visible");
    winOverlay.classList.remove("visible");
    loseOverlay.classList.remove("visible");
  }

  function startLevel(levelNum) {
    state = createInitialState(levelNum, "playing");
    startOverlay.classList.remove("visible");
    winOverlay.classList.remove("visible");
    loseOverlay.classList.remove("visible");
    audio.ensure();
    syncHUD();
    updateTargetZones();
  }

  function updateTargetZones() {
    const cfg = LEVELS[state.level];
    const leftPct = cfg.targetMin;
    const widthPct = cfg.targetMax - cfg.targetMin;
    leftTargetZone.style.left = leftPct + "%";
    leftTargetZone.style.width = widthPct + "%";
    rightTargetZone.style.left = leftPct + "%";
    rightTargetZone.style.width = widthPct + "%";
    levelBadge.textContent = `LVL ${state.level}`;
  }

  function toggleFriction() {
    state.frictionMode = state.frictionMode === "high" ? "zero" : "high";
    const isZero = state.frictionMode === "zero";
    audio.playFriction(isZero);
    spawnFloatingText(
      W / 2,
      FLOOR_Y - 165,
      isZero ? "ZERO FRICTION — SLIDE!" : "HIGH FRICTION — GRIP!",
      isZero ? "#7ee0ff" : "#ffcf70"
    );
    syncHUD();
  }

  function hitTestBladder(px, py) {
    for (const side of ["left", "right"]) {
      const b = state.bladders[side];
      if (
        px >= b.x - b.w * 0.65 &&
        px <= b.x + b.w * 0.65 &&
        py >= b.y - b.h * 0.9 &&
        py <= b.y + b.h * 0.7
      ) {
        return side;
      }
    }
    return null;
  }

  // --- Phase 5 & 6: Compression Mechanism & Airflow to Hearths ---
  function triggerPump(side) {
    const b = state.bladders[side];
    b.compression = Math.min(1, b.compression + 0.85);
    b.airflow = Math.min(100, b.airflow + 46);
    b.pulse = 1;
    state.player.pumpAnim = 0.2;
    audio.playBellows(side);

    // Spawn traveling air puffs along the brass pipe
    for (let i = 0; i < 4; i++) {
      state.airPuffs.push({
        side,
        t: i * -0.07,
        speed: 1.55 + Math.random() * 0.35,
        size: 8 + Math.random() * 7
      });
    }

    // Immediate small burst of particles near nozzle
    const nozzleX = side === "left" ? b.x - b.w * 0.58 : b.x + b.w * 0.58;
    for (let i = 0; i < 6; i++) {
      state.particles.push({
        x: nozzleX,
        y: b.y + (Math.random() - 0.5) * 14,
        vx: (side === "left" ? -1 : 1) * (60 + Math.random() * 90),
        vy: (Math.random() - 0.5) * 50,
        life: 0.28 + Math.random() * 0.2,
        maxLife: 0.48,
        size: 4 + Math.random() * 5,
        color: "#cdeeff"
      });
    }
  }

  function spawnFloatingText(x, y, text, color) {
    state.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.15,
      maxLife: 1.15
    });
  }

  function spawnParticles(x, y, color, count, speed = 100) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 25 + Math.random() * speed;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 25,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 3 + Math.random() * 4,
        color
      });
    }
  }

  // --- Win / Lose Handlers (Phase 18) ---
  function endWin() {
    state.mode = "win";
    audio.playWin();
    winEyebrow.textContent = `LEVEL ${state.level} COMPLETE`;
    winTitle.textContent = state.level === 1 ? "Hearths Harmonized!" : "Master Clockmaker!";
    winMessage.textContent =
      state.level === 1
        ? "Tutorial complete! Now face the unsynchronized cuckoo weights in Level 2."
        : "You balanced both forge hearths under relentless cuckoo weight chaos!";
    nextLevelBtn.textContent = state.level === 1 ? "Play Level 2 →" : "Play Again (Lvl 1)";
    winOverlay.classList.add("visible");
  }

  function endLose(title, message) {
    state.mode = "lose";
    audio.playLose();
    loseTitle.textContent = title;
    loseMessage.textContent = message;
    loseOverlay.classList.add("visible");
  }

  // --- Update Loop ---
  function update(dt) {
    state.time += dt;

    // Background gears always turn
    for (const g of state.gears) {
      g.angle += g.speed * dt;
    }

    // Floating dust motes
    for (const m of state.dustMotes) {
      m.y -= m.speed * dt * 0.35;
      m.x += Math.sin(state.time * 0.7 + m.phase) * 10 * dt;
      if (m.y < 30) {
        m.y = FLOOR_Y - 30;
        m.x = Math.random() * W;
      }
    }

    // Pendulum tick sound on zero crossing
    const cfg = LEVELS[state.level];
    const pAngle = Math.sin(state.time * cfg.pendulumSpeed) * 0.42;
    const sign = pAngle >= 0 ? 1 : -1;
    if (sign !== state.lastPendulumSign && state.mode === "playing") {
      state.lastPendulumSign = sign;
      audio.playTick(sign > 0);
    }

    if (state.mode !== "playing") return;

    if (state.hitstop > 0) {
      state.hitstop -= dt;
      return;
    }

    state.shake = Math.max(0, state.shake - dt * 28);
    state.flashAlpha = Math.max(0, state.flashAlpha - dt * 2.5);
    state.invulnTimer = Math.max(0, state.invulnTimer - dt);
    state.alarmCooldown = Math.max(0, state.alarmCooldown - dt);

    // --- Player Movement with High vs Zero Friction (Phases 2, 10, 11, 12) ---
    const p = state.player;
    let moveX = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) moveX -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) moveX += 1;

    const isZero = state.frictionMode === "zero";
    const accel = isZero ? 540 : 2150;
    const drag = isZero ? 0.32 : 8.5;
    const maxSpeed = isZero ? 520 : 340;

    if (moveX !== 0) {
      p.vx += moveX * accel * dt;
      p.facing = moveX;
    } else {
      // Exponential damping for consistent feel across framerates
      p.vx *= Math.exp(-drag * dt);
      if (Math.abs(p.vx) < 4) p.vx = 0;
    }

    if (Math.abs(p.vx) > maxSpeed) p.vx = Math.sign(p.vx) * maxSpeed;

    // Jump with W / Up
    if ((keys.has("KeyW") || keys.has("ArrowUp")) && p.onGround) {
      p.vy = -520;
      p.onGround = false;
      spawnParticles(p.x, p.y, isZero ? "#8ee4ff" : "#caa375", 6, 70);
    }

    // Gravity
    p.vy += 1350 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (p.y >= FLOOR_Y) {
      p.y = FLOOR_Y;
      p.vy = 0;
      p.onGround = true;
    }

    // Walls
    if (p.x < WALL_LEFT + 32) {
      p.x = WALL_LEFT + 32;
      p.vx = isZero ? Math.abs(p.vx) * 0.55 : 0;
    }
    if (p.x > WALL_RIGHT - 32) {
      p.x = WALL_RIGHT - 32;
      p.vx = isZero ? -Math.abs(p.vx) * 0.55 : 0;
    }

    if (Math.abs(p.vx) > 25 && p.onGround) {
      p.walkPhase += dt * (isZero ? 4 : 11);
      if (Math.random() < (isZero ? 0.35 : 0.16)) {
        state.particles.push({
          x: p.x - p.facing * 10,
          y: p.y - 3,
          vx: -p.vx * 0.18 + (Math.random() - 0.5) * 30,
          vy: -10 - Math.random() * 25,
          life: 0.28,
          maxLife: 0.28,
          size: isZero ? 3.5 : 4.5,
          color: isZero ? "rgba(130, 224, 255, 0.8)" : "rgba(210, 170, 120, 0.65)"
        });
      }
    }
    p.pumpAnim = Math.max(0, p.pumpAnim - dt);

    // --- Bladders Spring Back & Continuous Airflow Decay ---
    for (const side of ["left", "right"]) {
      const b = state.bladders[side];
      const holdingKey =
        (side === "left" && (keys.has("KeyQ") || keys.has("KeyZ"))) ||
        (side === "right" && (keys.has("KeyE") || keys.has("KeyC")));
      const holdingMouse = mouse.down && mouse.heldSide === side;

      if (holdingKey || holdingMouse) {
        b.compression = Math.min(1, b.compression + dt * 2.4);
        b.airflow = Math.min(100, b.airflow + dt * 26);
      } else {
        b.compression = Math.max(0, b.compression - dt * 3.8);
      }
      b.airflow = Math.max(0, b.airflow - dt * 52);
      b.pulse = Math.max(0, b.pulse - dt * 4);
    }

    // --- Air Puffs Traveling Through Pipes ---
    for (let i = state.airPuffs.length - 1; i >= 0; i--) {
      const puff = state.airPuffs[i];
      puff.t += puff.speed * dt;
      if (puff.t >= 1) {
        const h = state.hearths[puff.side];
        h.glow = 1;
        spawnParticles(
          h.side === "left" ? h.x + 56 : h.x - 56,
          h.y + 42,
          "#ffb35c",
          4,
          75
        );
        state.airPuffs.splice(i, 1);
      }
    }

    // --- Hearths Temperature Dynamics & Overheating (Phases 3 & 13) ---
    let bothInZone = true;
    for (const side of ["left", "right"]) {
      const h = state.hearths[side];
      const b = state.bladders[side];

      h.temp += b.airflow * cfg.heatPerAir * dt;
      h.temp -= cfg.coolRate * dt;
      h.temp = Math.max(10, Math.min(115, h.temp));
      h.glow = Math.max(0, h.glow - dt * 2.5);

      h.inZone = h.temp >= cfg.targetMin && h.temp <= cfg.targetMax;
      if (!h.inZone) bothInZone = false;

      if (h.temp >= cfg.overheatLimit) {
        h.overheatTimer += dt;
        if (state.alarmCooldown <= 0) {
          audio.playAlarm();
          state.alarmCooldown = 0.35;
        }
        if (Math.random() < 0.6) {
          spawnParticles(h.x, h.y - 30, "#ff4a2e", 2, 110);
        }
        if (h.overheatTimer >= cfg.overheatGrace) {
          endLose(
            "Forge Overheated!",
            `The ${side === "left" ? "Left" : "Right"} Hearth exceeded ${cfg.overheatLimit}% safety limit!`
          );
          return;
        }
      } else {
        h.overheatTimer = Math.max(0, h.overheatTimer - dt * 1.4);
      }

      // Ambient fire embers
      if (Math.random() < h.temp / 150) {
        state.particles.push({
          x: h.x + (Math.random() - 0.5) * 66,
          y: h.y + 38,
          vx: (Math.random() - 0.5) * 35,
          vy: -45 - Math.random() * 80 * (h.temp / 100),
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          size: 2 + Math.random() * 3.5,
          color: h.temp > cfg.targetMax ? "#ff381e" : "#ffae38"
        });
      }
    }

    // --- Hold Progress to Win ---
    if (bothInZone) {
      state.holdProgress = Math.min(cfg.holdGoal, state.holdProgress + dt);
      if (state.holdProgress >= cfg.holdGoal) {
        endWin();
        return;
      }
    } else {
      state.holdProgress = Math.max(0, state.holdProgress - dt * 0.6);
    }

    // --- Unsynchronized Cuckoo Weights & Collisions (Phases 14 & 15) ---
    for (const w of state.weights) {
      const t = state.time * w.speed + w.phase;
      const vert = (Math.sin(t) + 1) * 0.5;
      w.y = w.minY + vert * (w.maxY - w.minY);
      w.x = w.anchorX + Math.sin(t * 0.63 + w.phase) * w.swayAmp;

      if (state.invulnTimer <= 0) {
        // Circle vs player box collision
        const px = p.x;
        const py = p.y - p.h * 0.5;
        const dx = w.x - px;
        const dy = w.y - py;
        const hitRadius = w.radius + 17;
        if (dx * dx + dy * dy < hitRadius * hitRadius) {
          state.lives -= 1;
          state.invulnTimer = 1.4;
          state.hitstop = 0.06;
          state.shake = 12;
          state.flashAlpha = 0.55;
          p.vx = (px < w.x ? -1 : 1) * 340;
          p.vy = -260;
          p.onGround = false;
          audio.playHit();
          spawnParticles(px, py, "#ff5c47", 14, 150);
          spawnFloatingText(px, py - 45, "BONK! -1 ❤", "#ff6854");

          if (state.lives <= 0) {
            endLose(
              "Knocked Out!",
              "The swinging cuckoo weights got the best of the clockmaker apprentice."
            );
            return;
          }
        }
      }
    }

    // --- Particles & Floating Texts ---
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 36 * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    syncHUD();
  }

  function syncHUD() {
    const cfg = LEVELS[state.level];
    const lt = Math.round(state.hearths.left.temp);
    const rt = Math.round(state.hearths.right.temp);

    leftTempText.textContent = `${lt}%`;
    rightTempText.textContent = `${rt}%`;
    leftTempBar.style.width = `${Math.min(100, lt)}%`;
    rightTempBar.style.width = `${Math.min(100, rt)}%`;

    leftTempBar.style.background =
      lt >= cfg.overheatLimit
        ? "#ff2919"
        : state.hearths.left.inZone
          ? "linear-gradient(90deg, #52e07a, #b8ff69)"
          : "linear-gradient(90deg, #ffae36, #ff5d22)";

    rightTempBar.style.background =
      rt >= cfg.overheatLimit
        ? "#ff2919"
        : state.hearths.right.inZone
          ? "linear-gradient(90deg, #52e07a, #b8ff69)"
          : "linear-gradient(90deg, #ffae36, #ff5d22)";

    leftAirText.textContent = Math.round(state.bladders.left.airflow);
    rightAirText.textContent = Math.round(state.bladders.right.airflow);

    const pct = Math.min(100, (state.holdProgress / cfg.holdGoal) * 100);
    goalBar.style.width = `${pct}%`;
    goalLabel.textContent =
      state.hearths.left.inZone && state.hearths.right.inZone
        ? `FORGING... ${Math.round(pct)}%`
        : "HOLD BOTH IN ZONE";

    const isZero = state.frictionMode === "zero";
    frictionBtn.textContent = isZero ? "ZERO FRICTION" : "HIGH FRICTION";
    frictionBtn.className = `hud-btn ${isZero ? "zero" : "high"}`;

    const hearts = livesDisplay.querySelectorAll(".heart");
    hearts.forEach((h, idx) => {
      h.classList.toggle("lost", idx >= state.lives);
    });
  }

  // --- Rendering ---
  function render() {
    ctx.save();
    if (state.shake > 0) {
      ctx.translate(
        (Math.random() - 0.5) * state.shake,
        (Math.random() - 0.5) * state.shake
      );
    }

    drawAtticBackground();
    drawGears();
    drawPendulum();
    drawFloor();
    drawPipes();
    drawHearth(state.hearths.left);
    drawHearth(state.hearths.right);
    drawBellowsFrame();
    drawBladder(state.bladders.left);
    drawBladder(state.bladders.right);
    drawAirPuffs();
    drawWeights();
    drawPlayer();
    drawParticles();
    drawTutorialHints();
    drawFloatingTexts();

    if (state.flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 60, 40, ${state.flashAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }

  function drawAtticBackground() {
    // Warm attic wood-wall gradient
    const bg = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    bg.addColorStop(0, "#1c130e");
    bg.addColorStop(0.5, "#2b1d14");
    bg.addColorStop(1, "#22160f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle vertical wood planks
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, FLOOR_Y);
      ctx.stroke();
    }

    // Arched clockmaker attic window (moonlight)
    ctx.save();
    ctx.translate(W / 2, 235);
    const glow = ctx.createRadialGradient(0, 0, 20, 0, 0, 260);
    glow.addColorStop(0, "rgba(180, 210, 255, 0.2)");
    glow.addColorStop(1, "rgba(180, 210, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 260, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1a2840";
    ctx.beginPath();
    ctx.arc(0, 0, 115, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#5c3f26";
    ctx.lineWidth = 10;
    ctx.stroke();

    // Clock-face mullions
    ctx.strokeStyle = "rgba(212, 164, 74, 0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-115, 0);
    ctx.lineTo(115, 0);
    ctx.moveTo(0, -115);
    ctx.lineTo(0, 115);
    ctx.stroke();
    ctx.restore();

    // Slanted attic rafters
    ctx.strokeStyle = "#3f2918";
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(-20, 175);
    ctx.lineTo(360, -20);
    ctx.moveTo(W + 20, 175);
    ctx.lineTo(W - 360, -20);
    ctx.stroke();

    // Cross beam
    ctx.fillStyle = "#3a2516";
    ctx.fillRect(0, 0, W, 38);
    ctx.fillStyle = "#523620";
    ctx.fillRect(0, 34, W, 6);

    // Side brick walls
    ctx.fillStyle = "#3b2219";
    ctx.fillRect(0, 0, WALL_LEFT, H);
    ctx.fillRect(WALL_RIGHT, 0, W - WALL_RIGHT, H);

    // Dust motes
    for (const m of state.dustMotes) {
      ctx.fillStyle = "rgba(255, 232, 185, 0.25)";
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGears() {
    for (const g of state.gears) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.angle);
      ctx.fillStyle = "#6e5120";
      ctx.strokeStyle = "#9d7632";
      ctx.lineWidth = 3;

      ctx.beginPath();
      for (let i = 0; i < g.teeth; i++) {
        const a1 = (i / g.teeth) * Math.PI * 2;
        const a2 = ((i + 0.35) / g.teeth) * Math.PI * 2;
        const a3 = ((i + 0.55) / g.teeth) * Math.PI * 2;
        const a4 = ((i + 0.9) / g.teeth) * Math.PI * 2;
        ctx.lineTo(Math.cos(a1) * g.r, Math.sin(a1) * g.r);
        ctx.lineTo(Math.cos(a2) * (g.r + 10), Math.sin(a2) * (g.r + 10));
        ctx.lineTo(Math.cos(a3) * (g.r + 10), Math.sin(a3) * (g.r + 10));
        ctx.lineTo(Math.cos(a4) * g.r, Math.sin(a4) * g.r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#261a12";
      ctx.beginPath();
      ctx.arc(0, 0, g.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // --- Phase 9: Pendulum Movement & Animation ---
  function drawPendulum() {
    const cfg = LEVELS[state.level];
    const angle = Math.sin(state.time * cfg.pendulumSpeed) * 0.42;
    ctx.save();
    ctx.translate(W / 2, 36);
    ctx.rotate(angle);

    // Rod
    ctx.fillStyle = "#b88935";
    ctx.fillRect(-5, 0, 10, 390);
    ctx.fillStyle = "#e6be6a";
    ctx.fillRect(-2, 0, 3, 390);

    // Brass bob
    const grad = ctx.createRadialGradient(-12, 385, 8, 0, 395, 48);
    grad.addColorStop(0, "#ffe49e");
    grad.addColorStop(0.55, "#c99438");
    grad.addColorStop(1, "#6b4713");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 395, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#4d310b";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  function drawFloor() {
    const isZero = state.frictionMode === "zero";
    // Floor base
    const fg = ctx.createLinearGradient(0, FLOOR_Y, 0, H);
    if (isZero) {
      fg.addColorStop(0, "#24546b");
      fg.addColorStop(0.25, "#153647");
      fg.addColorStop(1, "#0b1c26");
    } else {
      fg.addColorStop(0, "#5c3b20");
      fg.addColorStop(0.25, "#3e2613");
      fg.addColorStop(1, "#211309");
    }
    ctx.fillStyle = fg;
    ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);

    // Top sheen line
    ctx.fillStyle = isZero ? "#7ee0ff" : "#a8733c";
    ctx.fillRect(0, FLOOR_Y, W, 5);

    if (isZero) {
      // Glossy oil-ice streaks
      ctx.fillStyle = "rgba(155, 232, 255, 0.16)";
      for (let i = 0; i < 6; i++) {
        const sx = ((i * 230 + state.time * 40) % (W + 160)) - 80;
        ctx.fillRect(sx, FLOOR_Y + 14, 90, 4);
      }
    } else {
      // Plank seams
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 2;
      for (let x = 40; x < W; x += 96) {
        ctx.beginPath();
        ctx.moveTo(x, FLOOR_Y);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
    }

    // Room friction label on floor center
    ctx.fillStyle = isZero ? "rgba(155,232,255,0.45)" : "rgba(255,215,150,0.32)";
    ctx.font = "bold 14px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      isZero ? "ZERO-FRICTION OIL FLOOR (PRESS F TO GRIP)" : "HIGH-FRICTION TIMBER FLOOR (PRESS F TO SLIDE)",
      W / 2,
      FLOOR_Y + 46
    );
  }

  function drawPipes() {
    ctx.lineCap = "round";
    for (const side of ["left", "right"]) {
      const b = state.bladders[side];
      const h = state.hearths[side];
      const startX = side === "left" ? b.x - b.w * 0.5 : b.x + b.w * 0.5;
      const startY = b.y + 4;
      const endX = side === "left" ? h.x + 58 : h.x - 58;
      const endY = h.y + 42;

      // Dark outer casing
      ctx.strokeStyle = "#4d3616";
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Brass pipe body
      ctx.strokeStyle = "#b58534";
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Highlight
      ctx.strokeStyle = "#f2d080";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(startX, startY - 4);
      ctx.lineTo(endX, endY - 4);
      ctx.stroke();
    }
  }

  function drawHearth(h) {
    const cfg = LEVELS[state.level];
    const x = h.x;
    const y = h.y;
    const isOver = h.temp >= cfg.overheatLimit;

    // Chimney
    ctx.fillStyle = "#3f2419";
    ctx.fillRect(x - 42, 0, 84, y - 55);

    // Hearth stone arch
    ctx.fillStyle = isOver ? "#611c14" : "#4a2c20";
    ctx.strokeStyle = h.inZone ? "#5be082" : isOver ? "#ff3b24" : "#8c6139";
    ctx.lineWidth = h.inZone || isOver ? 5 : 3;
    ctx.beginPath();
    ctx.roundRect(x - 78, y - 72, 156, 168, [26, 26, 4, 4]);
    ctx.fill();
    ctx.stroke();

    // Inner fire pit
    const fireGrad = ctx.createRadialGradient(x, y + 48, 8, x, y + 25, 76);
    if (isOver) {
      fireGrad.addColorStop(0, "#ffffff");
      fireGrad.addColorStop(0.35, "#ff5024");
      fireGrad.addColorStop(1, "#3d0805");
    } else {
      fireGrad.addColorStop(0, "#fff0a8");
      fireGrad.addColorStop(0.45, "#ff7b24");
      fireGrad.addColorStop(1, "#260f08");
    }
    ctx.fillStyle = fireGrad;
    ctx.beginPath();
    ctx.roundRect(x - 54, y - 34, 108, 128, [22, 22, 2, 2]);
    ctx.fill();

    // Animated flame tongues scaled by temperature
    const flameH = 20 + (h.temp / 100) * 76 + h.glow * 18;
    ctx.fillStyle = isOver ? "#ff2919" : "#ff9b2f";
    for (let i = -2; i <= 2; i++) {
      const sway = Math.sin(state.time * 10 + i * 1.3 + (h.side === "left" ? 0 : 2)) * 8;
      ctx.beginPath();
      ctx.moveTo(x + i * 18 - 14, y + 90);
      ctx.quadraticCurveTo(x + i * 18 + sway, y + 90 - flameH, x + i * 18 + 14, y + 90);
      ctx.fill();
    }

    // Diegetic Forge Temperature Gauge above hearth
    ctx.fillStyle = "#16100c";
    ctx.strokeStyle = "#c99a45";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - 52, y - 108, 104, 24, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isOver ? "#ff4e3b" : h.inZone ? "#6ef08f" : "#ffdfa0";
    ctx.font = "bold 14px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      isOver ? "OVERHEAT!" : `${Math.round(h.temp)}°C`,
      x,
      y - 91
    );
  }

  function drawBellowsFrame() {
    // Central brass hub connecting the bellows machine
    ctx.fillStyle = "#3d2919";
    ctx.fillRect(W / 2 - 46, FLOOR_Y - 122, 92, 122);
    ctx.strokeStyle = "#b88935";
    ctx.lineWidth = 3;
    ctx.strokeRect(W / 2 - 46, FLOOR_Y - 122, 92, 122);

    ctx.fillStyle = "#f2cc73";
    ctx.font = "bold 11px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BELLOWS", W / 2, FLOOR_Y - 98);
    ctx.fillText("MACHINE", W / 2, FLOOR_Y - 82);

    // Central brass valve dial
    ctx.fillStyle = "#1a120c";
    ctx.beginPath();
    ctx.arc(W / 2, FLOOR_Y - 46, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d4a44a";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function drawBladder(b) {
    const compOffset = b.compression * 32;
    const h = b.h - compOffset;
    const topY = FLOOR_Y - h - 18;

    ctx.save();
    // Wooden base
    ctx.fillStyle = "#4d2f18";
    ctx.fillRect(b.x - b.w * 0.55, FLOOR_Y - 18, b.w * 1.1, 18);

    // Leather pleated air bladder
    const lg = ctx.createLinearGradient(0, topY, 0, FLOOR_Y - 18);
    lg.addColorStop(0, b.pulse > 0.2 ? "#a8683a" : "#7d4b27");
    lg.addColorStop(1, "#3d210f");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(b.x - b.w * 0.48, topY);
    ctx.lineTo(b.x + b.w * 0.48, topY);
    ctx.lineTo(b.x + b.w * 0.54, FLOOR_Y - 18);
    ctx.lineTo(b.x - b.w * 0.54, FLOOR_Y - 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#c99642";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Pleat lines
    ctx.strokeStyle = "rgba(255,210,150,0.28)";
    ctx.lineWidth = 2;
    for (let i = 1; i <= 2; i++) {
      const py = topY + (h / 3) * i;
      ctx.beginPath();
      ctx.moveTo(b.x - b.w * 0.47, py);
      ctx.lineTo(b.x + b.w * 0.47, py);
      ctx.stroke();
    }

    // Wooden handle plate on top
    ctx.fillStyle = b.pulse > 0.2 ? "#f2cc73" : "#9c6734";
    ctx.beginPath();
    ctx.roundRect(b.x - b.w * 0.56, topY - 12, b.w * 1.12, 14, 5);
    ctx.fill();

    // Key prompt badge on bladder
    ctx.fillStyle = "#1c130c";
    ctx.strokeStyle = "#d4a44a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(b.x - 18, topY - 40, 36, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffe29e";
    ctx.font = "bold 13px monospace";
    ctx.textAlign = "center";
    ctx.fillText(b.side === "left" ? "Q" : "E", b.x, topY - 24);

    ctx.restore();
  }

  function drawAirPuffs() {
    for (const puff of state.airPuffs) {
      if (puff.t < 0) continue;
      const b = state.bladders[puff.side];
      const h = state.hearths[puff.side];
      const startX = puff.side === "left" ? b.x - b.w * 0.5 : b.x + b.w * 0.5;
      const startY = b.y + 4;
      const endX = puff.side === "left" ? h.x + 58 : h.x - 58;
      const endY = h.y + 42;
      const px = startX + (endX - startX) * puff.t;
      const py = startY + (endY - startY) * puff.t;

      ctx.fillStyle = `rgba(185, 238, 255, ${1 - puff.t * 0.5})`;
      ctx.beginPath();
      ctx.arc(px, py, puff.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWeights() {
    for (const w of state.weights) {
      // Chain from attic beam
      ctx.strokeStyle = "#6e655e";
      ctx.lineWidth = 5;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.moveTo(w.anchorX, 36);
      ctx.lineTo(w.x, w.y - w.radius);
      ctx.stroke();
      ctx.setLineDash([]);

      // Cast-iron cuckoo weight body
      const grad = ctx.createRadialGradient(w.x - 8, w.y - 8, 4, w.x, w.y, w.radius + 6);
      grad.addColorStop(0, "#8f8b85");
      grad.addColorStop(0.55, w.color);
      grad.addColorStop(1, "#1f1d1b");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#d4a44a";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Warning eyelet
      ctx.fillStyle = "#ff6b4a";
      ctx.beginPath();
      ctx.arc(w.x, w.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer() {
    const p = state.player;
    if (state.invulnTimer > 0 && Math.floor(state.time * 16) % 2 === 0) return;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.facing, 1);

    const bob = p.onGround ? Math.abs(Math.sin(p.walkPhase)) * 5 : 4;
    const legSwing = p.onGround ? Math.sin(p.walkPhase) * 8 : 6;

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots / Legs
    ctx.strokeStyle = "#2b1b12";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, -18);
    ctx.lineTo(-6 + legSwing, -3);
    ctx.moveTo(6, -18);
    ctx.lineTo(6 - legSwing, -3);
    ctx.stroke();

    // Apprentice leather apron coat
    ctx.fillStyle = "#7a4420";
    ctx.beginPath();
    ctx.roundRect(-14, -44 - bob, 28, 30, 8);
    ctx.fill();
    ctx.strokeStyle = "#d4a44a";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Arm
    const armY = p.pumpAnim > 0 ? -24 : -34;
    ctx.strokeStyle = "#e8be94";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(8, -36 - bob);
    ctx.lineTo(18, armY - bob);
    ctx.stroke();

    // Head
    ctx.fillStyle = "#f2cba5";
    ctx.beginPath();
    ctx.arc(0, -54 - bob, 13, 0, Math.PI * 2);
    ctx.fill();

    // Clockmaker brass goggles & cap
    ctx.fillStyle = "#3a281c";
    ctx.beginPath();
    ctx.arc(0, -59 - bob, 13, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#7ee0ff";
    ctx.strokeStyle = "#d4a44a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(6, -54 - bob, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawParticles() {
    for (const pt of state.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawTutorialHints() {
    if (state.level !== 1 || state.mode !== "playing") return;
    ctx.save();
    ctx.fillStyle = "rgba(25, 17, 11, 0.72)";
    ctx.strokeStyle = "rgba(212, 164, 74, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 220, 62, 440, 34, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffe5a8";
    ctx.font = "bold 13px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      "TUTORIAL: Pump Q (Left) & E (Right) or Click • Hold both in GREEN zone • F = Friction",
      W / 2,
      84
    );
    ctx.restore();
  }

  function drawFloatingTexts() {
    ctx.font = "bold 18px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    for (const ft of state.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = "#000";
      ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }

  // --- Main RAF Loop ---
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  updateTargetZones();
  syncHUD();
  requestAnimationFrame(loop);
})();
