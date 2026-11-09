import { Fragment } from "react";
import { X, Check } from "lucide-react";
import { MYTHS_AND_FACTS } from "../../data/constants";
import { useLanguage } from "../../i18n/LanguageContext";

export default function MythsFacts() {
  const { t } = useLanguage();
  return (
    <section className="bg-slate-50 py-16 dark:bg-slate-950 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center animate-fade-in">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {t("about.myths.title")}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
            {t("about.myths.subtitle")}
          </p>
          <div className="mx-auto mt-4 h-1 w-12 rounded-full bg-red-600" />
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {MYTHS_AND_FACTS.map((item, index) => (
            <Fragment key={item.id}>
              <div
                className="animate-fade-in-up rounded-2xl border border-red-100 bg-red-50 p-6 shadow-sm dark:border-red-900/50 dark:bg-slate-800"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-white">
                    <X className="h-4 w-4" strokeWidth={3} />
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                    {t("about.myths.mythBadge")}
                  </span>
                </div>
                <p className="mt-4 text-sm font-medium leading-relaxed text-slate-700 dark:text-white sm:text-base">
                  {t(`about.myth.${item.id}.myth`)}
                </p>
              </div>

              <div
                className="animate-fade-in-up rounded-2xl border border-green-100 bg-green-50 p-6 shadow-sm dark:border-green-900/50 dark:bg-slate-800"
                style={{ animationDelay: `${index * 60 + 40}ms` }}
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-green-600 text-white">
                    <Check className="h-4 w-4" strokeWidth={3} />
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400">
                    {t("about.myths.factBadge")}
                  </span>
                </div>
                <p className="mt-4 text-sm font-medium leading-relaxed text-slate-700 dark:text-white sm:text-base">
                  {t(`about.myth.${item.id}.fact`)}
                </p>
              </div>
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
