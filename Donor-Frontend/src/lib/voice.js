// Web Speech API helpers — speech-to-text + text-to-speech.
// Callers are expected to hide their buttons when the platform lacks support.

export function getSpeechRecognition() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function speechLang(lang) {
  return lang === "ta" ? "ta-IN" : "en-IN";
}

export function isTtsSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function speak(text, lang, { onEnd } = {}) {
  if (!isTtsSupported()) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  const utter = new SpeechSynthesisUtterance(String(text ?? ""));
  utter.lang = speechLang(lang);
  utter.rate = 1;
  const done = () => onEnd?.();
  utter.onend = done;
  utter.onerror = done;
  synth.speak(utter);
  return true;
}

export function stopSpeaking() {
  if (isTtsSupported()) window.speechSynthesis.cancel();
}
