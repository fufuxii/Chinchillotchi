const LIFE_BAR_IMAGES = [
  "art/life-bar/life_bar_0.png",
  "art/life-bar/life_bar_25.png",
  "art/life-bar/life_bar_50.png",
  "art/life-bar/life_bar_75.png",
  "art/life-bar/life_bar_100.png"
];

// Sprites de la chinchilla: cada pose tiene 2 frames que se alternan.
const SPRITES = {
  default: ["art/chinchilla/chinchilla_default_1.png", "art/chinchilla/chinchilla_default_2.png"],
  eat:     ["art/chinchilla/chinchilla_eat_1.png",     "art/chinchilla/chinchilla_eat_2.png"],
  happy:   ["art/chinchilla/chinchilla_happy_1.png",   "art/chinchilla/chinchilla_happy_2.png"],
  sleep:   ["art/chinchilla/chinchilla_sleep_1.png",   "art/chinchilla/chinchilla_sleep_2.png"]
};
const DEAD_IMG = "art/chinchilla/chinchilla_dead.png";

// Eventos visuales (carpeta art/events).
const STINKY_FRAMES = [
  "art/events/chinchilla_stinky_1.png",
  "art/events/chinchilla_stinky_2.png"
];
const NIGHT_BACKGROUND = "art/events/background_night.png";

// Lo que pide la chinchilla: burbuja + pose + evento. El orden es el de los botones.
const ACTIONS = [
  { id: "buttonEat",   bubble: "art/bubble/bubble_eat.png",   pose: "eat",     event: null },
  { id: "buttonPet",   bubble: "art/bubble/bubble_pet.png",   pose: "happy",   event: null },
  { id: "buttonSleep", bubble: "art/bubble/bubble_sleep.png", pose: "sleep",   event: "night" },
  { id: "buttonWash",  bubble: "art/bubble/bubble_wash.png",  pose: "default", event: "stinky" }
];

const MAX_LEVEL = LIFE_BAR_IMAGES.length - 1; // 4
const START_TICK_MS = 2000;   // tiempo inicial entre bajadas de vida
const MIN_TICK_MS = 800;      // la dificultad nunca baja de esto
const TICK_STEP_MS = 40;      // cuánto se acorta por cada acierto
const WRONG_PENALTY = 0;      // niveles de vida que se pierden al fallar (0 = ninguno)
const ANIM_MS = 500;          // velocidad de la animación de sprites
const BEST_KEY = "chinchillotchi.best";

const $ = (id) => document.getElementById(id);

let level;          // 0..MAX_LEVEL (índice de la barra de vida)
let currentAction;  // índice en ACTIONS
let score;
let timerId = null;
let playing = false;

let pose = "default";
let frame = 0;
let stinkyActive = false;
let animTimerId = null;

// Si alguna imagen no carga, se avisa en la consola con su ruta.
document.addEventListener("error", (e) => {
  if (e.target && e.target.tagName === "IMG") {
    console.warn("No se pudo cargar la imagen:", e.target.getAttribute("src"));
  }
}, true);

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
  $("score").textContent = `POINTS: ${score}\nRECORD: ${getBest()}`;
}

function renderChinchilla() {
  const frames = SPRITES[pose];
  $("chinchillaArt").src = frames[frame % frames.length];
  if (stinkyActive) {
    $("stinkyOverlay").src = STINKY_FRAMES[frame % STINKY_FRAMES.length];
  }
}

function startAnimation() {
  clearInterval(animTimerId);
  frame = 0;
  renderChinchilla();
  animTimerId = setInterval(() => {
    frame = (frame + 1) % 2;
    renderChinchilla();
  }, ANIM_MS);
}

function stopAnimation() {
  clearInterval(animTimerId);
  animTimerId = null;
}

// name: "night" | "stinky" | null (estado normal)
function applyEvent(name) {
  document.body.classList.toggle("night", name === "night");
  stinkyActive = name === "stinky";
  $("stinkyOverlay").style.visibility = stinkyActive ? "visible" : "hidden";
}

function preloadImages() {
  const all = [
    ...Object.values(SPRITES).flat(),
    ...STINKY_FRAMES,
    NIGHT_BACKGROUND,
    ...ACTIONS.map((a) => a.bubble),
    ...LIFE_BAR_IMAGES,
    DEAD_IMG
  ];
  all.forEach((src) => {
    const img = new Image();
    img.onerror = () => console.warn("No se pudo cargar la imagen:", src);
    img.src = src;
  });
}

function pickNextAction() {
  // Evita repetir la misma petición dos veces seguidas.
  let next;
  do {
    next = Math.floor(Math.random() * ACTIONS.length);
  } while (ACTIONS.length > 1 && next === currentAction);
  currentAction = next;

  const action = ACTIONS[currentAction];
  $("bubbleState").src = action.bubble;
  pose = action.pose;
  applyEvent(action.event);
  renderChinchilla();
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

  $("bubbleState").style.visibility = "visible";
  $("lifeBar").style.visibility = "visible";
  $("restartButton").hidden = true;

  currentAction = -1;
  pose = "default";
  startAnimation();
  pickNextAction();
  renderLife();
  renderScore();
  scheduleTick();
}

function endGame() {
  playing = false;
  clearTimeout(timerId);
  stopAnimation();

  if (score > getBest()) saveBest(score);
  renderScore();

  applyEvent(null);
  $("chinchillaArt").src = DEAD_IMG;
  $("bubbleState").style.visibility = "hidden";
  $("lifeBar").style.visibility = "hidden"; // el botón ocupa su lugar
  $("restartButton").hidden = false;
}

document.addEventListener("DOMContentLoaded", () => {
  ACTIONS.forEach((action, index) => {
    $(action.id).addEventListener("click", () => handleAction(index));
  });
  $("restartButton").addEventListener("click", startGame);
  $("startButton").addEventListener("click", () => {
    $("startScreen").hidden = true;
    $("main").classList.remove("waiting");
    startGame();
  });
  preloadImages();
  $("startButton").focus(); // Enter o Espacio también inician
});