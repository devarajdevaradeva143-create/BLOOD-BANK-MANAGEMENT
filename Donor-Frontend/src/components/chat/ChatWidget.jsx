import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MessageCircle, X, Send, Loader2, Trash2, Mic, Volume2, VolumeX } from "lucide-react";
import { useLanguage } from "../../i18n/LanguageContext";
import { sendChatMessage } from "../../lib/chat";
import { setBackInterceptor, clearBackInterceptor } from "../../lib/backInterceptor";
import { getSpeechRecognition, isNativeVoice, isTtsSupported, nativeListen, nativeStop, speak, speechLang, stopSpeaking } from "../../lib/voice";
import { isNativeApp } from "../../lib/platform";
import chatDict from "../../i18n/dictionaries/chat";

const STORAGE_KEY = "donor-chat-history-v1";
const GREETINGS = [chatDict["chat.greeting"].en, chatDict["chat.greeting"].ta];
const isGreeting = (m) => !m?.content || GREETINGS.includes(m.content);

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.slice(-20) : [];
  } catch {
    return [];
  }
}

export default function ChatWidget() {
  const { lang, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState(() => [
    { role: "assistant", content: t("chat.greeting") },
    ...loadHistory().filter((m) => !isGreeting(m)),
  ]);
  const [listening, setListening] = useState(false);
  const [speakingKey, setSpeakingKey] = useState(null);
  const [voiceError, setVoiceError] = useState(null);
  const recognitionRef = useRef(null);
  const bottomRef = useRef(null);
  const location = useLocation();

  // Stop speech + mic when the widget unmounts.
  useEffect(
    () => () => {
      stopSpeaking();
      nativeStop();
      try {
        recognitionRef.current?.stop();
      } catch {
        /* ignore */
      }
    },
    []
  );

  const closeChat = () => {
    stopSpeaking();
    nativeStop();
    setSpeakingKey(null);
    setVoiceError(null);
    try {
      recognitionRef.current?.stop();
    } catch {
      /* ignore */
    }
    setListening(false);
    setOpen(false);
  };

  // Close the chat on navigation so the full-screen panel doesn't
  // stay stuck on top of the destination page (e.g. footer links).
  useEffect(() => {
    closeChat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Android hardware Back: close the chat first instead of leaving the page.
  useEffect(() => {
    if (!open) return undefined;
    setBackInterceptor(closeChat);
    return () => clearBackInterceptor(closeChat);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Persist history only (greeting is re-added on mount), avoid duplicates
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(messages.filter((m) => !isGreeting(m)).slice(-20))
      );
    } catch {
      /* ignore */
    }
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, open]);

  function handleClear() {
    if (sending) return;
    stopSpeaking();
    setSpeakingKey(null);
    setMessages([{ role: "assistant", content: t("chat.greeting") }]);
    setInput("");
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  async function send(text) {
    const content = String(text ?? input).trim();
    if (!content || sending) return;
    const next = [...messages, { role: "user", content: content.slice(0, 2000) }];
    setMessages(next);
    setInput("");
    setSending(true);
    try {
      const data = await sendChatMessage(
        next.filter((m) => m.role === "user" || m.role === "assistant").slice(-10),
        { lang, page: "donor" }
      );
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply, fallback: data.fallback }]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: e?.message || "Chat failed. Please try again." },
      ]);
    } finally {
      setSending(false);
    }
  }

  async function toggleMic() {
    // Native (Android/iOS) — Android SpeechRecognizer via plugin
    if (isNativeVoice()) {
      if (listening) {
        await nativeStop();
        setListening(false);
        return;
      }
      setListening(true);
      setVoiceError(null);
      try {
        const heard = await nativeListen(lang);
        if (heard) {
          setInput((prev) => (prev ? `${prev} ${heard}` : heard));
        } else {
          setVoiceError(t("chat.voiceError"));
        }
      } catch (e) {
        setVoiceError(String(e?.message || t("chat.voiceError")));
      } finally {
        setListening(false);
      }
      return;
    }

    const Ctor = getSpeechRecognition();
    if (!Ctor) return;
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        /* ignore */
      }
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = speechLang(lang);
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const heard = Array.from(event.results ?? [])
          .map((r) => r?.[0]?.transcript ?? "")
          .join(" ")
          .trim();
        if (heard) setInput((prev) => (prev ? `${prev} ${heard}` : heard));
      };
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  }

  function readAloud(text, key) {
    if (!isTtsSupported()) return;
    if (speakingKey === key) {
      stopSpeaking();
      setSpeakingKey(null);
      return;
    }
    if (speak(text, lang, { onEnd: () => setSpeakingKey(null) })) {
      setSpeakingKey(key);
    }
  }

  const micSupported = isNativeVoice() || !!getSpeechRecognition();
  const ttsSupported = isTtsSupported();
  const native = isNativeApp();

  const panelCls = native
    ? "card fixed inset-0 z-[60] flex h-dvh w-full flex-col overflow-hidden rounded-none border-0 shadow-2xl animate-scale-in sm:static sm:z-auto sm:h-[min(82vh,700px)] sm:w-[min(94vw,520px)] sm:rounded-2xl sm:border"
    : "card flex h-[min(84vh,720px)] w-full flex-col overflow-hidden shadow-2xl animate-fade-in sm:h-[min(88vh,720px)]";

  const containerCls = native
    ? "fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-0 right-0 z-50 flex flex-col items-end gap-2 sm:bottom-5 sm:left-auto sm:right-5 sm:gap-3"
    : "fixed bottom-[calc(0.5rem+env(safe-area-inset-bottom,0px))] left-0 right-0 z-50 flex flex-col items-end gap-3 sm:bottom-5 sm:left-auto sm:right-5";

  const fabCls = native
    ? `${open ? "hidden sm:flex" : "flex"} m-2 h-14 w-14 items-center justify-center rounded-full bg-gradient-to-b from-red-600 to-red-700 text-white shadow-lg shadow-red-600/30 transition hover:from-red-500 hover:to-red-600 active:scale-95 sm:m-0 sm:h-16 sm:w-16`
    : "m-2 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-b from-red-600 to-red-700 text-white shadow-xl shadow-red-600/25 transition hover:from-red-500 hover:to-red-600 active:scale-95 sm:m-0";

  const quickReplies = [
    { label: t("chat.q.eligibility"), text: lang === "ta" ? "நான் ரத்தம் தானம் அளிக்க தகுதியா?" : "Am I eligible to donate blood?" },
    { label: t("chat.q.process"), text: lang === "ta" ? "ரத்ததான செயல்முறை என்ன?" : "What is the blood donation process?" },
    { label: t("chat.q.register"), text: lang === "ta" ? "பதிவு எப்படி செய்வது?" : "How do I register as a donor?" },
  ];

  return (
    <div className={containerCls}>
      {open && (
        <div className={panelCls}>
          <div className="flex items-center justify-between bg-gradient-to-r from-red-600 to-red-700 px-4 py-3 pt-[calc(0.75rem+env(safe-area-inset-top))] text-white sm:pt-3">
            <div className="min-w-0">
              <p className="truncate text-base font-bold">{t("chat.title")}</p>
              <p className="truncate text-xs text-red-100">{t("chat.subtitle")}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                onClick={handleClear}
                aria-label={t("chat.clear")}
                title={t("chat.clear")}
                disabled={sending}
                className="flex h-12 w-12 items-center justify-center rounded-xl hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-6 w-6" />
              </button>
              <button
                onClick={closeChat}
                aria-label={t("chat.close")}
                className="flex h-12 w-12 items-center justify-center rounded-xl hover:bg-white/20"
              >
                <X className="h-7 w-7" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-gradient-to-b from-red-600 to-red-700 text-white rounded-br-md"
                      : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 rounded-bl-md"
                  }`}
                >
                  {m.content}
                  {m.fallback && (
                    <p className="mt-1 text-[11px] opacity-70">{t("chat.offline")}</p>
                  )}
                </div>
                {m.role === "assistant" && ttsSupported && (
                  <button
                    type="button"
                    onClick={() => readAloud(m.content, i)}
                    aria-label={speakingKey === i ? t("chat.stopRead") : t("chat.read")}
                    title={speakingKey === i ? t("chat.stopRead") : t("chat.read")}
                    className={`ml-1 flex h-10 w-10 shrink-0 items-center justify-center self-end rounded-full transition sm:h-8 sm:w-8 ${
                      speakingKey === i
                        ? "bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400"
                        : "text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
                    }`}
                  >
                    {speakingKey === i ? (
                      <VolumeX className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl bg-slate-100 px-3 py-2 text-sm dark:bg-slate-800">
                  <Loader2 className="h-4 w-4 animate-spin" /> …
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-slate-200/80 px-3 pt-2 pb-[env(safe-area-inset-bottom)] dark:border-slate-800">
            <div className="flex flex-wrap gap-1.5 pb-2">
              {quickReplies.map((q) => (
                <button
                  key={q.label}
                  onClick={() => send(q.text)}
                  disabled={sending}
                  className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                >
                  {q.label}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="flex items-center gap-2 pb-3"
            >
              {micSupported && (
                <button
                  type="button"
                  onClick={toggleMic}
                  aria-label={listening ? t("chat.listening") : t("chat.voice")}
                  title={listening ? t("chat.listening") : t("chat.voice")}
                  aria-pressed={listening}
                  className={`shrink-0 rounded-xl p-3 transition sm:p-2.5 ${
                    listening
                      ? "bg-red-600 text-white animate-pulse"
                      : "text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <Mic className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("chat.placeholder")}
                maxLength={2000}
                className="input-base flex-1 px-3 py-2 text-base"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send"
                className="rounded-xl bg-gradient-to-b from-red-600 to-red-700 p-3 text-white shadow-lg shadow-red-600/25 transition hover:from-red-500 hover:to-red-600 disabled:cursor-not-allowed disabled:opacity-50 sm:p-2.5"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
            {voiceError && (
              <p className="pb-1 text-center text-[11px] font-medium text-red-500">
                {voiceError}
              </p>
            )}
            <p className="pb-2 text-center text-[11px] text-slate-400">
              <Link to="/faq" className="underline hover:text-red-600">FAQ</Link>
              {" · "}
              <Link to="/eligibility" className="underline hover:text-red-600">
                {lang === "ta" ? "தகுதி" : "Eligibility"}
              </Link>
              {" · "}
              <Link to="/process" className="underline hover:text-red-600">
                {lang === "ta" ? "செயல்முறை" : "Process"}
              </Link>
            </p>
          </div>
        </div>
      )}

      <button
        onClick={() => (open ? closeChat() : setOpen(true))}
        aria-label={open ? t("chat.close") : t("chat.open")}
        className={fabCls}
      >
        {open ? (
          <X className="h-6 w-6 sm:h-7 sm:w-7" />
        ) : (
          <MessageCircle className="h-6 w-6 sm:h-7 sm:w-7" />
        )}
      </button>
    </div>
  );
}

