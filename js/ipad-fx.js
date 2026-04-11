/**
 * Micro-interactions + light easter eggs (parallax, unlock stagger, Konami, toasts).
 * Respects prefers-reduced-motion where noted.
 */

const KONAMI = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "KeyB",
  "KeyA",
];

export function initIpadFx() {
  const ipad = document.getElementById("ipad-screen");
  const wallpaper = document.querySelector(".wallpaper");
  const home = document.getElementById("home-screen");
  const desk = document.querySelector(".desk");

  if (!ipad || !wallpaper || !home) return;

  const motionOk = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* --- Wallpaper parallax (mouse / pen on unlocked home) --- */
  let moveRaf = 0;
  function applyParallax(clientX, clientY) {
    if (!motionOk()) return;
    if (home.hasAttribute("inert")) return;
    const rect = ipad.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width - 0.5;
    const ny = (clientY - rect.top) / rect.height - 0.5;
    const max = 10;
    wallpaper.style.setProperty("--fx-x", `${nx * max}px`);
    wallpaper.style.setProperty("--fx-y", `${ny * max}px`);
  }

  ipad.addEventListener(
    "pointermove",
    (e) => {
      const x = e.clientX;
      const y = e.clientY;
      if (moveRaf) return;
      moveRaf = requestAnimationFrame(() => {
        moveRaf = 0;
        applyParallax(x, y);
      });
    },
    { passive: true }
  );

  /* --- Unlock: stagger widgets + dock --- */
  window.addEventListener("ipad-unlock", () => {
    if (!motionOk()) return;
    home.classList.add("screen-inner--enter");
    window.setTimeout(() => home.classList.remove("screen-inner--enter"), 1100);
  });

  /* --- Toasts (inside screen so they sit over the dock) --- */
  let toastTimer = 0;

  function showToast(message) {
    let el = ipad.querySelector(".ipad-toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "ipad-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      ipad.appendChild(el);
    }
    el.textContent = message;
    el.classList.remove("ipad-toast--show");
    void el.offsetWidth;
    el.classList.add("ipad-toast--show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.classList.remove("ipad-toast--show"), 3200);
  }

  /* --- Konami code --- */
  let konamiStep = 0;
  window.addEventListener("keydown", (e) => {
    if (e.target && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
    if (e.code === KONAMI[konamiStep]) {
      konamiStep += 1;
      if (konamiStep === KONAMI.length) {
        konamiStep = 0;
        document.body.classList.add("egg-konami");
        window.setTimeout(() => document.body.classList.remove("egg-konami"), 10000);
        showToast("↑↑↓↓←→←→BA — respect.");
      }
    } else {
      konamiStep = e.code === KONAMI[0] ? 1 : 0;
    }
  });

  /* --- Rapid clicks on status 💭 --- */
  const emoji = document.querySelector(".status-emoji");
  let emojiHits = [];
  if (emoji) {
    emoji.style.cursor = "pointer";
    emoji.setAttribute("title", "Hmm?");
    emoji.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const t = performance.now();
      emojiHits = emojiHits.filter((x) => t - x < 2200);
      emojiHits.push(t);
      if (emojiHits.length >= 5) {
        emojiHits = [];
        showToast("💭 message received.");
      }
    });
  }

  /* --- Triple-click status title --- */
  const statusTitle = document.querySelector(".status-center");
  let titleClicks = [];
  if (statusTitle) {
    statusTitle.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      const t = performance.now();
      titleClicks = titleClicks.filter((x) => t - x < 550);
      titleClicks.push(t);
      if (titleClicks.length >= 3) {
        titleClicks = [];
        showToast("hiiii ~");
      }
    });
  }

  /* --- Idle sparkle: rare shimmer on desk (once per session, long delay) --- */
  if (motionOk() && desk) {
    try {
      if (!sessionStorage.getItem("fx-sparkle")) {
        window.setTimeout(() => {
          if (!document.body.classList.contains("egg-konami")) {
            desk.classList.add("desk--shimmer");
            window.setTimeout(() => desk.classList.remove("desk--shimmer"), 2400);
            sessionStorage.setItem("fx-sparkle", "1");
          }
        }, 14000);
      }
    } catch {
      /* storage blocked */
    }
  }
}
