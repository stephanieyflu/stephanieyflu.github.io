import { DOM_IDS } from "./config.js";

const UNLOCK_MS = 520;
/** Minimum upward distance (px) to unlock */
const DISTANCE_THRESHOLD = 56;
/** Upward velocity (px/ms) — quick flick unlocks even if distance is a bit short */
const VELOCITY_THRESHOLD = 0.42;
/** Max “straight” drag before rubber-band */
const MAX_PULL_RATIO = 0.42;
const RUBBER = 0.22;
const VELOCITY_WINDOW_MS = 140;

/**
 * Swipe up on the lock screen to reveal the homescreen (every page load).
 * Drag follows the pointer with rubber-band; release completes or springs back.
 */
export function initLockScreen() {
  const ipad = document.getElementById(DOM_IDS.ipadScreen);
  const lock = document.getElementById(DOM_IDS.lockScreen);
  const home = document.getElementById(DOM_IDS.homeScreen);

  if (!ipad || !lock || !home) return;

  let revealed = false;
  let homeShown = false;
  let startY = 0;
  let dragging = false;
  let activePointerId = null;
  let samples = [];

  function revealHome() {
    if (homeShown) return;
    homeShown = true;
    ipad.classList.add("is-unlocked");
    lock.hidden = true;
    window.dispatchEvent(new CustomEvent("ipad-unlock", { bubbles: true }));
  }

  function revealHomeSoon() {
    window.setTimeout(() => revealHome(), UNLOCK_MS);
  }

  function applyUnlockedState(animated) {
    if (revealed) return;
    revealed = true;

    home.removeAttribute("inert");
    lock.setAttribute("aria-hidden", "true");
    lock.classList.remove("is-dragging");
    lock.style.removeProperty("--lock-pull");

    if (!animated) {
      revealHome();
      return;
    }

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      revealHome();
      return;
    }

    lock.classList.add("is-leaving");
    lock.addEventListener("transitionend", () => revealHome(), { once: true });
    revealHomeSoon();
  }

  function rubberClamp(delta) {
    if (delta <= 0) return 0;
    const max = Math.min(lock.offsetHeight * MAX_PULL_RATIO, 380);
    if (delta <= max) return delta;
    return max + (delta - max) * RUBBER;
  }

  function velocityFromSamples() {
    if (samples.length < 2) return 0;
    const first = samples[0];
    const last = samples[samples.length - 1];
    const dt = last.t - first.t;
    if (dt < 1) return 0;
    return (first.y - last.y) / dt;
  }

  function setPull(delta) {
    const pull = rubberClamp(delta);
    lock.style.setProperty("--lock-pull", `${pull}px`);
  }

  function endDrag(clientY) {
    const delta = startY - clientY;
    const vel = velocityFromSamples();
    const shouldUnlock = delta >= DISTANCE_THRESHOLD || vel >= VELOCITY_THRESHOLD;

    dragging = false;
    activePointerId = null;
    samples = [];
    lock.classList.remove("is-dragging");

    if (shouldUnlock && !revealed) {
      lock.style.removeProperty("--lock-pull");
      applyUnlockedState(true);
      return;
    }

    lock.style.setProperty("--lock-pull", "0px");
  }

  function onPointerMove(e) {
    if (!dragging || e.pointerId !== activePointerId || revealed) return;
    e.preventDefault();

    const delta = startY - e.clientY;
    setPull(delta);

    const now = performance.now();
    samples.push({ y: e.clientY, t: now });
    samples = samples.filter((s) => now - s.t <= VELOCITY_WINDOW_MS);
  }

  function onPointerUp(e) {
    if (e.pointerId !== activePointerId) return;
    lock.removeEventListener("pointermove", onPointerMove);
    lock.removeEventListener("pointerup", onPointerUp);
    lock.removeEventListener("pointercancel", onPointerCancel);

    try {
      lock.releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }

    if (!dragging || revealed) return;
    endDrag(e.clientY);
  }

  function onPointerCancel(e) {
    onPointerUp(e);
  }

  home.setAttribute("inert", "");

  if (!window.PointerEvent) {
    legacyTouchUnlock();
    return;
  }

  lock.addEventListener(
    "pointerdown",
    (e) => {
      if (revealed || e.button !== 0) return;
      if (!lock.contains(e.target)) return;

      e.preventDefault();
      dragging = true;
      activePointerId = e.pointerId;
      startY = e.clientY;
      samples = [{ y: e.clientY, t: performance.now() }];

      lock.classList.add("is-dragging");
      try {
        lock.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }

      lock.addEventListener("pointermove", onPointerMove, { passive: false });
      lock.addEventListener("pointerup", onPointerUp);
      lock.addEventListener("pointercancel", onPointerCancel);
    },
    { passive: false }
  );

  /** Basic swipe without live drag (older engines) */
  function legacyTouchUnlock() {
    let legacyStart = null;

    lock.addEventListener("touchstart", (e) => {
      if (revealed) return;
      legacyStart = e.touches[0].clientY;
    });

    lock.addEventListener(
      "touchend",
      (e) => {
        if (revealed || legacyStart == null) return;
        const delta = legacyStart - e.changedTouches[0].clientY;
        legacyStart = null;
        if (delta > DISTANCE_THRESHOLD) applyUnlockedState(true);
      },
      { passive: true }
    );

    lock.addEventListener("touchcancel", () => {
      legacyStart = null;
    });
  }
}
