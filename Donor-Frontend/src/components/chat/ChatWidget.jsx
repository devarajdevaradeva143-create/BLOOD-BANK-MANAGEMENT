import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, X, Send, Loader2, Trash2 } from "lucide-react";
import { useLanguage } from "../../i18n/LanguageContext";
import { sendChatMessage } from "../../lib/chat";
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
  const bottomRef = useRef(null);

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

  const quickReplies = [
    { label: t("chat.q.eligibility"), text: lang === "ta" ? "நான் ரத்தம் தானம் அளிக்க தகுதியா?" : "Am I eligible to donate blood?" },
    { label: t("chat.q.process"), text: lang === "ta" ? "ரத்ததான செயல்முறை என்ன?" : "What is the blood donation process?" },
    { label: t("chat.q.register"), text: lang === "ta" ? "பதிவு எப்படி செய்வது?" : "How do I register as a donor?" },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex flex-col items-end gap-3 sm:bottom-5 sm:left-auto sm:right-5">
      {open && (
        <div className="card flex h-[min(88vh,720px)] w-full flex-col overflow-hidden shadow-2xl animate-fade-in">
          <div className="flex items-center justify-between bg-gradient-to-b from-red-600 to-red-700 px-4 py-3 text-white">
            <div>
              <p className="text-base font-bold">{t("chat.title")}</p>
              <p className="text-xs text-red-100">{t("chat.subtitle")}</p>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={handleClear}
                aria-label={t("chat.clear")}
                title={t("chat.clear")}
                className="rounded-xl p-1.5 hover:bg-white/20"
              >
                <Trash2 className="h-5 w-5" />
              </button>
              <button
                onClick={() => setOpen(false)}
                aria-label={t("chat.close")}
                className="rounded-xl p-1.5 hover:bg-white/20"
              >
                <X className="h-5 w-5" />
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

          <div className="border-t border-slate-100 px-3 pt-2 dark:border-slate-800">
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
                className="rounded-xl bg-gradient-to-b from-red-600 to-red-700 p-2.5 text-white shadow-lg shadow-red-600/25 hover:from-red-500 hover:to-red-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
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
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? t("chat.close") : t("chat.open")}
        className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-b from-red-600 to-red-700 text-white shadow-xl shadow-red-600/25 transition hover:from-red-500 hover:to-red-600 active:scale-95"
      >
        {open ? <X className="h-7 w-7" /> : <MessageCircle className="h-7 w-7" />}
      </button>
    </div>
  );
}

