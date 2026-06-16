const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");

const scoreValue = document.querySelector("#scoreValue");
const bestValue = document.querySelector("#bestValue");
const speedValue = document.querySelector("#speedValue");
const menu = document.querySelector("#menu");
const menuTagline = document.querySelector("#menuTagline");
const startButton = document.querySelector("#startButton");
const pauseButton = document.querySelector("#pauseButton");
const pauseIcon = document.querySelector("#pauseIcon");
const soundButton = document.querySelector("#soundButton");
const soundIcon = document.querySelector("#soundIcon");
const resetBestButton = document.querySelector("#resetBestButton");
const swatches = [...document.querySelectorAll(".swatch")];

const palettes = {
  spectrum: {
    sky: ["#180d3d", "#102244", "#07101f"],
    track: ["#ff3cac", "#ffe45c", "#2bfff2", "#7a5cff", "#6dff7d"],
    player: ["#ffffff", "#2bfff2", "#ff3cac"],
    hazard: "#ff375f",
    block: "#45f3ff"
  },
  candy: {
    sky: ["#241034", "#2b1730", "#11132a"],
    track: ["#ff2e88", "#ffd166", "#45f3ff", "#b46bff", "#9dff8a"],
    player: ["#fff8fb", "#ff8ad6", "#45f3ff"],
    hazard: "#ff2e88",
    block: "#ffd166"
  },
  solar: {
    sky: ["#25120c", "#2c2544", "#07141c"],
    track: ["#ff5a36", "#ffe45c", "#37ff8b", "#34c5ff", "#bd5cff"],
    player: ["#fff7da", "#ffe45c", "#ff5a36"],
    hazard: "#ff5a36",
    block: "#37ff8b"
  },
  ocean: {
    sky: ["#07182d", "#102b47", "#06121d"],
    track: ["#1df7ff", "#2f7dff", "#40ffb5", "#f5ff64", "#a66cff"],
    player: ["#ffffff", "#1df7ff", "#40ffb5"],
    hazard: "#f5ff64",
    block: "#1df7ff"
  }
};

const scoreStore = {
  key: "neon-dash-2-best",
  getBest() {
    return Number.parseInt(localStorage.getItem(this.key) || "0", 10);
  },
  setBest(value) {
    localStorage.setItem(this.key, String(Math.max(0, Math.floor(value))));
  },
  reset() {
    localStorage.removeItem(this.key);
  }
};

const state = {
  mode: "menu",
  theme: "spectrum",
  width: 1,
  height: 1,
  dpr: 1,
  time: 0,
  shake: 0,
  scroll: 0,
  score: 0,
  best: scoreStore.getBest(),
  speed: 420,
  speedFactor: 1,
  spawnTimer: 0,
  muted: false,
  groundY: 0,
  unit: 44,
  nextKind: 0,
  player: null,
  obstacles: [],
  particles: [],
  background: []
};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const random = (min, max) => min + Math.random() * (max - min);
const pick = (items) => items[Math.floor(Math.random() * items.length)];
const activePalette = () => palettes[state.theme];

function resize() {
  const rect = canvas.getBoundingClientRect();
  state.dpr = Math.min(window.devicePixelRatio || 1, 2);
  state.width = Math.max(320, rect.width);
  state.height = Math.max(420, rect.height);
  canvas.width = Math.floor(state.width * state.dpr);
  canvas.height = Math.floor(state.height * state.dpr);
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

  state.unit = clamp(Math.min(state.width, state.height) / 13.5, 30, 56);
  state.groundY = state.height - clamp(state.height * 0.19, 88, 145);
  if (state.player) {
    state.player.size = state.unit;
    state.player.x = clamp(state.width * 0.17, 66, 185);
    state.player.y = Math.min(state.player.y, state.groundY - state.player.size);
  }
  buildBackground();
}

function buildBackground() {
  const colors = activePalette().track;
  state.background = Array.from({ length: 28 }, (_, index) => ({
    x: random(0, state.width),
    y: random(60, state.height * 0.72),
    size: random(12, 54),
    speed: random(0.08, 0.42),
    color: colors[index % colors.length],
    sides: pick([3, 4, 5, 6]),
    spin: random(-0.8, 0.8)
  }));
}

function makePlayer() {
  return {
    x: clamp(state.width * 0.17, 66, 185),
    y: state.groundY - state.unit,
    size: state.unit,
    vy: 0,
    rotation: 0,
    grounded: true,
    grace: 0,
    jumpBuffer: 0
  };
}

function resetGame() {
  state.time = 0;
  state.shake = 0;
  state.scroll = 0;
  state.score = 0;
  state.speed = clamp(state.width * 0.43, 290, 520);
  state.speedFactor = 1;
  state.spawnTimer = 0.7;
  state.nextKind = 0;
  state.obstacles = [];
  state.particles = [];
  state.player = makePlayer();
  for (let i = 0; i < 4; i += 1) spawnObstacle(state.width + i * state.unit * 4.5);
}

function setMode(mode) {
  state.mode = mode;
  menu.classList.toggle("is-visible", mode !== "running");
  pauseButton.disabled = mode === "menu" || mode === "gameover";
  pauseButton.hidden = mode === "menu" || mode === "gameover";
  pauseIcon.textContent = mode === "paused" ? "Resume" : "Pause";

  if (mode === "menu") {
    startButton.textContent = "Start Run";
    menuTagline.textContent = "Color, rhythm, jump, survive.";
  }
  if (mode === "paused") {
    startButton.textContent = "Resume";
    menuTagline.textContent = `Paused at ${Math.floor(state.score).toLocaleString()}`;
  }
  if (mode === "gameover") {
    startButton.textContent = "Again";
    menuTagline.textContent = `Run ended at ${Math.floor(state.score).toLocaleString()}`;
  }
}

function startGame() {
  if (state.mode === "paused") {
    setMode("running");
    return;
  }
  resetGame();
  setMode("running");
}

function togglePause() {
  if (state.mode === "running") setMode("paused");
  else if (state.mode === "paused") setMode("running");
}

function jump() {
  if (state.mode === "menu" || state.mode === "gameover") {
    startGame();
    return;
  }
  if (state.mode !== "running") return;
  state.player.jumpBuffer = 0.12;
}

function completeJump() {
  state.player.vy = -clamp(state.height * 1.17, 610, 840);
  state.player.grounded = false;
  state.player.grace = 0;
  burst(
    state.player.x + state.player.size * 0.5,
    state.player.y + state.player.size,
    12,
    activePalette().track
  );
  blip(310, 0.045, "triangle");
}

function spawnObstacle(x = state.width + state.unit * 3) {
  const u = state.unit;
  const palette = activePalette();
  const kind = state.nextKind % 8;
  state.nextKind += 1;

  if (kind === 0 || kind === 4) {
    const count = state.speedFactor > 1.55 ? pick([1, 2, 2]) : pick([1, 1, 2]);
    for (let i = 0; i < count; i += 1) {
      state.obstacles.push({
        type: "spike",
        x: x + i * u * 0.82,
        y: state.groundY,
        w: u * 0.86,
        h: u * 0.95,
        color: palette.hazard
      });
    }
    return;
  }

  if (kind === 1 || kind === 5) {
    state.obstacles.push({
      type: "block",
      x,
      y: state.groundY - u * 1.2,
      w: u * 1.15,
      h: u * 1.2,
      color: palette.block
    });
    return;
  }

  if (kind === 2) {
    state.obstacles.push({
      type: "platform",
      x,
      y: state.groundY - u * 2.55,
      w: u * 2.75,
      h: u * 0.42,
      color: pick(palette.track)
    });
    state.obstacles.push({
      type: "spike",
      x: x + u * 1.05,
      y: state.groundY,
      w: u * 0.82,
      h: u * 0.9,
      color: palette.hazard
    });
    return;
  }

  if (kind === 3 || kind === 7) {
    state.obstacles.push({
      type: "orb",
      x,
      y: state.groundY - random(u * 2.1, u * 3.45),
      r: u * 0.36,
      color: pick(palette.track),
      collected: false
    });
    state.obstacles.push({
      type: "spike",
      x: x + u * 1.35,
      y: state.groundY,
      w: u * 0.86,
      h: u * 0.95,
      color: palette.hazard
    });
    return;
  }

  state.obstacles.push({
    type: "gate",
    x,
    y: state.groundY - u * 3.5,
    w: u * 0.38,
    h: u * 3.4,
    color: pick(palette.track),
    used: false
  });
}

function update(dt) {
  state.time += dt;
  state.scroll += state.speed * dt;
  state.speedFactor = 1 + Math.min(1.35, state.time / 54);
  state.speed += dt * 7.5;
  state.score += dt * state.speedFactor * 94;
  state.shake = Math.max(0, state.shake - dt * 20);

  const player = state.player;
  const gravity = clamp(state.height * 3.05, 1700, 2450);
  player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
  player.grace = player.grounded ? 0.08 : Math.max(0, player.grace - dt);

  if (player.jumpBuffer > 0 && (player.grounded || player.grace > 0)) {
    player.jumpBuffer = 0;
    completeJump();
  }

  player.vy += gravity * dt;
  player.y += player.vy * dt;
  player.rotation += dt * (player.grounded ? 2.4 : 8.8);
  player.grounded = false;

  const floorY = state.groundY - player.size;
  if (player.y >= floorY) {
    player.y = floorY;
    player.vy = 0;
    player.grounded = true;
  }

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    spawnObstacle();
    const gap = random(state.unit * 3.3, state.unit * 5.5) / state.speedFactor;
    state.spawnTimer = gap / state.speed + random(0.12, 0.28);
  }

  for (const obstacle of state.obstacles) {
    obstacle.x -= state.speed * dt;
    if (obstacle.type === "orb") obstacle.y += Math.sin(state.time * 7 + obstacle.x * 0.01) * dt * 18;
    if (obstacle.type === "gate" && !obstacle.used && obstacle.x + obstacle.w < player.x) {
      obstacle.used = true;
      cycleTheme();
      burst(obstacle.x, obstacle.y + obstacle.h * 0.5, 26, activePalette().track);
    }
  }

  state.obstacles = state.obstacles.filter((obstacle) => obstacle.x > -state.unit * 4);
  updateParticles(dt);
  checkCollisions();
  syncHud();
}

function checkCollisions() {
  const player = state.player;
  const box = {
    x: player.x + player.size * 0.16,
    y: player.y + player.size * 0.14,
    w: player.size * 0.68,
    h: player.size * 0.72
  };

  for (const obstacle of state.obstacles) {
    if (obstacle.type === "spike") {
      const spikeBox = {
        x: obstacle.x + obstacle.w * 0.16,
        y: obstacle.y - obstacle.h + obstacle.h * 0.16,
        w: obstacle.w * 0.68,
        h: obstacle.h * 0.84
      };
      if (rectsOverlap(box, spikeBox)) return crash();
    }

    if (obstacle.type === "block" || obstacle.type === "platform") {
      const solid = { x: obstacle.x, y: obstacle.y, w: obstacle.w, h: obstacle.h };
      if (!rectsOverlap(box, solid)) continue;

      const playerBottom = player.y + player.size;
      const topBand = obstacle.y + Math.max(10, state.unit * 0.18);
      const wasAbove = playerBottom - player.vy * 0.016 <= topBand;
      if (player.vy >= 0 && wasAbove) {
        player.y = obstacle.y - player.size;
        player.vy = 0;
        player.grounded = true;
      } else {
        return crash();
      }
    }

    if (obstacle.type === "orb" && !obstacle.collected) {
      const dx = player.x + player.size * 0.5 - obstacle.x;
      const dy = player.y + player.size * 0.5 - obstacle.y;
      if (Math.hypot(dx, dy) < player.size * 0.55 + obstacle.r) {
        obstacle.collected = true;
        state.score += 350;
        burst(obstacle.x, obstacle.y, 24, activePalette().track);
        blip(620, 0.05, "sine");
      }
    }
  }
}

function crash() {
  if (state.mode !== "running") return;
  state.shake = 1;
  burst(
    state.player.x + state.player.size * 0.5,
    state.player.y + state.player.size * 0.5,
    42,
    activePalette().track
  );
  blip(120, 0.12, "sawtooth");
  const finalScore = Math.floor(state.score);
  if (finalScore > state.best) {
    state.best = finalScore;
    scoreStore.setBest(finalScore);
  }
  syncHud();
  setMode("gameover");
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function burst(x, y, count, colors) {
  for (let i = 0; i < count; i += 1) {
    const angle = random(0, Math.PI * 2);
    const speed = random(70, 470);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: random(0.28, 0.82),
      maxLife: 0.82,
      size: random(3, 8),
      color: pick(colors)
    });
  }
}

function updateParticles(dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

function cycleTheme(theme) {
  const keys = Object.keys(palettes);
  state.theme = theme || keys[(keys.indexOf(state.theme) + 1) % keys.length];
  swatches.forEach((button) => button.classList.toggle("active", button.dataset.theme === state.theme));
  buildBackground();
}

function draw() {
  const palette = activePalette();
  const shakeX = state.shake ? random(-8, 8) * state.shake : 0;
  const shakeY = state.shake ? random(-5, 5) * state.shake : 0;

  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawSky(palette);
  drawBackgroundShapes(palette);
  drawTrack(palette);
  drawObstacles();
  drawPlayer();
  drawParticles();
  drawScanlines();
  ctx.restore();
}

function drawSky(palette) {
  const sky = ctx.createLinearGradient(0, 0, state.width, state.height);
  sky.addColorStop(0, palette.sky[0]);
  sky.addColorStop(0.48, palette.sky[1]);
  sky.addColorStop(1, palette.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, state.width, state.height);

  const stripeHeight = Math.max(8, state.height * 0.018);
  for (let i = 0; i < 8; i += 1) {
    ctx.globalAlpha = 0.08 + i * 0.015;
    ctx.fillStyle = palette.track[i % palette.track.length];
    const y = ((state.time * 34 * (i + 1)) % (state.height + 80)) - 80;
    ctx.fillRect(0, y, state.width, stripeHeight);
  }
  ctx.globalAlpha = 1;
}

function drawBackgroundShapes(palette) {
  for (const shape of state.background) {
    const drift = (state.scroll * shape.speed) % (state.width + 120);
    const x = (shape.x - drift + state.width + 80) % (state.width + 120) - 60;
    ctx.save();
    ctx.translate(x, shape.y);
    ctx.rotate(state.time * shape.spin);
    ctx.globalAlpha = 0.18;
    polygon(0, 0, shape.size, shape.sides);
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = shape.color;
    ctx.fill();
    ctx.restore();
  }

  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1;
  const grid = Math.max(38, state.unit * 0.95);
  const offset = -(state.scroll * 0.18) % grid;
  for (let x = offset; x < state.width; x += grid) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x - state.width * 0.18, state.groundY);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawTrack(palette) {
  const trackTop = state.groundY;
  const floor = ctx.createLinearGradient(0, trackTop, state.width, state.height);
  floor.addColorStop(0, "rgba(255,255,255,0.16)");
  floor.addColorStop(0.08, "rgba(255,255,255,0.04)");
  floor.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, trackTop, state.width, state.height - trackTop);

  const bandHeight = Math.max(9, state.unit * 0.2);
  const tile = state.unit * 1.35;
  for (let i = 0; i < state.width / tile + 3; i += 1) {
    const x = i * tile - (state.scroll % tile);
    ctx.fillStyle = palette.track[i % palette.track.length];
    ctx.globalAlpha = 0.92;
    ctx.fillRect(x, trackTop, tile * 0.72, bandHeight);
    ctx.globalAlpha = 0.22;
    ctx.fillRect(x, trackTop + bandHeight + 8, tile * 0.72, bandHeight * 0.55);
  }
  ctx.globalAlpha = 1;
}

function drawObstacles() {
  for (const obstacle of state.obstacles) {
    if (obstacle.type === "spike") drawSpike(obstacle);
    if (obstacle.type === "block") drawBlock(obstacle);
    if (obstacle.type === "platform") drawPlatform(obstacle);
    if (obstacle.type === "orb" && !obstacle.collected) drawOrb(obstacle);
    if (obstacle.type === "gate") drawGate(obstacle);
  }
}

function drawSpike(obstacle) {
  ctx.save();
  ctx.shadowBlur = 22;
  ctx.shadowColor = obstacle.color;
  ctx.fillStyle = obstacle.color;
  ctx.beginPath();
  ctx.moveTo(obstacle.x, obstacle.y);
  ctx.lineTo(obstacle.x + obstacle.w * 0.5, obstacle.y - obstacle.h);
  ctx.lineTo(obstacle.x + obstacle.w, obstacle.y);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#ffffff";
  ctx.globalAlpha = 0.72;
  ctx.stroke();
  ctx.restore();
}

function drawBlock(obstacle) {
  ctx.save();
  ctx.shadowBlur = 24;
  ctx.shadowColor = obstacle.color;
  ctx.fillStyle = obstacle.color;
  ctx.fillRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
  ctx.fillStyle = "rgba(255,255,255,0.32)";
  ctx.fillRect(obstacle.x + 5, obstacle.y + 5, obstacle.w - 10, 6);
  ctx.restore();
}

function drawPlatform(obstacle) {
  ctx.save();
  ctx.shadowBlur = 18;
  ctx.shadowColor = obstacle.color;
  ctx.fillStyle = obstacle.color;
  ctx.fillRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
  ctx.fillStyle = "rgba(255,255,255,0.26)";
  ctx.fillRect(obstacle.x, obstacle.y, obstacle.w, Math.max(4, obstacle.h * 0.22));
  ctx.restore();
}

function drawOrb(obstacle) {
  const pulse = 1 + Math.sin(state.time * 8) * 0.12;
  ctx.save();
  ctx.translate(obstacle.x, obstacle.y);
  ctx.shadowBlur = 26;
  ctx.shadowColor = obstacle.color;
  ctx.strokeStyle = obstacle.color;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, obstacle.r * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.beginPath();
  ctx.arc(0, 0, obstacle.r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGate(obstacle) {
  const gradient = ctx.createLinearGradient(obstacle.x, obstacle.y, obstacle.x, obstacle.y + obstacle.h);
  const colors = activePalette().track;
  colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
  ctx.save();
  ctx.globalAlpha = obstacle.used ? 0.24 : 0.78;
  ctx.shadowBlur = 26;
  ctx.shadowColor = obstacle.color;
  ctx.fillStyle = gradient;
  ctx.fillRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
  ctx.restore();
}

function drawPlayer() {
  const player = state.player || makePlayer();
  const palette = activePalette();
  const cx = player.x + player.size * 0.5;
  const cy = player.y + player.size * 0.5;
  const gradient = ctx.createLinearGradient(player.x, player.y, player.x + player.size, player.y + player.size);
  gradient.addColorStop(0, palette.player[0]);
  gradient.addColorStop(0.45, palette.player[1]);
  gradient.addColorStop(1, palette.player[2]);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(player.rotation);
  ctx.shadowBlur = 26;
  ctx.shadowColor = palette.player[1];
  ctx.fillStyle = gradient;
  ctx.fillRect(-player.size * 0.5, -player.size * 0.5, player.size, player.size);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(5, 7, 19, 0.86)";
  ctx.lineWidth = Math.max(3, player.size * 0.08);
  ctx.strokeRect(-player.size * 0.5, -player.size * 0.5, player.size, player.size);
  ctx.fillStyle = "rgba(5, 7, 19, 0.88)";
  ctx.fillRect(-player.size * 0.25, -player.size * 0.17, player.size * 0.14, player.size * 0.14);
  ctx.fillRect(player.size * 0.13, -player.size * 0.17, player.size * 0.14, player.size * 0.14);
  ctx.fillRect(-player.size * 0.2, player.size * 0.16, player.size * 0.4, player.size * 0.09);
  ctx.restore();
}

function drawParticles() {
  for (const p of state.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawScanlines() {
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = "#ffffff";
  for (let y = 0; y < state.height; y += 6) {
    ctx.fillRect(0, y, state.width, 1);
  }
  ctx.globalAlpha = 1;
}

function polygon(x, y, radius, sides) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const angle = -Math.PI / 2 + (Math.PI * 2 * i) / sides;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function syncHud() {
  scoreValue.textContent = Math.floor(state.score).toLocaleString();
  bestValue.textContent = state.best.toLocaleString();
  speedValue.textContent = `${state.speedFactor.toFixed(1)}x`;
}

let audioContext;
function blip(frequency, duration, type) {
  if (state.muted) return;
  try {
    audioContext ||= new AudioContext();
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, frequency * 0.54), now + duration);
    gain.gain.setValueAtTime(0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  } catch {
    state.muted = true;
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.034, (now - last) / 1000);
  last = now;
  if (state.mode === "running") update(dt);
  else {
    state.time += dt;
    updateParticles(dt);
  }
  draw();
  requestAnimationFrame(frame);
}

window.addEventListener("resize", resize);
window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  if (event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyW") {
    event.preventDefault();
    jump();
  }
  if (event.code === "KeyP" || event.code === "Escape") togglePause();
  if (event.code === "KeyR" && state.mode === "gameover") startGame();
});

canvas.addEventListener("pointerdown", jump);
startButton.addEventListener("click", startGame);
pauseButton.addEventListener("click", togglePause);
soundButton.addEventListener("click", () => {
  state.muted = !state.muted;
  soundIcon.textContent = state.muted ? "Muted" : "Sound";
});
resetBestButton.addEventListener("click", () => {
  scoreStore.reset();
  state.best = 0;
  syncHud();
});
swatches.forEach((button) => {
  button.addEventListener("click", () => {
    cycleTheme(button.dataset.theme);
    draw();
  });
});

resize();
resetGame();
syncHud();
setMode("menu");
requestAnimationFrame(frame);
