import { Toaster } from 'react-hot-toast';
import { isNativeApp } from '../lib/platform';

// Mobile app (Capacitor)-la status bar area 0..--sa-top cover aagirukanum,
// adhanala toast-a safe-area keezha start pannanum. Web-la apdiye 16px.
const containerStyle = isNativeApp
  ? { top: 'calc(var(--sa-top, 0px) + 10px)', right: 12 }
  : { top: 16, right: 16 };

export function AppToaster() {
  return (
    <Toaster
      position="top-right"
      reverseOrder={false}
      gutter={8}
      containerStyle={containerStyle}
      toastOptions={{
        duration: 4000,
        removeDelay: 1000,
        className:
          'rounded-xl border px-4 py-3 text-sm font-medium shadow-lg !border-slate-200 !bg-white !text-slate-900 dark:!border-slate-700 dark:!bg-slate-800 dark:!text-slate-100',
        success: {
          duration: 3000,
          iconTheme: { primary: '#dc2626', secondary: '#ffffff' },
          className: '!border-red-200 !text-red-700 dark:!border-red-900 dark:!text-red-300',
        },
        error: {
          iconTheme: { primary: '#dc2626', secondary: '#ffffff' },
          className: '!border-red-300 !text-red-700 dark:!border-red-900 dark:!text-red-300',
        },
        loading: { iconTheme: { primary: '#64748b', secondary: '#ffffff' } },
      }}
    />
  );
}
