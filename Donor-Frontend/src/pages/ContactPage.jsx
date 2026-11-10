import { lazy, Suspense, useEffect, useState } from "react";
import { MapPin, Maximize2, MessageSquare, Minimize2 } from "lucide-react";
import PageHeader from "../components/PageHeader";
import ContactInfo from "../components/contact/ContactInfo";
import ContactForm from "../components/contact/ContactForm";
import { useLanguage } from "../i18n/LanguageContext";
import { isNativeApp } from "../lib/platform";

const ContactMap = lazy(() => import("../components/ContactMap"));

export default function ContactPage() {
  const { t } = useLanguage();
  const native = isNativeApp();
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!isFullscreen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isFullscreen]);

  return (
    <div>
      <PageHeader
        title={t("contact.page.title")}
        subtitle={t("contact.page.subtitle")}
        icon={<MessageSquare className="w-8 h-8" />}
      />
      <section className="py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="animate-fade-in">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {t("contact.getInTouch.title")}
              </h2>
              <p className="mt-3 max-w-md text-base leading-relaxed text-slate-600 dark:text-slate-400">
                {t("contact.getInTouch.text")}
              </p>
              <div className="mt-4 h-1 w-12 rounded-full bg-red-600" />
              <div className="mt-8">
                <ContactInfo />
              </div>

              {native && (
                <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3 dark:bg-slate-950/60">
                  <p className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    <MapPin className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
                    <span className="truncate">{t("contact.mapTitle")}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsFullscreen(true)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                    title={t("map.fullscreen")}
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("map.fullscreen")}
                  </button>
                </div>
                <Suspense
                  fallback={
                    <div className="flex w-full items-center justify-center px-6 py-12">
                      <span className="text-sm text-slate-500">{t("map.googleLoading")}</span>
                    </div>
                  }
                >
                  <ContactMap heightClass="h-64" />
                </Suspense>
                </div>
              )}
            </div>

            <div className="animate-fade-in-up">
              <ContactForm />
            </div>
          </div>
        </div>
      </section>

      {native && isFullscreen && (
        <div className="fixed inset-0 z-[200] flex flex-col bg-slate-950/60 p-3 backdrop-blur-sm sm:p-4">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2.5 shadow-lg dark:bg-slate-900">
            <p className="flex min-w-0 items-center gap-2 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
              <MapPin className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
              <span className="truncate">{t("contact.mapTitle")}</span>
            </p>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
            >
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t("map.exitFullscreen")}
            </button>
          </div>
          <div className="mx-auto mt-3 w-full max-w-6xl flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <Suspense
              fallback={
                <div className="flex w-full items-center justify-center px-6 py-12">
                  <span className="text-sm text-slate-500">{t("map.googleLoading")}</span>
                </div>
              }
            >
              <ContactMap heightClass="h-[calc(100dvh-160px)]" />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  );
}
