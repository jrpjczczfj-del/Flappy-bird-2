const COLORS = ["red", "blue", "green", "yellow"];
const NUMBER_VALUES = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const ACTION_VALUES = ["skip", "draw", "flip"];

const state = {
  deck: [],
  discard: [],
  players: {
    human: [],
    ai: [],
  },
  turn: "human",
  side: "light",
  pendingDraw: 0,
  skipNext: false,
  message: "",
  gameOver: false,
};

const discardPile = document.getElementById("discardPile");
const playerHand = document.getElementById("playerHand");
const aiHand = document.getElementById("aiHand");
const playerCount = document.getElementById("playerCount");
const aiCount = document.getElementById("aiCount");
const turnLabel = document.getElementById("turnLabel");
const sideLabel = document.getElementById("sideLabel");
const actionLabel = document.getElementById("actionLabel");
const toast = document.getElementById("toast");

const drawBtn = document.getElementById("drawBtn");
const newGameBtn = document.getElementById("newGameBtn");

const faceOf = (card) => card[state.side];

const createCard = (lightColor, lightValue, darkColor, darkValue) => ({
  id: crypto.randomUUID(),
  light: { color: lightColor, value: lightValue },
  dark: { color: darkColor, value: darkValue },
});

const createDeck = () => {
  const deck = [];

  COLORS.forEach((color, colorIndex) => {
    const darkColor = COLORS[(colorIndex + 2) % COLORS.length];

    NUMBER_VALUES.forEach((value, valueIndex) => {
      const mirroredValue = NUMBER_VALUES[(valueIndex + 3) % NUMBER_VALUES.length];
      deck.push(createCard(color, value, darkColor, mirroredValue));
      if (value !== "0") {
        deck.push(createCard(color, value, darkColor, mirroredValue));
      }
    });

    ACTION_VALUES.forEach((value, actionIndex) => {
      const darkAction = ACTION_VALUES[(actionIndex + 1) % ACTION_VALUES.length];
      deck.push(createCard(color, value, darkColor, darkAction));
      deck.push(createCard(color, value, darkColor, darkAction));
    });
  });

  return shuffle(deck);
};

const shuffle = (cards) => {
  const arr = [...cards];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const recycleDeckIfNeeded = () => {
  if (state.deck.length > 0) return;
  if (state.discard.length <= 1) return;

  const topCard = state.discard.pop();
  state.deck = shuffle(state.discard);
  state.discard = [topCard];
};

const drawCard = (player) => {
  recycleDeckIfNeeded();
  if (state.deck.length === 0) return null;

  const card = state.deck.pop();
  state.players[player].push(card);
  return card;
};

const deal = () => {
  state.deck = createDeck();
  state.discard = [];
  state.players.human = [];
  state.players.ai = [];
  state.turn = "human";
  state.side = "light";
  state.pendingDraw = 0;
  state.skipNext = false;
  state.gameOver = false;

  for (let i = 0; i < 7; i += 1) {
    drawCard("human");
    drawCard("ai");
  }

  let starter = state.deck.pop();
  while (starter && faceOf(starter).value === "flip") {
    state.deck.unshift(starter);
    starter = state.deck.pop();
  }

  if (starter) {
    state.discard.push(starter);
    const startFace = faceOf(starter);
    state.message = `Startkarte: ${labelValue(startFace.value)} ${labelColor(startFace.color)}.`;
  }
};

const getTopCard = () => state.discard[state.discard.length - 1];

const canPlay = (card) => {
  const topCard = getTopCard();
  if (!topCard) return true;

  const cardFace = faceOf(card);
  const topFace = faceOf(topCard);
  return cardFace.color === topFace.color || cardFace.value === topFace.value;
};

const labelColor = (color) => ({
  red: "Rot",
  blue: "Blau",
  green: "Grün",
  yellow: "Gelb",
}[color] || color);

const labelValue = (value) => ({
  skip: "Skip",
  draw: "+2",
  flip: "Flip",
}[value] || value);

const playerName = (player) => (player === "human" ? "Du" : "KI");

const applyCardEffect = (card, actor) => {
  const { value } = faceOf(card);
  state.message = `${playerName(actor)} spielt ${labelValue(value)}.`;

  if (value === "draw") {
    state.pendingDraw += 2;
    state.message += " Gegner zieht 2 Karten.";
  }

  if (value === "skip") {
    state.skipNext = true;
    state.message += " Nächster Zug wird übersprungen.";
  }

  if (value === "flip") {
    state.side = state.side === "light" ? "dark" : "light";
    state.message += ` Seite wechselt auf ${state.side === "light" ? "Light" : "Dark"}.`;
  }
};

const winIfEmpty = (player) => {
  if (state.players[player].length !== 0) return false;

  state.gameOver = true;
  state.turn = "done";
  const text = player === "human" ? "Du hast gewonnen!" : "Die KI gewinnt!";
  state.message = text;
  showToast(text);
  return true;
};

const goToNextTurn = (currentPlayer) => {
  const nextPlayer = currentPlayer === "human" ? "ai" : "human";

  if (state.skipNext) {
    state.skipNext = false;
    state.turn = currentPlayer;
    state.message += ` ${playerName(nextPlayer)} wird übersprungen.`;
    return;
  }

  state.turn = nextPlayer;
};

const playCard = (player, index) => {
  if (state.gameOver) return;

  const card = state.players[player][index];
  if (!card || !canPlay(card)) {
    showToast("Diese Karte passt nicht.");
    return;
  }

  state.players[player].splice(index, 1);
  state.discard.push(card);
  applyCardEffect(card, player);

  if (winIfEmpty(player)) {
    render();
    return;
  }

  goToNextTurn(player);
  render();

  if (state.turn === "ai") {
    window.setTimeout(aiTurn, 700);
  }
};

const drawMany = (player, amount) => {
  let drawn = 0;
  for (let i = 0; i < amount; i += 1) {
    const card = drawCard(player);
    if (!card) break;
    drawn += 1;
  }
  return drawn;
};

const handPlayableIndexes = (player) => state.players[player]
  .map((card, index) => ({ card, index }))
  .filter(({ card }) => canPlay(card));

const aiChooseCard = () => {
  const options = handPlayableIndexes("ai");
  if (options.length === 0) return null;

  const score = ({ card }) => {
    const { value, color } = faceOf(card);
    const aiColorCount = state.players.ai.filter((c) => faceOf(c).color === color).length;
    if (value === "draw") return 100 + aiColorCount;
    if (value === "skip") return 80 + aiColorCount;
    if (value === "flip") return 60 + aiColorCount;
    return 10 + aiColorCount;
  };

  return options.sort((a, b) => score(b) - score(a))[0];
};

const aiTurn = () => {
  if (state.turn !== "ai" || state.gameOver) return;

  if (state.pendingDraw > 0) {
    const amount = state.pendingDraw;
    const drawn = drawMany("ai", amount);
    state.pendingDraw = 0;
    state.message = `KI zieht ${drawn} Karten.`;
    state.turn = "human";
    render();
    return;
  }

  const choice = aiChooseCard();
  if (!choice) {
    drawCard("ai");
    state.message = "KI zieht eine Karte und passt.";
    state.turn = "human";
    render();
    return;
  }

  playCard("ai", choice.index);
};

const handleDraw = () => {
  if (state.gameOver) return;

  if (state.turn !== "human") {
    showToast("Warte auf deinen Zug.");
    return;
  }

  if (state.pendingDraw > 0) {
    const amount = state.pendingDraw;
    const drawn = drawMany("human", amount);
    state.pendingDraw = 0;
    state.message = `Du ziehst ${drawn} Karten.`;
    state.turn = "ai";
    render();
    window.setTimeout(aiTurn, 700);
    return;
  }

  drawCard("human");
  state.message = "Du ziehst eine Karte und passt.";
  state.turn = "ai";
  render();
  window.setTimeout(aiTurn, 700);
};

const renderFaceCard = (card, opts = {}) => {
  const { hidden = false, small = false } = opts;
  const cardEl = document.createElement("button");
  cardEl.type = "button";

  if (hidden) {
    cardEl.className = `card face hidden${small ? " small" : ""}`;
    cardEl.innerHTML = "<span>UNO</span>";
    return cardEl;
  }

  const { color, value } = faceOf(card);
  const isAction = ACTION_VALUES.includes(value);
  cardEl.className = `card face ${state.side} ${color}${isAction ? " action" : ""}${small ? " small" : ""}`;
  cardEl.innerHTML = `
    <span class="value">${labelValue(value)}</span>
    <span class="meta">${labelColor(color)}</span>
    <span class="meta">${state.side === "light" ? "Light" : "Dark"}</span>
  `;
  return cardEl;
};

const render = () => {
  discardPile.innerHTML = "";
  const topCard = getTopCard();
  if (topCard) {
    discardPile.appendChild(renderFaceCard(topCard));
  }

  playerHand.innerHTML = "";
  state.players.human.forEach((card, index) => {
    const cardEl = renderFaceCard(card);
    if (!canPlay(card) || state.turn !== "human" || state.gameOver) {
      cardEl.classList.add("disabled");
      cardEl.disabled = true;
    }

    cardEl.addEventListener("click", () => playCard("human", index));
    playerHand.appendChild(cardEl);
  });

  aiHand.innerHTML = "";
  state.players.ai.forEach((card) => {
    aiHand.appendChild(renderFaceCard(card, { hidden: true, small: true }));
  });

  drawBtn.disabled = state.turn !== "human" || state.gameOver;

  playerCount.textContent = `${state.players.human.length} Karten`;
  aiCount.textContent = `${state.players.ai.length} Karten`;
  turnLabel.textContent = state.turn === "human" ? "Du" : state.turn === "ai" ? "KI" : "-";
  sideLabel.textContent = state.side === "light" ? "Light" : "Dark";
  actionLabel.textContent = state.message || "-";
};

let toastTimer;
const showToast = (message) => {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 1800);
};

newGameBtn.addEventListener("click", () => {
  deal();
  render();
  showToast("Neues Spiel gestartet.");
});

drawBtn.addEventListener("click", handleDraw);

deal();
render();
