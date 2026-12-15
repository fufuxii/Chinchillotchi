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
const WRONG_PENALTY = 1;      // niveles de vida que se pierden al fallar (0 = ninguno)
const ANIM_MS = 500;          // velocidad de la animación de sprites
const COMBO_STEP = 3;         // aciertos seguidos necesarios para subir el multiplicador
const MAX_MULTIPLIER = 5;     // multiplicador máximo (x5)
const BEST_KEY = "chinchillotchi.best";

// Teclado: teclas 1-4 = botones de acción, en el mismo orden que ACTIONS.
const KEY_ACTIONS = { "1": 0, "2": 1, "3": 2, "4": 3 };

const $ = (id) => document.getElementById(id);

let level;          // 0..MAX_LEVEL (índice de la barra de vida)
let currentAction;  // índice en ACTIONS
let score;
let hits;           // aciertos totales de la partida (marca la dificultad)
let streak;         // aciertos seguidos (combo)
let timerId = null;
let playing = false;
let paused = false;
let tickDelayMs = 0;
let tickStartedAt = 0;
let remainingMs = 0;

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

// x1 al empezar; sube cada COMBO_STEP aciertos seguidos hasta MAX_MULTIPLIER.
function multiplier() {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(streak / COMBO_STEP));
}

function renderCombo(pop = false) {
  const el = $("combo");
  el.textContent = `STREAK: ${streak}\nBONUS: x${multiplier()}`;
  el.classList.toggle("hot", multiplier() > 1);
  if (pop) {
    el.classList.remove("pop");
    void el.offsetWidth; // reinicia la animación
    el.classList.add("pop");
  }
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
  // La dificultad depende de los aciertos, no de los puntos (así el combo no la dispara).
  return Math.max(MIN_TICK_MS, START_TICK_MS - hits * TICK_STEP_MS);
}

function scheduleTick(ms = tickDelay()) {
  tickDelayMs = ms;
  tickStartedAt = performance.now();
  timerId = setTimeout(onTick, ms);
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
  if (!playing || paused) return;

  if (index === currentAction) {
    const before = multiplier();
    streak++;
    hits++;
    score += multiplier();
    level = Math.min(MAX_LEVEL, level + 1);
    renderLife();
    renderScore();
    renderCombo(multiplier() > before);
  } else {
    // Fallar rompe la racha.
    streak = 0;
    renderCombo();
    // Fallar penaliza: si no queda vida suficiente, la partida termina.
    if (level - WRONG_PENALTY < 0) {
      endGame();
      return;
    }
    level -= WRONG_PENALTY;
    renderLife();
    shake($("lifeBar"));
    shake($("bubbleState"));
  }
  pickNextAction();
}

function startGame() {
  clearTimeout(timerId);
  level = MAX_LEVEL;
  score = 0;
  hits = 0;
  streak = 0;
  playing = true;
  paused = false;
  $("pauseScreen").hidden = true;
  $("main").classList.remove("paused");

  $("bubbleState").style.visibility = "visible";
  $("lifeBar").style.visibility = "visible";
  $("restartButton").hidden = true;

  currentAction = -1;
  pose = "default";
  startAnimation();
  pickNextAction();
  renderLife();
  renderScore();
  renderCombo();
  scheduleTick();
}

function pauseGame() {
  paused = true;
  clearTimeout(timerId);
  remainingMs = Math.max(0, tickDelayMs - (performance.now() - tickStartedAt));
  stopAnimation();
  $("pauseScreen").hidden = false;
  $("main").classList.add("paused");
  $("resumeButton").focus();
}

function resumeGame() {
  paused = false;
  $("pauseScreen").hidden = true;
  $("main").classList.remove("paused");
  startAnimation();
  scheduleTick(Math.max(remainingMs, 200));
}

function togglePause() {
  if (!playing) return;
  if (paused) {
    resumeGame();
  } else {
    pauseGame();
  }
}

function pressEffect(index) {
  const button = $(ACTIONS[index].id);
  button.classList.add("pressed");
  setTimeout(() => button.classList.remove("pressed"), 100);
}

document.addEventListener("keydown", (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;

  if (e.key in KEY_ACTIONS) {
    if (playing && !paused) {
      pressEffect(KEY_ACTIONS[e.key]);
      handleAction(KEY_ACTIONS[e.key]);
    }
  } else if (e.key === "p" || e.key === "P" || e.key === "Escape") {
    togglePause();
  }
});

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
  $("restartButton").focus(); // Enter o Espacio reinician
}

document.addEventListener("DOMContentLoaded", () => {
  ACTIONS.forEach((action, index) => {
    $(action.id).addEventListener("click", () => handleAction(index));
  });
  $("restartButton").addEventListener("click", startGame);
  $("resumeButton").addEventListener("click", resumeGame);
  $("startButton").addEventListener("click", () => {
    $("startScreen").hidden = true;
    $("main").classList.remove("waiting");
    startGame();
  });
  preloadImages();
  $("startButton").focus(); // Enter o Espacio también inician
});