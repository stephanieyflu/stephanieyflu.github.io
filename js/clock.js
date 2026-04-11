import { DOM_IDS, CLOCK_INTERVAL_MS } from "./config.js";
import { greetingForHour } from "./greetings.js";

let lastClockMinute = -1;

function setTextAndDatetime(el, text, iso) {
  if (!el) return;
  el.textContent = text;
  el.setAttribute("datetime", iso);
}

function pulseTimeOnMinuteChange(minute) {
  if (lastClockMinute !== -1 && minute === lastClockMinute) {
    return;
  }
  if (lastClockMinute !== -1 && minute !== lastClockMinute) {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const id of [DOM_IDS.clock, DOM_IDS.widgetTime]) {
        const el = document.getElementById(id);
        if (!el) continue;
        el.classList.add("time-tick");
        window.setTimeout(() => el.classList.remove("time-tick"), 520);
      }
    }
  }
  lastClockMinute = minute;
}

export function updateClock() {
  const now = new Date();
  const iso = now.toISOString();
  pulseTimeOnMinuteChange(now.getMinutes());

  const time = now.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  const date = now.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  setTextAndDatetime(document.getElementById(DOM_IDS.clock), time, iso);
  setTextAndDatetime(document.getElementById(DOM_IDS.widgetTime), time, iso);
  setTextAndDatetime(document.getElementById(DOM_IDS.lockTime), time, iso);

  const dateEl = document.getElementById(DOM_IDS.widgetDate);
  if (dateEl) dateEl.textContent = date;

  const lockDateEl = document.getElementById(DOM_IDS.lockDate);
  if (lockDateEl) lockDateEl.textContent = date;

  const greetEl = document.getElementById(DOM_IDS.greeting);
  if (greetEl) greetEl.textContent = greetingForHour(now.getHours());
}

export function startClock() {
  updateClock();
  return setInterval(updateClock, CLOCK_INTERVAL_MS);
}
