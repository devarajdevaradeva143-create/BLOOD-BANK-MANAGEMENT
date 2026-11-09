import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Info,
  RotateCcw,
  XCircle,
} from "lucide-react";
import {
  ELIGIBILITY_QUESTIONS,
  EMPTY_ELIGIBILITY,
  isEligible,
  isEligibilityComplete,
} from "../../data/constants";
import { useLanguage } from "../../i18n/LanguageContext";

export default function EligibilityChecker({ onProceed, proceedLabel }) {
  const [answers, setAnswers] = useState({ ...EMPTY_ELIGIBILITY });
  const { t } = useLanguage();

  const answeredCount = ELIGIBILITY_QUESTIONS.filter(
    (q) => answers[q.id] !== null
  ).length;
  const total = ELIGIBILITY_QUESTIONS.length;
  const complete = isEligibilityComplete(answers);
  const eligible = complete && isEligible(answers);
  const failedQuestions =
    complete && !eligible
      ? ELIGIBILITY_QUESTIONS.filter((q) => answers[q.id] !== q.healthyAnswer)
      : [];
  const progressPercent = Math.round((answeredCount / total) * 100);

  const handleAnswer = (id, value) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  };

  const handleReset = () => {
    setAnswers({ ...EMPTY_ELIGIBILITY });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="card p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-red-50 p-2 dark:bg-red-900/40">
              <ClipboardCheck className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {t("eligibility.heading")}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t("eligibility.intro")}
              </p>
            </div>
          </div>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary px-4 py-2"
            >
              <RotateCcw className="h-4 w-4" />
              {t("eligibility.reset")}
            </button>
          )}
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {t("eligibility.progress", { answered: answeredCount, total })}
            </span>
            <span className="font-semibold text-red-600 dark:text-red-400">
              {progressPercent}%
            </span>
          </div>
          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
            role="progressbar"
            aria-valuenow={answeredCount}
            aria-valuemin={0}
            aria-valuemax={total}
          >
            <div
              className="h-full rounded-full bg-red-600 transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <ol className="mt-6 flex flex-col gap-4">
          {ELIGIBILITY_QUESTIONS.map((q, index) => (
            <li
              key={q.id}
              className="card p-5 transition-shadow hover:shadow-md"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-red-600 to-red-700 text-xs font-bold text-white shadow-lg shadow-red-600/25">
                  {index + 1}
                </span>
                <p className="text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-200 sm:text-base">
                  {t(`eligibility.q.${q.id}`)}
                </p>
              </div>
              <div className="mt-4 flex gap-3">
                <button
                  type="button"
                  aria-pressed={answers[q.id] === true}
                  onClick={() => handleAnswer(q.id, true)}
                  className={
                    answers[q.id] === true
                      ? "btn-primary flex-1 px-4 py-2.5"
                      : "btn-secondary flex-1 px-4 py-2.5 hover:border-red-300 hover:bg-red-50 dark:hover:border-red-700 dark:hover:bg-red-900/30"
                  }
                >
                  {t("eligibility.yes")}
                </button>
                <button
                  type="button"
                  aria-pressed={answers[q.id] === false}
                  onClick={() => handleAnswer(q.id, false)}
                  className={
                    answers[q.id] === false
                      ? "btn-primary flex-1 px-4 py-2.5"
                      : "btn-secondary flex-1 px-4 py-2.5 hover:border-red-300 hover:bg-red-50 dark:hover:border-red-700 dark:hover:bg-red-900/30"
                  }
                >
                  {t("eligibility.no")}
                </button>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {!complete && (
        <p className="text-center text-sm text-slate-500 dark:text-slate-400">
          {t("eligibility.answerAll", { total })}
        </p>
      )}

      {complete && eligible && (
        <div className="animate-fade-in rounded-2xl border border-emerald-300 bg-emerald-50 p-6 shadow-sm dark:border-emerald-800 dark:bg-slate-800 md:p-8">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="h-10 w-10 shrink-0 text-emerald-600" />
            <div>
              <h3 className="text-xl font-bold text-emerald-900 dark:text-emerald-200">
                {t("eligibility.eligible.title")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-emerald-800 dark:text-emerald-300">
                {t("eligibility.eligible.text")}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                {onProceed ? (
                  <button
                    type="button"
                    onClick={onProceed}
                    className="btn-primary px-5 py-2.5"
                  >
                    {proceedLabel ?? t("eligibility.eligible.proceed")}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <Link to="/register" className="btn-primary px-5 py-2.5">
                    {t("eligibility.eligible.proceed")}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  to="/process"
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-5 py-2.5 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-950/60"
                >
                  {t("eligibility.eligible.process")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {complete && !eligible && (
        <div className="animate-fade-in rounded-2xl border border-red-300 bg-red-50 p-6 shadow-sm dark:border-red-800 dark:bg-slate-800 md:p-8">
          <div className="flex items-start gap-4">
            <XCircle className="h-10 w-10 shrink-0 text-red-600 dark:text-red-400" />
            <div>
              <h3 className="text-xl font-bold text-red-900 dark:text-red-200">
                {t("eligibility.notEligible.title")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-red-800 dark:text-red-300">
                {t("eligibility.notEligible.text")}
              </p>
              <ul className="mt-3 flex flex-col gap-2">
                {failedQuestions.map((q) => (
                  <li
                    key={q.id}
                    className="flex items-start gap-2 text-sm text-red-800 dark:text-red-300"
                  >
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500"
                      aria-hidden="true"
                    />
                    {t(`eligibility.q.${q.id}`)}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm leading-relaxed text-red-800 dark:text-red-300">
                {t("eligibility.notEligible.retryText")}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/contact" className="btn-primary px-5 py-2.5">
                  {t("eligibility.notEligible.contact")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn-secondary px-5 py-2.5 text-red-800 hover:bg-red-100 dark:text-red-300 dark:hover:bg-red-950/60"
                >
                  <RotateCcw className="h-4 w-4" />
                  {t("eligibility.notEligible.tryAgain")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card flex items-start gap-3 p-5">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-slate-400 dark:text-slate-500" />
        <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {t("eligibility.medicalNote")}
        </p>
      </div>
    </div>
  );
}
