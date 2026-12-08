import React, { useEffect, useState } from 'react';
import { Clock, Mail } from 'lucide-react';

export const OFFICIAL_RELEASE_ISO = '2027-01-09T00:00:00Z';
export const OFFICIAL_RELEASE_TIMESTAMP = Date.UTC(2027, 0, 9, 0, 0, 0);

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLive: boolean;
}

export function getTimeRemainingToRelease(nowMs = Date.now()): CountdownParts {
  const diff = Math.max(0, OFFICIAL_RELEASE_TIMESTAMP - nowMs);
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isLive: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isLive: false };
}

export function useJan9Countdown(): CountdownParts {
  const [parts, setParts] = useState<CountdownParts>(() => getTimeRemainingToRelease());

  useEffect(() => {
    const id = setInterval(() => {
      setParts(getTimeRemainingToRelease());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return parts;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

interface ReleaseCountdownProps {
  variant?: 'compact' | 'card' | 'editorial';
  className?: string;
}

export const ReleaseCountdown: React.FC<ReleaseCountdownProps> = ({
  variant = 'card',
  className = '',
}) => {
  const { days, hours, minutes, seconds, isLive } = useJan9Countdown();

  if (variant === 'editorial') {
    const editorialUnits = [
      { label: 'DAYS', value: pad2(days) },
      { label: 'HRS', value: pad2(hours) },
      { label: 'MIN', value: pad2(minutes) },
      { label: 'SEC', value: pad2(seconds) },
    ];
    return (
      <div
        data-jan9-countdown="editorial"
        className={`w-full max-w-[280px] mx-auto space-y-2.5 ${className}`}
      >
        <div className="text-[9.5px] font-mono uppercase tracking-[0.22em] text-white/45">
          {isLive ? 'RELEASE LIVE · JAN 9, 2027' : 'JANUARY 9, 2027'}
        </div>
        <div className="flex items-center justify-center divide-x divide-white/10">
          {editorialUnits.map((u) => (
            <div key={u.label} className="flex-1 px-2 flex flex-col items-center">
              <span className="font-mono text-xl sm:text-2xl font-light tracking-tight text-white tabular-nums leading-none">
                {u.value}
              </span>
              <span className="mt-1.5 text-[8.5px] font-mono uppercase tracking-[0.2em] text-white/45">
                {u.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        data-jan9-countdown="compact"
        className={`inline-flex flex-col items-center sm:items-end gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-950/75 border border-cyan-400/45 shadow-[0_0_20px_rgba(34,211,238,0.18)] ${className}`}
      >
        <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-300">
          <Clock className="w-3 h-3 text-cyan-400 shrink-0" />
          <span>{isLive ? 'RELEASE LIVE · JAN 9, 2027' : 'LAUNCH COUNTDOWN · JAN 9, 2027'}</span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-sm sm:text-base font-black text-white tabular-nums">
          <span className="px-2 py-0.5 rounded-md bg-black/65 border border-white/15 text-amber-300">
            {pad2(days)}<span className="text-[9px] text-white/55 ml-0.5">D</span>
          </span>
          <span className="text-cyan-400/80">:</span>
          <span className="px-2 py-0.5 rounded-md bg-black/65 border border-white/15">
            {pad2(hours)}<span className="text-[9px] text-white/55 ml-0.5">H</span>
          </span>
          <span className="text-cyan-400/80">:</span>
          <span className="px-2 py-0.5 rounded-md bg-black/65 border border-white/15">
            {pad2(minutes)}<span className="text-[9px] text-white/55 ml-0.5">M</span>
          </span>
          <span className="text-cyan-400/80">:</span>
          <span className="px-2 py-0.5 rounded-md bg-black/65 border border-white/15 text-cyan-300">
            {pad2(seconds)}<span className="text-[9px] text-white/55 ml-0.5">S</span>
          </span>
        </div>
        <div className="flex items-center gap-1 text-[10px] font-mono text-emerald-300/90">
          <Mail className="w-3 h-3 shrink-0" />
          <span>You will get notified by email</span>
        </div>
      </div>
    );
  }

  const units = [
    { label: 'DAYS', value: pad2(days), accent: 'text-amber-300' },
    { label: 'HOURS', value: pad2(hours), accent: 'text-white' },
    { label: 'MIN', value: pad2(minutes), accent: 'text-white' },
    { label: 'SEC', value: pad2(seconds), accent: 'text-cyan-300' },
  ];

  return (
    <div
      data-jan9-countdown="card"
      className={`w-full max-w-md mx-auto space-y-2 ${className}`}
    >
      <div className="flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-widest text-cyan-300">
        <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        <span>{isLive ? 'OFFICIAL RELEASE · JANUARY 9, 2027' : 'OFFICIAL LAUNCH · JANUARY 9, 2027'}</span>
      </div>
      <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
        {units.map((u) => (
          <div
            key={u.label}
            className="rounded-xl bg-black/75 border border-cyan-400/35 px-2 py-2.5 sm:py-3 flex flex-col items-center justify-center shadow-[0_0_16px_rgba(34,211,238,0.12)]"
          >
            <span className={`font-mono text-lg sm:text-2xl font-black tabular-nums leading-none ${u.accent}`}>
              {u.value}
            </span>
            <span className="mt-1 text-[9px] sm:text-[10px] font-mono font-bold tracking-widest text-white/55">
              {u.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ReleaseCountdown;
