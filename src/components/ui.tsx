import { useState } from 'react';

import type { PokemonSet, StatSpread } from '../../lib/types';
import { STAT_COLUMNS, rankLabel, spriteUrl, statTotal } from '../lib/format';
import { typeStyle } from '../lib/typeColors';

export function PokemonSprite({
  set,
  size = 48,
  className = '',
}: {
  set: PokemonSet;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full border border-line bg-panel-2 text-[10px] font-bold uppercase tracking-wide text-muted ${className}`}
        style={{ width: size, height: size }}
        title={set.species}
      >
        {set.species.replace(/[^A-Za-z]/g, '').slice(0, 2)}
      </span>
    );
  }

  return (
    <img
      src={spriteUrl(set)}
      alt={set.species}
      title={set.species}
      width={size}
      height={size}
      loading="lazy"
      draggable={false}
      onError={() => setFailed(true)}
      className={`shrink-0 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.35)] ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export function TypeBadge({
  type,
  size = 'sm',
}: {
  type: string;
  size?: 'sm' | 'md';
}) {
  const style = typeStyle(type);
  return (
    <span
      className={`inline-flex items-center rounded-md border font-semibold uppercase leading-none tracking-wide ${
        size === 'sm' ? 'px-1.5 py-0.5 text-[9.5px]' : 'px-2 py-1 text-[11px]'
      }`}
      style={{
        color: style.color,
        backgroundColor: style.bg,
        borderColor: style.border,
      }}
    >
      {type}
    </span>
  );
}

export function StatBars({
  stats,
  kind,
}: {
  stats: StatSpread;
  kind: 'stat-points' | 'evs';
}) {
  const max = kind === 'stat-points' ? 32 : 252;
  const total = statTotal(stats);

  return (
    <div>
      <div className="grid grid-cols-3 gap-x-3 gap-y-2">
        {STAT_COLUMNS.map(({ key, short }) => {
          const value = stats[key] ?? 0;
          const pct = Math.min(100, (value / max) * 100);
          return (
            <div key={key} title={`${short}: ${value}`}>
              <div className="mb-1 flex items-center justify-between text-[10px] leading-none">
                <span className="text-muted">{short}</span>
                <span className={value > 0 ? 'font-semibold text-slate-200' : 'text-muted/60'}>
                  {value}
                </span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-white/8">
                <div
                  className={`h-full rounded-full ${
                    kind === 'stat-points'
                      ? 'bg-gradient-to-r from-lime to-emerald-300'
                      : 'bg-gradient-to-r from-sky to-violet'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-between text-[10px] text-muted">
        <span>{kind === 'stat-points' ? 'Champions stat points' : 'EVs'}</span>
        <span>
          {total} / {kind === 'stat-points' ? 66 : 508}
        </span>
      </div>
    </div>
  );
}

const RANK_STYLES: Record<number, { ring: string; text: string; glow: string }> = {
  1: {
    ring: 'border-amber-300/50 bg-amber-300/15',
    text: 'text-amber-200',
    glow: 'shadow-[0_0_30px_-8px_rgba(252,211,77,0.55)]',
  },
  2: {
    ring: 'border-slate-300/40 bg-slate-300/12',
    text: 'text-slate-200',
    glow: 'shadow-[0_0_26px_-10px_rgba(226,232,240,0.45)]',
  },
  3: {
    ring: 'border-orange-400/40 bg-orange-400/12',
    text: 'text-orange-200',
    glow: 'shadow-[0_0_26px_-10px_rgba(251,146,60,0.45)]',
  },
};

export function RankBadge({ rank, size = 'md' }: { rank: number; size?: 'sm' | 'md' }) {
  const style =
    RANK_STYLES[rank] ??
    { ring: 'border-line bg-white/5', text: 'text-slate-300', glow: '' };

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl border font-display font-bold leading-none ${style.ring} ${style.text} ${style.glow} ${
        size === 'sm' ? 'h-9 w-9 text-sm' : 'h-12 w-12 text-lg'
      }`}
      aria-label={`${rankLabel(rank)} place`}
      title={`${rankLabel(rank)} place`}
    >
      {rank}
    </span>
  );
}
