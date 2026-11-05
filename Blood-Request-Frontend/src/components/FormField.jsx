import { TriangleAlert } from 'lucide-react'

export default function FormField({ label, htmlFor, required, error, hint, children }) {
  return (
    <div className="w-full">
      <label htmlFor={htmlFor} className="label-base">
        {label}
        {required && (
          <span className="text-red-600 dark:text-red-400" aria-hidden="true">
            {' *'}
          </span>
        )}
      </label>
      <div className="relative">{children}</div>
      {error ? (
        <p className="animate-fade-in mt-1.5 flex items-start gap-1.5 break-words text-xs font-medium text-red-600 dark:text-red-400">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="mt-1.5 break-words text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      ) : null}
    </div>
  )
}
