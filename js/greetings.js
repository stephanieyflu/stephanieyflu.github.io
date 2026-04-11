/** Time-of-day line shown under the date widget */
export function greetingForHour(h) {
  if (h >= 5 && h < 12) return "good morning :)";
  if (h >= 12 && h < 17) return "afternoon check-in: drink water pls";
  if (h >= 17 && h < 23) return "dinner time :D";
  return "why are you awake... go sleep";
}
