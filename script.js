const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const coinsEl = document.getElementById("coins");
const bestEl = document.getElementById("best");

const startOverlay = document.getElementById("startOverlay");
const gameOverOverlay = document.getElementById("gameOverOverlay");
const finalScoreEl = document.getElementById("finalScore");
const finalCoinsEl = document.getElementById("finalCoins");

const themesPanel = document.getElementById("themesPanel");
const shopPanel = document.getElementById("shopPanel");
const highscoresPanel = document.getElementById("highscoresPanel");

const THEMES = [
  {
    id: "skyline",
    name: "Skyline Sprint",
    sky: "#60a5fa",
    ground: "#0f172a",
    pipe: "#22c55e",
    accent: "#e2e8f0",
    unlockScore: 0,
  },
  {
    id: "sunset",
    name: "Sunset Glow",
    sky: "#fb7185",
    ground: "#1e1b4b",
    pipe: "#facc15",
    accent: "#fef3c7",
    unlockScore: 2,
  },
  {
    id: "neon",
    name: "Neon Arcade",
    sky: "#0f172a",
    ground: "#0f172a",
    pipe: "#22d3ee",
    accent: "#f472b6",
    unlockScore: 4,
  },
  {
    id: "forest",
    name: "Forest Rush",
    sky: "#14532d",
    ground: "#052e16",
    pipe: "#16a34a",
    accent: "#bbf7d0",
    unlockScore: 6,
  },
  {
    id: "icy",
    name: "Icy Drift",
    sky: "#e0f2fe",
    ground: "#1e293b",
    pipe: "#38bdf8",
    accent: "#0f172a",
    unlockScore: 8,
  },
  {
    id: "desert",
    name: "Desert Dash",
    sky: "#fbbf24",
    ground: "#78350f",
    pipe: "#92400e",
    accent: "#fef3c7",
    unlockScore: 10,
  },
  {
    id: "coral",
    name: "Coral Reef",
    sky: "#0ea5e9",
    ground: "#082f49",
    pipe: "#fb7185",
    accent: "#fef9c3",
    unlockScore: 12,
  },
  {
    id: "violet",
    name: "Violet Dusk",
    sky: "#6d28d9",
    ground: "#2e1065",
    pipe: "#a78bfa",
    accent: "#f5d0fe",
    unlockScore: 15,
  },
  {
    id: "aurora",
    name: "Aurora Sky",
    sky: "#14b8a6",
    ground: "#022c22",
    pipe: "#5eead4",
    accent: "#ecfeff",
    unlockScore: 18,
  },
  {
    id: "storm",
    name: "Storm Pilot",
    sky: "#0f172a",
    ground: "#020617",
    pipe: "#f8fafc",
    accent: "#38bdf8",
    unlockScore: 22,
  },
  {
    id: "rose",
    name: "Rose Garden",
    sky: "#fda4af",
    ground: "#831843",
    pipe: "#ec4899",
    accent: "#fff1f2",
    unlockScore: 26,
  },
  {
    id: "galaxy",
    name: "Galaxy Drift",
    sky: "#1e1b4b",
    ground: "#0f172a",
    pipe: "#818cf8",
    accent: "#e0e7ff",
    unlockScore: 30,
  },
];

const SKINS = [
  { id: "classic", name: "Classic Bird", cost: 0, color: "#facc15" },
  { id: "mint", name: "Mint Bird", cost: 25, color: "#5eead4" },
  { id: "lava", name: "Lava Bird", cost: 45, color: "#f97316" },
  { id: "violet", name: "Violet Bird", cost: 65, color: "#c084fc" },
  { id: "midnight", name: "Midnight Bird", cost: 85, color: "#38bdf8" },
  { id: "rose", name: "Rose Bird", cost: 110, color: "#fb7185" },
];

const STORAGE_KEYS = {
  best: "flappy-best",
  highscores: "flappy-highscores",
  coins: "flappy-coins",
  themes: "flappy-themes",
  skin: "flappy-skin",
  skins: "flappy-skins",
};

const state = {
  running: false,
  score: 0,
  coins: 0,
  earnedCoins: 0,
  bird: {
    x: 80,
    y: 240,
    velocity: 0,
    size: 22,
  },
  pipes: [],
  lastPipeTime: 0,
  theme: THEMES[0],
  skin: SKINS[0],
};

const GRAVITY = 0.4;
const FLAP = -6.5;
const PIPE_GAP = 150;
const PIPE_WIDTH = 60;
const PIPE_SPACING = 180;

const ui = {
  themesList: document.getElementById("themesList"),
  shopList: document.getElementById("shopList"),
  highscoresList: document.getElementById("highscoresList"),
  startButton: document.getElementById("startButton"),
  restartButton: document.getElementById("restartButton"),
  backToMenuButton: document.getElementById("backToMenuButton"),
  themesButton: document.getElementById("themesButton"),
  shopButton: document.getElementById("shopButton"),
  highscoresButton: document.getElementById("highscoresButton"),
};

const storedBest = Number(localStorage.getItem(STORAGE_KEYS.best) || 0);
const storedCoins = Number(localStorage.getItem(STORAGE_KEYS.coins) || 0);
const storedThemes = JSON.parse(localStorage.getItem(STORAGE_KEYS.themes) || "[]");
const storedSkin = localStorage.getItem(STORAGE_KEYS.skin) || SKINS[0].id;
const storedSkins = JSON.parse(localStorage.getItem(STORAGE_KEYS.skins) || "[]");

state.coins = storedCoins;
state.skin = SKINS.find((skin) => skin.id === storedSkin) || SKINS[0];

const unlockedThemes = new Set(["skyline", "sunset", ...storedThemes]);
const unlockedSkins = new Set(["classic", ...storedSkins]);

function updateHud() {
  scoreEl.textContent = state.score;
  coinsEl.textContent = state.coins;
  bestEl.textContent = storedBest.toString();
}

function openPanel(panel) {
  panel.classList.remove("hidden");
}

function closePanel(panel) {
  panel.classList.add("hidden");
}

function refreshThemesList() {
  ui.themesList.innerHTML = "";
  THEMES.forEach((theme) => {
    const unlocked = unlockedThemes.has(theme.id);
    const card = document.createElement("div");
    card.className = "card";

    const info = document.createElement("div");
    info.className = "card-info";
    info.innerHTML = `
      <div class="card-title">${theme.name}</div>
      <div class="card-subtitle">Freischalten ab Score ${theme.unlockScore}</div>
    `;

    const action = document.createElement("button");
    action.textContent = unlocked ? "Aktivieren" : "Gesperrt";
    action.className = unlocked ? "" : "ghost";
    action.disabled = !unlocked;

    if (unlocked) {
      action.addEventListener("click", () => {
        state.theme = theme;
        closePanel(themesPanel);
      });
    }

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = unlocked ? "bereit" : "locked";

    info.appendChild(tag);
    card.appendChild(info);
    card.appendChild(action);
    ui.themesList.appendChild(card);
  });
}

function refreshShopList() {
  ui.shopList.innerHTML = "";
  SKINS.forEach((skin) => {
    const unlocked = unlockedSkins.has(skin.id) || skin.cost === 0;
    const card = document.createElement("div");
    card.className = "card";

    const info = document.createElement("div");
    info.className = "card-info";
    info.innerHTML = `
      <div class="card-title">${skin.name}</div>
      <div class="card-subtitle">Preis: ${skin.cost} Coins</div>
    `;

    const action = document.createElement("button");
    if (!unlocked) {
      action.textContent = "Kaufen";
      action.disabled = state.coins < skin.cost;
    } else {
      action.textContent = skin.id === state.skin.id ? "Aktiv" : "Auswählen";
    }

    action.addEventListener("click", () => {
      if (!unlocked) {
        if (state.coins >= skin.cost) {
          state.coins -= skin.cost;
          unlockedSkins.add(skin.id);
          localStorage.setItem(
            STORAGE_KEYS.skins,
            JSON.stringify(Array.from(unlockedSkins))
          );
        }
      }
      state.skin = skin;
      localStorage.setItem(STORAGE_KEYS.skin, skin.id);
      localStorage.setItem(STORAGE_KEYS.coins, state.coins.toString());
      updateHud();
      refreshShopList();
    });

    const colorPreview = document.createElement("span");
    colorPreview.className = "tag";
    colorPreview.style.background = skin.color;
    colorPreview.style.color = "#0f172a";
    colorPreview.textContent = unlocked ? "owned" : "lock";

    info.appendChild(colorPreview);
    card.appendChild(info);
    card.appendChild(action);
    ui.shopList.appendChild(card);
  });
}

function refreshHighscores() {
  const highscores = JSON.parse(
    localStorage.getItem(STORAGE_KEYS.highscores) || "[]"
  );
  ui.highscoresList.innerHTML = "";

  highscores.slice(0, 5).forEach((score, index) => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="card-title">#${index + 1} Score</div>
      <div class="tag">${score}</div>
    `;
    ui.highscoresList.appendChild(card);
  });

  if (highscores.length === 0) {
    const empty = document.createElement("div");
    empty.className = "card";
    empty.textContent = "Noch keine Scores gespeichert.";
    ui.highscoresList.appendChild(empty);
  }
}

function resetGame() {
  state.running = false;
  state.score = 0;
  state.earnedCoins = 0;
  state.bird.y = canvas.height / 2;
  state.bird.velocity = 0;
  state.pipes = [];
  state.lastPipeTime = 0;
  updateHud();
}

function startGame() {
  resetGame();
  state.running = true;
  startOverlay.classList.add("hidden");
  gameOverOverlay.classList.add("hidden");
}

function handleGameOver() {
  state.running = false;
  const total = state.coins + state.earnedCoins;
  state.coins = total;
  localStorage.setItem(STORAGE_KEYS.coins, total.toString());

  const highscores = JSON.parse(
    localStorage.getItem(STORAGE_KEYS.highscores) || "[]"
  );
  highscores.push(state.score);
  highscores.sort((a, b) => b - a);
  localStorage.setItem(
    STORAGE_KEYS.highscores,
    JSON.stringify(highscores.slice(0, 10))
  );

  if (state.score > storedBest) {
    localStorage.setItem(STORAGE_KEYS.best, state.score.toString());
  }

  THEMES.forEach((theme) => {
    if (state.score >= theme.unlockScore) {
      unlockedThemes.add(theme.id);
    }
  });

  localStorage.setItem(
    STORAGE_KEYS.themes,
    JSON.stringify(Array.from(unlockedThemes))
  );

  finalScoreEl.textContent = state.score;
  finalCoinsEl.textContent = state.earnedCoins;
  updateHud();
  refreshThemesList();
  refreshHighscores();
  gameOverOverlay.classList.remove("hidden");
}

function spawnPipe() {
  const maxGapTop = canvas.height - PIPE_GAP - 120;
  const topHeight = 80 + Math.random() * (maxGapTop - 80);
  state.pipes.push({
    x: canvas.width + 20,
    top: topHeight,
    passed: false,
  });
}

function update(delta) {
  if (!state.running) return;

  state.bird.velocity += GRAVITY;
  state.bird.y += state.bird.velocity;

  if (state.bird.y + state.bird.size > canvas.height - 40) {
    handleGameOver();
    return;
  }

  if (state.bird.y - state.bird.size < 0) {
    state.bird.y = state.bird.size;
    state.bird.velocity = 0;
  }

  if (state.lastPipeTime > PIPE_SPACING) {
    spawnPipe();
    state.lastPipeTime = 0;
  }

  state.lastPipeTime += delta;

  state.pipes.forEach((pipe) => {
    pipe.x -= 2.6;
    if (!pipe.passed && pipe.x + PIPE_WIDTH < state.bird.x) {
      pipe.passed = true;
      state.score += 1;
      state.earnedCoins += 1;
      updateHud();
    }

    const birdLeft = state.bird.x - state.bird.size;
    const birdRight = state.bird.x + state.bird.size;
    const birdTop = state.bird.y - state.bird.size;
    const birdBottom = state.bird.y + state.bird.size;

    const pipeLeft = pipe.x;
    const pipeRight = pipe.x + PIPE_WIDTH;
    const topPipeBottom = pipe.top;
    const bottomPipeTop = pipe.top + PIPE_GAP;

    const hitX = birdRight > pipeLeft && birdLeft < pipeRight;
    const hitTop = birdTop < topPipeBottom;
    const hitBottom = birdBottom > bottomPipeTop;

    if (hitX && (hitTop || hitBottom)) {
      handleGameOver();
    }
  });

  state.pipes = state.pipes.filter((pipe) => pipe.x > -PIPE_WIDTH);
}

function drawBackground() {
  ctx.fillStyle = state.theme.sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = state.theme.accent;
  for (let i = 0; i < 6; i += 1) {
    ctx.fillRect(
      (i * 70 + (state.score * 2) % 70) % canvas.width,
      40 + i * 40,
      48,
      8
    );
  }

  ctx.fillStyle = state.theme.ground;
  ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
}

function drawBird() {
  ctx.fillStyle = state.skin.color;
  ctx.beginPath();
  ctx.arc(state.bird.x, state.bird.y, state.bird.size, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(state.bird.x + 6, state.bird.y - 4, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawPipes() {
  ctx.fillStyle = state.theme.pipe;
  state.pipes.forEach((pipe) => {
    ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.top);
    ctx.fillRect(
      pipe.x,
      pipe.top + PIPE_GAP,
      PIPE_WIDTH,
      canvas.height - pipe.top - PIPE_GAP - 40
    );
  });
}

let lastTimestamp = 0;

function loop(timestamp) {
  const delta = timestamp - lastTimestamp;
  lastTimestamp = timestamp;

  update(delta);
  drawBackground();
  drawPipes();
  drawBird();

  requestAnimationFrame(loop);
}

function flap() {
  if (!state.running) {
    startGame();
  }
  state.bird.velocity = FLAP;
}

canvas.addEventListener("pointerdown", flap);
window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    flap();
  }
});

ui.startButton.addEventListener("click", startGame);
ui.restartButton.addEventListener("click", startGame);
ui.backToMenuButton.addEventListener("click", () => {
  gameOverOverlay.classList.add("hidden");
  startOverlay.classList.remove("hidden");
});

ui.themesButton.addEventListener("click", () => openPanel(themesPanel));
ui.shopButton.addEventListener("click", () => openPanel(shopPanel));
ui.highscoresButton.addEventListener("click", () => openPanel(highscoresPanel));

Array.from(document.querySelectorAll("button.close")).forEach((button) => {
  button.addEventListener("click", () => {
    const target = button.dataset.close;
    const panel = document.getElementById(target);
    if (panel) {
      closePanel(panel);
    }
  });
});

updateHud();
refreshThemesList();
refreshShopList();
refreshHighscores();
requestAnimationFrame(loop);
