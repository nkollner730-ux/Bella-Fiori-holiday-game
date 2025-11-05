// === CONFIGURABLE ODDS TABLE ===
// You can tweak the weights to change the odds.
// Example: 5% is most common, 20% is rare.
const PRIZES = [
  { label: "5%",  value: 5,  weight: 30 },
  { label: "10%", value: 10, weight: 25 },
  { label: "12%", value: 12, weight: 15 },
  { label: "15%", value: 15, weight: 15 },
  { label: "18%", value: 18, weight: 10 },
  { label: "20%", value: 20, weight: 5  }
];

// === ONE PLAY PER DAY SETTINGS ===
const STORAGE_KEY = "bf_holiday_game";
const PLAY_LOCK_HOURS = 24; // effectively "per day" using local date checks

// DOM elements
const giftBtn = document.getElementById("giftBtn");
const gameCard = document.getElementById("gameCard");
const resultCard = document.getElementById("resultCard");
const lockedCard = document.getElementById("lockedCard");
const percentBurst = document.getElementById("percentBurst");
const resultTitle = document.getElementById("resultTitle");
const codeSpan = document.getElementById("codeSpan");
const expiresSpan = document.getElementById("expiresSpan");
const lockedCodeSpan = document.getElementById("lockedCodeSpan");
const lockedExpiresSpan = document.getElementById("lockedExpiresSpan");
const againBtn = document.getElementById("againBtn");
const yearSpan = document.getElementById("yearSpan");
const brandResetTarget = document.getElementById("brandResetTarget");

yearSpan.textContent = new Date().getFullYear();

// Weighted random selection
function drawPrize() {
  const total = PRIZES.reduce((a, p) => a + p.weight, 0);
  let roll = Math.random() * total;
  for (const p of PRIZES) {
    if ((roll -= p.weight) <= 0) return p;
  }
  return PRIZES[0];
}

// Simple daily lock: compares yyyy-mm-dd
function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null;
  } catch {
    return null;
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function makeCode(discount) {
  // Generates a short code tied to the day and discount (helps staff verify)
  const base = btoa(`${todayKey()}|${discount}|${Math.random().toString(36).slice(2,8)}`)
    .replace(/[^A-Z0-9]/gi, "")
    .slice(0, 8)
    .toUpperCase();
  return base;
}

// Show locked state if already played today
function checkLocked() {
  const state = loadState();
  if (!state) return false;
  if (state.date === todayKey()) {
    gameCard.classList.add("hidden");
    resultCard.classList.add("hidden");
    lockedCard.classList.remove("hidden");
    lockedCodeSpan.textContent = state.code || "—";
    lockedExpiresSpan.textContent = "Valid for " + state.discount + "% off today only";
    return true;
  }
  return false;
}

// Handle play
giftBtn.addEventListener("click", () => {
  if (checkLocked()) return;

  // Draw a prize
  const prize = drawPrize();
  const code = makeCode(prize.value);

  // Persist
  const state = {
    date: todayKey(),
    discount: prize.value,
    code,
    ts: Date.now()
  };
  saveState(state);

  // Show result
  percentBurst.textContent = prize.label;
  resultTitle.textContent = "You got...";
  codeSpan.textContent = code;
  expiresSpan.textContent = `Valid today only for ${prize.value}% off`;

  gameCard.classList.add("hidden");
  lockedCard.classList.add("hidden");
  resultCard.classList.remove("hidden");
});

// Hidden staff reset: press & hold brand for 3 seconds
let pressTimer = null;
brandResetTarget.addEventListener("mousedown", () => {
  pressTimer = setTimeout(() => {
    const ok = confirm("Staff reset:\n\nThis clears today's play lock on this device. Continue?");
    if (ok) {
      localStorage.removeItem(STORAGE_KEY);
      alert("Reset complete. You can play again now.");
      window.location.reload();
    }
  }, 3000);
});

brandResetTarget.addEventListener("mouseup", () => clearTimeout(pressTimer));
brandResetTarget.addEventListener("mouseleave", () => clearTimeout(pressTimer));
brandResetTarget.addEventListener("touchstart", () => {
  pressTimer = setTimeout(() => {
    const ok = confirm("Staff reset:\n\nThis clears today's play lock on this device. Continue?");
    if (ok) {
      localStorage.removeItem(STORAGE_KEY);
      alert("Reset complete. You can play again now.");
      window.location.reload();
    }
  }, 3000);
}, {passive: true});
brandResetTarget.addEventListener("touchend", () => clearTimeout(pressTimer));

// On load: if already played today, show locked card
window.addEventListener("load", () => {
  if (!checkLocked()) {
    gameCard.classList.remove("hidden");
    resultCard.classList.add("hidden");
  }
});
