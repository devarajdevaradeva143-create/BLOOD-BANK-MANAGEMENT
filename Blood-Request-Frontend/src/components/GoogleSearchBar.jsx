import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Droplet, MapPin, Mic, Search, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../context/useLanguage'
import { districts, getDistrictName } from '../data/districts'
import { BLOOD_GROUPS } from '../data/constants'
import { getSpeechRecognition, isNativeVoice, nativeListen, nativeStop, speechLang } from '../lib/voice'

export const AVAIL_PREFILL_KEY = 'lifesaver_avail_search'

const PAGES = [
  { to: '/request', labelKey: 'nav.request', keywords: 'request blood request emergency hospital patient' },
  { to: '/availability', labelKey: 'nav.availability', keywords: 'availability stock check units district blood' },
  { to: '/emergency', labelKey: 'nav.emergency', keywords: 'emergency urgent ambulance 108' },
  { to: '/faq', labelKey: 'nav.faq', keywords: 'faq help question' },
  { to: '/contact', labelKey: 'nav.contact', keywords: 'contact helpline phone' },
  { to: '/notifications', labelKey: 'nav.notifications', keywords: 'notification alert bell' },
]

/**
 * Google-style search bar — pill input + live suggestion dropdown.
 * Searching a blood group / district jumps to Availability (prefilled);
 * searching a service jumps to that page.
 */
export default function GoogleSearchBar({ size = 'default', onNavigate, autoFocus = false }) {
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [listening, setListening] = useState(false)
  const [voiceError, setVoiceError] = useState(null)
  const inputRef = useRef(null)
  const wrapRef = useRef(null)
  const recognitionRef = useRef(null)
  const micSupported = isNativeVoice() || !!getSpeechRecognition()

  // Stop the mic if the component unmounts mid-listen.
  useEffect(() => () => {
    nativeStop()
    try {
      recognitionRef.current?.stop()
    } catch {
      /* ignore */
    }
  }, [])

  async function toggleVoice() {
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
          setQuery(heard)
          setOpen(true)
        } else {
          setVoiceError(t('search.voiceError'))
        }
      } catch (e) {
        setVoiceError(String(e?.message || t('search.voiceError')))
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
        if (heard) {
          setQuery(heard)
          setOpen(true)
        }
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

  const compact = size === 'compact'

  const suggestions = useMemo(() => {
    const pageItems = PAGES.map((p) => ({
      id: `page-${p.to}`,
      type: 'page',
      label: t(p.labelKey),
      tag: t('search.page'),
      Icon: ArrowRight,
      to: p.to,
      searchText: `${t(p.labelKey)} ${p.keywords}`.toLowerCase(),
    }))
    const bloodItems = BLOOD_GROUPS.map((g) => ({
      id: `blood-${g}`,
      type: 'blood',
      label: `${g} — ${t('search.blood')}`,
      tag: t('search.blood'),
      Icon: Droplet,
      bloodGroup: g,
      searchText: `${g} blood group bloodgroup`.toLowerCase(),
    }))
    const districtItems = districts.map((d) => ({
      id: `district-${d.id}`,
      type: 'district',
      label: getDistrictName(d.id, lang),
      tag: t('search.district'),
      Icon: MapPin,
      districtId: d.id,
      searchText: `${d.en} ${d.ta} district`.toLowerCase(),
    }))

    const q = query.trim().toLowerCase()
    if (!q) {
      // Popular right away (Google-style empty state).
      return [...bloodItems.slice(0, 3), ...districtItems.filter((d) => ['chennai', 'coimbatore', 'madurai', 'tiruchirappalli'].includes(d.districtId)), ...pageItems.slice(0, 3)].slice(0, 7)
    }
    return [...bloodItems, ...districtItems, ...pageItems]
      .filter((s) => s.searchText.includes(q))
      .slice(0, 7)
  }, [query, lang, t])

  useEffect(() => setActiveIndex(0), [suggestions])

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const pick = (s) => {
    if (!s) return
    if (s.type === 'blood' || s.type === 'district') {
      const prefill = {}
      if (s.type === 'blood') prefill.bloodGroup = s.bloodGroup
      if (s.type === 'district') prefill.districtId = s.districtId
      try {
        sessionStorage.setItem(AVAIL_PREFILL_KEY, JSON.stringify(prefill))
      } catch {
        // storage full/blocked — still navigate
      }
      onNavigate?.()
      navigate('/availability')
    } else {
      onNavigate?.()
      navigate(s.to)
    }
    setOpen(false)
    setQuery('')
  }

  const onKeyDown = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true)
      return
    }
    if (e.key === 'Escape') {
      setOpen(false)
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (suggestions.length ? (i + 1) % suggestions.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (suggestions.length ? (i - 1 + suggestions.length) % suggestions.length : 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (open && suggestions[activeIndex]) pick(suggestions[activeIndex])
      else if (suggestions[0]) pick(suggestions[0])
    }
  }

  const showDropdown = open && suggestions.length > 0

  return (
    <div ref={wrapRef} className={`relative w-full ${compact ? 'max-w-[260px]' : 'mx-auto max-w-xl'}`}>
      <form
        role="search"
        onSubmit={(e) => e.preventDefault()}
        className={`flex items-center rounded-full border border-slate-200 bg-white shadow-sm transition duration-200 hover:shadow-md focus-within:border-red-400 focus-within:shadow-md dark:border-slate-700 dark:bg-slate-900 ${
          compact ? 'h-10 px-3.5' : 'h-13 px-4'
        }`}
      >
        <Search className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={t('search.ph')}
          aria-label={t('search.aria')}
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls="google-search-suggestions"
          aria-activedescendant={showDropdown ? `gs-${activeIndex}` : undefined}
          className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500 [&::-webkit-search-cancel-button]:hidden"
        />
        {micSupported && (
          <button
            type="button"
            onClick={toggleVoice}
            aria-label={t('search.voice')}
            title={t('search.voice')}
            aria-pressed={listening}
            className={`shrink-0 rounded-full p-1.5 transition ${
              listening
                ? 'bg-red-600 text-white animate-pulse'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              inputRef.current?.focus()
            }}
            aria-label={t('search.clear')}
            className="shrink-0 rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={() => suggestions[activeIndex] && pick(suggestions[activeIndex])}
          aria-label={t('search.go')}
          className={`shrink-0 rounded-full bg-red-600 text-white transition hover:bg-red-700 dark:bg-red-600 ${
            compact ? 'ml-1.5 p-1.5' : 'ml-1.5 p-2'
          }`}
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>

      {voiceError && (
        <p className="absolute inset-x-0 top-full z-50 mt-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-center text-[11px] font-medium text-red-600 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300">
          {voiceError}
        </p>
      )}

      {showDropdown && (
        <ul
          id="google-search-suggestions"
          role="listbox"
          className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900"
        >
          {!query.trim() && (
            <li className="px-4 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-slate-400 uppercase dark:text-slate-500">
              {t('search.popular')}
            </li>
          )}
          {suggestions.map((s, i) => {
            const isActive = i === activeIndex
            return (
              <li key={s.id} role="option" aria-selected={isActive} id={`gs-${i}`}>
                <button
                  type="button"
                  onClick={() => pick(s)}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition ${isActive ? 'bg-slate-100 dark:bg-slate-800' : ''}`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
                    <s.Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium text-slate-800 dark:text-slate-100">{s.label}</span>
                  <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500">{s.tag}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {open && query.trim() && suggestions.length === 0 && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          {t('search.noResults')}
        </div>
      )}
    </div>
  )
}
