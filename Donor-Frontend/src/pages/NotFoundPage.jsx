import { Link } from "react-router-dom";
import { Droplet } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";

export default function NotFoundPage() {
  const { t } = useLanguage();

  return (
    <section className="flex min-h-[60vh] items-center justify-center px-4 py-16">
      <div className="card animate-fade-in-up w-full max-w-lg p-10 text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-900/40">
          <Droplet
            className="h-8 w-8 text-red-600 dark:text-red-400"
            aria-hidden="true"
          />
        </div>
        <p className="text-7xl font-extrabold tracking-tight text-red-600 dark:text-red-400">
          404
        </p>
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
          {t("notfound.title")}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {t("notfound.text")}
        </p>
        <Link to="/" className="btn-primary mt-8">
          {t("notfound.backHome")}
        </Link>
      </div>
    </section>
  );
}
