import { Link } from "react-router-dom";
import {
  ClipboardList,
  Stethoscope,
  Droplet,
  Armchair,
  Sofa,
  Bell,
  ArrowRight,
} from "lucide-react";
import { PROCESS_STEPS } from "../../data/constants";
import { useLanguage } from "../../i18n/LanguageContext";

const ICONS = {
  "clipboard-list": ClipboardList,
  stethoscope: Stethoscope,
  droplet: Droplet,
  armchair: Armchair || Sofa,
  bell: Bell,
};

export default function ProcessTimeline() {
  const { t } = useLanguage();
  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute left-6 top-0 h-full w-0.5 bg-gradient-to-b from-red-600 via-red-400 to-red-100 dark:from-red-600 dark:via-red-700 dark:to-red-900/40 md:left-1/2 md:-translate-x-1/2"
          />

          <ol className="flex flex-col gap-12">
            {PROCESS_STEPS.map((item, index) => {
              const Icon = ICONS[item.icon] || Droplet;
              const isLeft = index % 2 === 0;

              return (
                <li
                  key={item.id}
                  className="relative animate-fade-in-up"
                  style={{ animationDelay: `${index * 80}ms` }}
                >
                  <div
                    className={`relative flex items-start gap-4 pl-16 md:w-1/2 md:pl-0 ${
                      isLeft
                        ? "md:pr-12 md:text-right md:items-end"
                        : "md:ml-auto md:pl-12"
                    }`}
                  >
                    <div
                      className={`absolute left-0 top-0 flex h-12 w-12 items-center justify-center rounded-full border-2 border-red-600 bg-white text-red-600 shadow-md dark:bg-slate-900 dark:text-red-400 md:left-auto md:right-[-1.5rem] ${
                        isLeft ? "md:left-auto md:right-[-1.5rem]" : "md:left-[-1.5rem]"
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>

                    <span className="absolute -top-8 left-0 text-xs font-bold uppercase tracking-widest text-red-500 dark:text-red-400 md:left-auto md:right-0">
                      {t("process.step.label", { n: item.step })}
                    </span>

                    <div className="card p-6 transition-shadow hover:shadow-md">
                      <div
                        className={`flex items-center gap-3 ${
                          isLeft ? "md:flex-row-reverse md:justify-end" : ""
                        }`}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100 text-sm font-bold text-red-700 dark:bg-red-900/40 dark:text-red-400">
                          {item.step}
                        </span>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                          {t(`process.step.${item.id}.title`)}
                        </h3>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {t(`process.step.${item.id}.desc`)}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="mt-16 flex flex-col items-center gap-4 rounded-2xl border border-red-100 bg-red-50 p-8 text-center dark:border-red-900/50 dark:bg-red-950/40 sm:flex-row sm:justify-between sm:text-left animate-fade-in">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {t("process.cta.title")}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {t("process.cta.text")}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/eligibility"
              className="btn-secondary px-5 py-2.5 text-red-700 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-900/40"
            >
              {t("process.cta.checkEligibility")}
            </Link>
            <Link to="/register" className="btn-primary px-5 py-2.5">
              {t("process.cta.register")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
