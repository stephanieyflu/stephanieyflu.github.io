const FULL_TEXT = "Hi, I'm Stephanie";
const CHAR_DELAY_MS = 48;

/**
 * Types the hello heading after unlock; caret keeps blinking when done.
 */
export function initHelloTypewriter() {
  const h1 = document.querySelector(".hello-typewriter");
  const textEl = h1?.querySelector(".hello-typewriter__text");
  const caret = h1?.querySelector(".hello-typewriter__caret");
  if (!h1 || !textEl || !caret) return;

  let started = false;

  function run() {
    if (started) return;
    started = true;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      textEl.textContent = FULL_TEXT;
      h1.classList.add("hello-typewriter--done");
      return;
    }

    let i = 0;
    function tick() {
      if (i > FULL_TEXT.length) {
        h1.classList.add("hello-typewriter--done");
        return;
      }
      textEl.textContent = FULL_TEXT.slice(0, i);
      i += 1;
      window.setTimeout(tick, CHAR_DELAY_MS);
    }
    tick();
  }

  window.addEventListener("ipad-unlock", run, { once: true });

  const home = document.getElementById("home-screen");
  if (home && !home.hasAttribute("inert")) {
    run();
  }
}
