const COLORS = ["red", "blue", "green", "yellow"];
const VALUES = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "skip", "draw", "flip"];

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

const createDeck = () => {
  const deck = [];
  COLORS.forEach((color) => {
    VALUES.forEach((value) => {
      deck.push({ color, value, side: "light" });
      deck.push({ color, value, side: "dark" });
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

const drawCard = (player) => {
  if (state.deck.length === 0) {
    const last = state.discard.pop();
    state.deck = shuffle(state.discard);
    state.discard = [last];
  }
  const card = state.deck.pop();
  state.players[player].push(card);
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

  for (let i = 0; i < 7; i += 1) {
    drawCard("human");
    drawCard("ai");
  }

  let starter = state.deck.pop();
  while (starter.value === "flip") {
    state.deck.unshift(starter);
    starter = state.deck.pop();
  }
  state.discard.push(starter);
};

const getTopCard = () => state.discard[state.discard.length - 1];

const canPlay = (card) => {
  const top = getTopCard();
  if (card.side !== state.side) return false;
  return card.color === top.color || card.value === top.value;
};

const applyCardEffect = (card, actor) => {
  state.message = `${actor === "human" ? "Du" : "KI"} spielt ${card.value}.`;
  if (card.value === "draw") {
    state.pendingDraw += 2;
    state.message += " Zieh 2!";
  }
  if (card.value === "skip") {
    state.skipNext = true;
    state.message += " Zug übersprungen!";
  }
  if (card.value === "flip") {
    state.side = state.side === "light" ? "dark" : "light";
    state.message += ` Seite auf ${state.side} gewechselt.`;
  }
};

const playCard = (player, index) => {
  const card = state.players[player][index];
  if (!canPlay(card)) {
    showToast("Diese Karte passt nicht.");
    return;
  }
  state.players[player].splice(index, 1);
  state.discard.push(card);
  applyCardEffect(card, player);
  endTurn(player);
};

const endTurn = (player) => {
  if (state.players[player].length === 0) {
    showToast(player === "human" ? "Du hast gewonnen!" : "Die KI gewinnt!");
    state.turn = "done";
    render();
    return;
  }

  const next = player === "human" ? "ai" : "human";

  if (state.skipNext) {
    state.skipNext = false;
    state.message += ` ${next === "human" ? "Dein" : "KI"} Zug fällt aus.`;
  } else {
    state.turn = next;
  }

  render();
  if (state.turn === "ai") {
    setTimeout(aiTurn, 900);
  }
};

const aiChooseCard = () => {
  const top = getTopCard();
  const aiHandCards = state.players.ai;
  const playable = aiHandCards
    .map((card, index) => ({ card, index }))
    .filter(({ card }) => canPlay(card));

  if (playable.length === 0) {
    return null;
  }

  const priority = (entry) => {
    if (entry.card.value === "flip" && state.side === entry.card.side) return 4;
    if (entry.card.value === "draw") return 3;
    if (entry.card.value === "skip") return 2;
    if (entry.card.value === top.value) return 1.5;
    return 1;
  };

  return playable.sort((a, b) => priority(b) - priority(a))[0];
};

const aiTurn = () => {
  if (state.turn !== "ai") return;

  if (state.pendingDraw > 0) {
    for (let i = 0; i < state.pendingDraw; i += 1) {
      drawCard("ai");
    }
    state.message = `KI zieht ${state.pendingDraw} Karten.`;
    state.pendingDraw = 0;
    state.turn = "human";
    render();
    return;
  }

  const choice = aiChooseCard();
  if (!choice) {
    drawCard("ai");
    state.message = "KI zieht eine Karte.";
    state.turn = "human";
    render();
    return;
  }

  playCard("ai", choice.index);
};

const handleDraw = () => {
  if (state.turn !== "human") {
    showToast("Warte auf deinen Zug.");
    return;
  }

  if (state.pendingDraw > 0) {
    for (let i = 0; i < state.pendingDraw; i += 1) {
      drawCard("human");
    }
    state.message = `Du ziehst ${state.pendingDraw} Karten.`;
    state.pendingDraw = 0;
    state.turn = "ai";
    render();
    setTimeout(aiTurn, 900);
    return;
  }

  drawCard("human");
  state.message = "Du ziehst eine Karte.";
  state.turn = "ai";
  render();
  setTimeout(aiTurn, 900);
};

const renderCard = (card, size = "normal") => {
  const cardEl = document.createElement("div");
  cardEl.className = `card face ${card.side} ${card.color} ${card.value === "skip" || card.value === "draw" || card.value === "flip" ? "action" : ""} ${size === "small" ? "small" : ""}`;
  cardEl.innerHTML = `
    <div class="value">${card.value}</div>
    <div>${card.color}</div>
    <div>${card.side}</div>
  `;
  return cardEl;
};

const render = () => {
  discardPile.innerHTML = "";
  const top = getTopCard();
  if (top) {
    discardPile.appendChild(renderCard(top));
  }

  playerHand.innerHTML = "";
  state.players.human.forEach((card, index) => {
    const cardEl = renderCard(card);
    if (!canPlay(card) || state.turn !== "human") {
      cardEl.classList.add("disabled");
    }
    cardEl.addEventListener("click", () => {
      if (state.turn !== "human") {
        showToast("Die KI ist dran.");
        return;
      }
      if (canPlay(card)) {
        playCard("human", index);
      } else {
        showToast("Diese Karte passt nicht.");
      }
    });
    playerHand.appendChild(cardEl);
  });

  aiHand.innerHTML = "";
  state.players.ai.forEach((card) => {
    aiHand.appendChild(renderCard(card, "small"));
  });

  playerCount.textContent = `${state.players.human.length} Karten`;
  aiCount.textContent = `${state.players.ai.length} Karten`;
  turnLabel.textContent = state.turn === "human" ? "Spieler" : state.turn === "ai" ? "KI" : "-";
  sideLabel.textContent = state.side === "light" ? "Light" : "Dark";
  actionLabel.textContent = state.message || "-";
};

const showToast = (message) => {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2000);
};

newGameBtn.addEventListener("click", () => {
  deal();
  state.message = "Neues Spiel gestartet.";
  render();
});

drawBtn.addEventListener("click", handleDraw);

deal();
render();
