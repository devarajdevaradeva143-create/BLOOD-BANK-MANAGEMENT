import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { MessageCircle, X, Send, Loader2, Trash2, Mic, Volume2, VolumeX } from 'lucide-react'
import { useLanguage } from '../../context/useLanguage'
import { sendChatMessage } from '../../lib/chat'
import { setBackInterceptor, clearBackInterceptor } from '../../lib/backInterceptor'
import { isNativeApp } from '../../lib/platform'
import { getSpeechRecognition, isNativeVoice, isTtsSupported, nativeListen, nativeStop, speak, speechLang, stopSpeaking } from '../../lib/voice'

const STORAGE_KEY = 'request-chat-history-v1'

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr.slice(-20) : []
  } catch {
    return []
  }
}

const STRINGS = {
  en: {
    title: 'Blood Request Assistant',
    subtitle: 'Request • Availability • Emergency',
    placeholder: 'Ask about requesting blood…',
    open: 'Open chat',
    close: 'Close chat',
    clear: 'Clear chat',
    greeting: 'Hi! I can help with blood requests, availability, and emergency steps.',
    q1: 'How to request?',
    q1text: 'How do I request blood?',
    q2: 'Check availability?',
    q2text: 'How do I check blood availability?',
    q3: 'Emergency?',
    q3text: 'What to do in a blood emergency?',
    offline: 'Offline answer (AI key not set). See FAQ page.',
    voice: 'Voice input',
    voiceError: "Couldn't hear you — check the mic permission and try again.",
    listening: 'Listening…',
    read: 'Read aloud',
    stopRead: 'Stop reading',
  },
  ta: {
    title: 'இரத்த கோரிக்கை உதவியாளர்',
    subtitle: 'கோரிக்கை • இருப்பு • அவசரம்',
    placeholder: 'இரத்தம் கோருவது பற்றி கேளுங்கள்…',
    open: 'அரட்டையைத் திற',
    close: 'அரட்டையை மூடு',
    clear: 'அரட்டையை அழி',
    greeting: 'வணக்கம்! இரத்த கோரிக்கை, இருப்பு, அவசர வழிகளில் உதவுவேன்.',
    q1: 'கோருவது எப்படி?',
    q1text: 'இரத்தம் எவ்வாறு கோருவது?',
    q2: 'இருப்பு சரிபார்ப்பு?',
    q2text: 'இரத்த இருப்பை எவ்வாறு சரிபார்ப்பது?',
    q3: 'அவசரம்?',
    q3text: 'இரத்த அவசரநிலையில் என்ன செய்ய வேண்டும்?',
    offline: 'ஆஃப்லைன் பதில் (AI விசை இல்லை). FAQ பக்கத்தைப் பார்க்கவும்.',
    voice: 'குரல் பதிவு',
    voiceError: 'கேட்கவில்லை — mic permission சரிபார்த்து மீண்டும் முயற்சி செய்யுங்கள்.',
    listening: 'கேட்கிறது…',
    read: 'சத்தமாகப் படியுங்கள்',
    stopRead: 'வாசிப்பதை நிறுத்து',
  },
}

export default function ChatWidget() {
  const { lang } = useLanguage()
  const s = STRINGS[lang] || STRINGS.en
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [messages, setMessages] = useState(() => [
    { role: 'assistant', content: STRINGS[lang]?.greeting || STRINGS.en.greeting },
    ...loadHistory().filter(
      (m) => m?.content && m.content !== STRINGS.en.greeting && m.content !== STRINGS.ta.greeting,
    ),
  ])
  const bottomRef = useRef(null)
  const location = useLocation()
  const [listening, setListening] = useState(false)
  const [speakingKey, setSpeakingKey] = useState(null)
  const [voiceError, setVoiceError] = useState(null)
  const recognitionRef = useRef(null)

  // Stop speech + mic when the widget unmounts.
  useEffect(() => () => {
    stopSpeaking()
    nativeStop()
    try {
      recognitionRef.current?.stop()
    } catch {
      /* ignore */
    }
  }, [])

  const closeChat = () => {
    stopSpeaking()
    nativeStop()
    setSpeakingKey(null)
    setVoiceError(null)
    try {
      recognitionRef.current?.stop()
    } catch {
      /* ignore */
    }
    setListening(false)
    setOpen(false)
  }

  // Close the chat on navigation so the full-screen panel doesn't
  // stay stuck on top of the destination page (e.g. footer links).
  useEffect(() => {
    closeChat()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname])

  // Android hardware Back: close the chat first instead of leaving the page.
  useEffect(() => {
    if (!open) return undefined
    setBackInterceptor(closeChat)
    return () => clearBackInterceptor(closeChat)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(
          messages
            .filter((m) => m?.content && m.content !== STRINGS.en.greeting && m.content !== STRINGS.ta.greeting)
            .slice(0, 20),
        ),
      )
    } catch {
      /* ignore */
    }
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, open])

  async function send(text) {
    const content = String(text ?? input).trim()
    if (!content || sending) return
    const next = [...messages, { role: 'user', content: content.slice(0, 2000) }]
    setMessages(next)
    setInput('')
    setSending(true)
    try {
      const data = await sendChatMessage(
        next.filter((m) => m.role === 'user' || m.role === 'assistant').slice(-10),
        { lang, page: 'request' },
      )
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply, fallback: data.fallback }])
    } catch (e) {
      setMessages((prev) => [...prev, { role: 'assistant', content: e?.message || 'Chat failed. Please try again.' }])
    } finally {
      setSending(false)
    }
  }

  async function toggleMic() {
    // Native (Android) — Android SpeechRecognizer via plugin
    if (isNativeVoice()) {
      if (listening) {
        await nativeStop()
        setListening(false)
        return
      }
      setListening(true)
      setVoiceError(null)
      try {
        const heard = await nativeListen(lang)
        if (heard) {
          setInput((prev) => (prev ? `${prev} ${heard}` : heard))
        } else {
          setVoiceError(s.voiceError)
        }
      } catch (e) {
        setVoiceError(String(e?.message || s.voiceError))
      } finally {
        setListening(false)
      }
      return
    }

    const Ctor = getSpeechRecognition()
    if (!Ctor) return
    if (listening) {
      try {
        recognitionRef.current?.stop()
      } catch {
        /* ignore */
      }
      return
    }
    try {
      const rec = new Ctor()
      rec.lang = speechLang(lang)
      rec.interimResults = false
      rec.maxAlternatives = 1
      rec.onresult = (event) => {
        const heard = Array.from(event.results ?? [])
          .map((r) => r?.[0]?.transcript ?? '')
          .join(' ')
          .trim()
        if (heard) setInput((prev) => (prev ? `${prev} ${heard}` : heard))
      }
      rec.onend = () => setListening(false)
      rec.onerror = () => setListening(false)
      recognitionRef.current = rec
      setListening(true)
      rec.start()
    } catch {
      setListening(false)
    }
  }

  function readAloud(text, key) {
    if (!isTtsSupported()) return
    if (speakingKey === key) {
      stopSpeaking()
      setSpeakingKey(null)
      return
    }
    if (speak(text, lang, { onEnd: () => setSpeakingKey(null) })) {
      setSpeakingKey(key)
    }
  }

  const micSupported = isNativeVoice() || !!getSpeechRecognition()
  const ttsSupported = isTtsSupported()

  const quickReplies = [
    { label: s.q1, text: s.q1text },
    { label: s.q2, text: s.q2text },
    { label: s.q3, text: s.q3text },
  ]

  function clearChat() {
    setSending(false)
    setInput('')
    stopSpeaking()
    setSpeakingKey(null)
    setMessages([{ role: 'assistant', content: s.greeting }])
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
  }

  const native = isNativeApp()

  const panelCls = native
    ? 'card fixed inset-0 z-[60] flex h-dvh w-full flex-col overflow-hidden rounded-none border-0 shadow-2xl animate-scale-in sm:static sm:z-auto sm:h-[min(82vh,700px)] sm:w-[min(94vw,520px)] sm:rounded-2xl sm:border'
    : 'card flex h-[min(60dvh,480px)] w-full flex-col overflow-hidden shadow-2xl animate-fade-in sm:h-[min(70dvh,560px)] sm:w-[min(94vw,520px)] sm:self-end lg:h-[min(82vh,700px)]'

  const containerCls = native
    ? 'fixed bottom-[calc(4.5rem+var(--sa-bottom))] left-0 right-0 z-50 flex flex-col items-end gap-2 lg:bottom-5 lg:left-auto lg:right-5 lg:gap-3'
    : 'fixed bottom-[calc(4.5rem+var(--sa-bottom))] left-0 right-0 z-50 flex flex-col items-end gap-3 lg:bottom-5 lg:left-auto lg:right-5'

  const fabCls = native
    ? `${open ? 'hidden lg:flex' : 'flex'} m-2 h-14 w-14 items-center justify-center rounded-full bg-gradient-to-b from-red-600 to-red-700 text-white shadow-lg shadow-red-600/30 transition hover:from-red-500 hover:to-red-600 active:scale-95 lg:m-0 lg:h-16 lg:w-16`
    : 'flex m-2 h-14 w-14 items-center justify-center rounded-full bg-gradient-to-b from-red-600 to-red-700 text-white shadow-xl shadow-red-600/25 transition hover:from-red-500 hover:to-red-600 active:scale-95 lg:m-0 lg:h-16 lg:w-16'

  return (
    <div className={containerCls}>
      {open && (
        <div className={panelCls}>
          <div className="flex items-center justify-between bg-gradient-to-r from-red-600 to-red-700 px-4 py-3 pt-[calc(0.75rem+var(--sa-top))] text-white sm:pt-3">
            <div>
              <p className="text-base font-bold">{s.title}</p>
              <p className="text-xs text-red-100">{s.subtitle}</p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearChat}
                aria-label={s.clear}
                title={s.clear}
                className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-white/20 sm:h-12 sm:w-12"
              >
                <Trash2 className="h-5 w-5 sm:h-6 sm:w-6" />
              </button>
              <button
                onClick={closeChat}
                aria-label={s.close}
                className="flex h-12 w-12 items-center justify-center rounded-xl hover:bg-white/20"
              >
                <X className="h-7 w-7" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'rounded-br-md bg-red-600 text-white'
                      : 'rounded-bl-md bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'
                  }`}
                >
                  {m.content}
                  {m.fallback && <p className="mt-1 text-[11px] opacity-70">{s.offline}</p>}
                </div>
                {m.role === 'assistant' && ttsSupported && (
                  <button
                    type="button"
                    onClick={() => readAloud(m.content, i)}
                    aria-label={speakingKey === i ? s.stopRead : s.read}
                    title={speakingKey === i ? s.stopRead : s.read}
                    className={`ml-1 flex h-8 w-8 shrink-0 items-center justify-center self-end rounded-full transition ${
                      speakingKey === i
                        ? 'bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400'
                        : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300'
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

          <div className="border-t border-slate-200/80 px-3 pt-2 pb-[var(--sa-bottom)] dark:border-slate-800">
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
                e.preventDefault()
                send()
              }}
              className="flex items-center gap-2 pb-3"
            >
              {micSupported && (
                <button
                  type="button"
                  onClick={toggleMic}
                  aria-label={listening ? s.listening : s.voice}
                  title={listening ? s.listening : s.voice}
                  aria-pressed={listening}
                  className={`shrink-0 rounded-xl p-2.5 transition ${
                    listening
                      ? 'bg-red-600 text-white animate-pulse'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Mic className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={s.placeholder}
                maxLength={2000}
                className="input-base flex-1"
              />
              <button type="submit" disabled={sending || !input.trim()} aria-label="Send" className="btn-primary !px-3 !py-2.5">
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
              {' · '}
              <Link to="/request" className="underline hover:text-red-600">
                {lang === 'ta' ? 'கோரிக்கை' : 'Request'}
              </Link>
              {' · '}
              <Link to="/availability" className="underline hover:text-red-600">
                {lang === 'ta' ? 'இருப்பு' : 'Availability'}
              </Link>
              {' · '}
              <Link to="/emergency" className="underline hover:text-red-600">
                {lang === 'ta' ? 'அவசரம்' : 'Emergency'}
              </Link>
            </p>
          </div>
        </div>
      )}

      <button
        onClick={() => (open ? closeChat() : setOpen(true))}
        aria-label={open ? s.close : s.open}
        className={fabCls}
      >
        {open ? <X className="h-6 w-6 sm:h-7 sm:w-7" /> : <MessageCircle className="h-6 w-6 sm:h-7 sm:w-7" />}
      </button>
    </div>
  )
}
