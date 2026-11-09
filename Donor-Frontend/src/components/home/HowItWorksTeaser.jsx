import { Link } from "react-router-dom";
import { ClipboardList, Stethoscope, Droplet, ArrowRight } from "lucide-react";
import { useLanguage } from "../../i18n/LanguageContext";

const STEPS = [
  {
    id: "register",
    step: "01",
    icon: ClipboardList,
  },
  {
    id: "screen",
    step: "02",
    icon: Stethoscope,
  },
  {
    id: "donate",
    step: "03",
    icon: Droplet,
  },
];

export default function HowItWorksTeaser() {
  const { t } = useLanguage();
  return (
    <section className="bg-slate-50 py-16 dark:bg-slate-950 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between animate-fade-in">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {t("home.how.title")}
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
              {t("home.how.subtitle")}
            </p>
            <div className="mt-4 h-1 w-12 rounded-full bg-red-600" />
          </div>
          <Link
            to="/process"
            className="inline-flex items-center gap-2 text-sm font-semibold text-red-600 transition-colors hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
          >
            {t("home.how.viewFull")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map((item, index) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                to="/process"
                className="card animate-fade-in-up group p-6 transition hover:-translate-y-1 hover:shadow-lg"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold tracking-widest text-red-600 dark:text-red-400">
                    {item.step}
                  </span>
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-600 transition-colors group-hover:bg-red-600 group-hover:text-white dark:bg-red-900/40 dark:text-red-400 dark:group-hover:bg-red-600 dark:group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                  {t(`home.how.step.${item.id}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {t(`home.how.step.${item.id}.desc`)}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
