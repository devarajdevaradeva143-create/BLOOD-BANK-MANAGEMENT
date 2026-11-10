// Web Speech API helpers — speech-to-text + text-to-speech.
// Native Capacitor path uses @capacitor-community/speech-recognition
// (Android SpeechRecognizer); web falls back to webkitSpeechRecognition.
import { Capacitor } from "@capacitor/core";
import { SpeechRecognition } from "@capacitor-community/speech-recognition";

export function getSpeechRecognition() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function speechLang(lang) {
  return lang === "ta" ? "ta-IN" : "en-IN";
}

export function isNativeVoice() {
  return Capacitor.isNativePlatform();
}

/** Native one-shot transcription. Resolves to the final transcript ('' if none heard). */
export async function nativeListen(lang) {
  const { available } = await SpeechRecognition.available();
  if (!available) {
    throw new Error("Speech recognition not available on this device.");
  }
  const perm = await SpeechRecognition.requestPermissions();
  if (perm?.speechRecognition !== "granted") {
    throw new Error("Microphone permission denied — allow it in app settings.");
  }
  const { matches } = await SpeechRecognition.start({
    language: speechLang(lang),
    maxResults: 1,
    partialResults: false,
    popup: false,
  });
  return (matches?.[0] ?? "").trim();
}

export async function nativeStop() {
  try {
    await SpeechRecognition.stop();
  } catch {
    /* ignore */
  }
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
