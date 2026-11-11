import { BatteryCharging, BatteryFull, BatteryLow, BatteryMedium } from 'lucide-react';
import { useEffect, useState } from 'react';

/**
 * Minimal shape of the Battery Status API - it is not part of the standard
 * TypeScript DOM lib, so it is declared locally.
 */
interface BatteryManager extends EventTarget {
  level: number;
  charging: boolean;
}

type NavigatorWithBattery = Navigator & {
  getBattery?: () => Promise<BatteryManager>;
};

interface BatteryState {
  level: number;
  charging: boolean;
}

/**
 * Phone-style status strip: clock on the left, battery on the right.
 * Rendered at the very top of the header, mobile widths only (hidden at lg+).
 *
 * The Battery Status API is not available everywhere (Firefox, iOS Safari,
 * and any non-secure origin). When it is missing the battery chip is simply
 * not rendered - the clock still shows.
 */
function formatTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function MobileStatusBar() {
  const [now, setNow] = useState<Date>(() => new Date());
  const [battery, setBattery] = useState<BatteryState | null>(null);

  // Keep the clock ticking - 15s is enough to stay accurate to the minute.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const getBattery = (navigator as NavigatorWithBattery).getBattery;
    if (typeof getBattery !== 'function') return undefined;

    let manager: BatteryManager | null = null;
    const update = () => {
      if (manager) setBattery({ level: manager.level, charging: manager.charging });
    };

    getBattery()
      .then((b) => {
        manager = b;
        update();
        b.addEventListener('levelchange', update);
        b.addEventListener('chargingchange', update);
      })
      .catch(() => {
        /* battery unavailable - clock only */
      });

    return () => {
      if (manager) {
        manager.removeEventListener('levelchange', update);
        manager.removeEventListener('chargingchange', update);
      }
    };
  }, []);

  const isLow = battery !== null && !battery.charging && battery.level <= 0.2;
  const Icon = battery
    ? battery.charging
      ? BatteryCharging
      : battery.level >= 0.75
        ? BatteryFull
        : battery.level >= 0.35
          ? BatteryMedium
          : BatteryLow
    : BatteryFull;

  return (
    <div className="flex h-5 items-center justify-between px-4 text-[10px] font-semibold tabular-nums text-slate-600 sm:px-6 lg:hidden dark:text-slate-300">
      <time dateTime={now.toISOString()}>{formatTime(now)}</time>
      {battery ? (
        <span className="flex items-center gap-1">
          <Icon
            className={`h-3.5 w-3.5 ${isLow ? 'text-red-600 dark:text-red-400' : ''}`}
            aria-hidden="true"
          />
          {Math.round(battery.level * 100)}%
        </span>
      ) : null}
    </div>
  );
}
