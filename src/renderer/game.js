const LIFE_BAR_IMAGES = [
  "art/life-bar/life_bar_0.png",
  "art/life-bar/life_bar_25.png",
  "art/life-bar/life_bar_50.png",
  "art/life-bar/life_bar_75.png",
  "art/life-bar/life_bar_100.png"
];

// El orden de este array es el de los botones.
const ACTIONS = [
  { id: "buttonEat",   bubble: "art/bubble/bubble_eat.png" },
  { id: "buttonPet",   bubble: "art/bubble/bubble_pet.png" },
  { id: "buttonSleep", bubble: "art/bubble/bubble_sleep.png" },
  { id: "buttonWash",  bubble: "art/bubble/bubble_wash.png" }
];

const ALIVE_IMG = "art/chinchilla/chinchilla_default_1.png";
const DEAD_IMG = "art/chinchilla/chinchilla_dead.png";

const MAX_LEVEL = LIFE_BAR_IMAGES.length - 1; // 4
const START_TICK_MS = 2000;   // tiempo inicial entre bajadas de vida
const MIN_TICK_MS = 800;      // la dificultad nunca baja de esto
const TICK_STEP_MS = 40;      // cuánto se acorta por cada acierto
const WRONG_PENALTY = 0;      // niveles de vida que se pierden al fallar (0 = ninguno)
const BEST_KEY = "chinchillotchi.best";

const $ = (id) => document.getElementById(id);

let level;          // 0..MAX_LEVEL (índice de la barra de vida)
let currentAction;  // índice en ACTIONS
let score;
let timerId = null;
let playing = false;

function getBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}

function saveBest(value) {
  try { localStorage.setItem(BEST_KEY, String(value)); } catch { /* sin almacenamiento */ }
}

function renderLife() {
  $("lifeBar").src = LIFE_BAR_IMAGES[level];
}

function renderScore() {
  $("score").textContent = `Puntos: ${score}  ·  Récord: ${getBest()}`;
}

function pickNextAction() {
  // Evita repetir la misma burbuja dos veces seguidas.
  let next;
  do {
    next = Math.floor(Math.random() * ACTIONS.length);
  } while (ACTIONS.length > 1 && next === currentAction);
  currentAction = next;
  $("bubbleState").src = ACTIONS[currentAction].bubble;
}

function tickDelay() {
  return Math.max(MIN_TICK_MS, START_TICK_MS - score * TICK_STEP_MS);
}

function scheduleTick() {
  timerId = setTimeout(onTick, tickDelay());
}

function onTick() {
  if (!playing) return;
  if (level > 0) {
    level--;
    renderLife();
    scheduleTick();
  } else {
    endGame();
  }
}

function shake(el) {
  el.classList.remove("shake");
  void el.offsetWidth; // reinicia la animación
  el.classList.add("shake");
}

function handleAction(index) {
  if (!playing) return;

  if (index === currentAction) {
    score++;
    level = Math.min(MAX_LEVEL, level + 1);
    renderLife();
    renderScore();
  } else {
    level = Math.max(0, level - WRONG_PENALTY);
    renderLife();
    shake($("bubbleState"));
  }
  pickNextAction();
}

function startGame() {
  clearTimeout(timerId);
  level = MAX_LEVEL;
  score = 0;
  playing = true;

  $("chinchillaArt").src = ALIVE_IMG;
  $("bubbleState").style.visibility = "visible";
  $("restartButton").hidden = true;

  currentAction = -1;
  pickNextAction();
  renderLife();
  renderScore();
  scheduleTick();
}

function endGame() {
  playing = false;
  clearTimeout(timerId);

  if (score > getBest()) saveBest(score);
  renderScore();

  $("chinchillaArt").src = DEAD_IMG;
  $("bubbleState").style.visibility = "hidden";
  $("restartButton").hidden = false;
}

document.addEventListener("DOMContentLoaded", () => {
  ACTIONS.forEach((action, index) => {
    $(action.id).addEventListener("click", () => handleAction(index));
  });
  $("restartButton").addEventListener("click", startGame);
  startGame();
});