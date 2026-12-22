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
        className={`inline-flex shrink-0 items-center justify-center rounded-md border border-ink-700 bg-ink-800 text-xs font-semibold text-muted ${className}`}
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
      className={`shrink-0 object-contain ${className}`}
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
      className={`inline-flex items-center rounded border font-semibold leading-none ${
        size === 'sm' ? 'px-1.5 py-0.5 text-xs' : 'px-2 py-1 text-[13px]'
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
              <div className="mb-1 flex items-center justify-between text-xs leading-none">
                <span className="text-muted">{short}</span>
                <span
                  className={
                    value > 0
                      ? 'font-semibold tabular-nums text-paper'
                      : 'tabular-nums text-faint'
                  }
                >
                  {value}
                </span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-ink-800">
                <div
                  className={`h-full rounded-full ${kind === 'stat-points' ? 'bg-accent' : 'bg-link'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-muted">
        <span>{kind === 'stat-points' ? 'Champions stat points' : 'EVs'}</span>
        <span className="tabular-nums">
          {total} / {kind === 'stat-points' ? 66 : 508}
        </span>
      </div>
    </div>
  );
}

const RANK_STYLES: Record<number, { ring: string; text: string }> = {
  1: { ring: 'border-accent/50 bg-accent/15', text: 'text-accent-soft' },
  2: { ring: 'border-ink-600 bg-ink-800', text: 'text-paper' },
  3: { ring: 'border-warn/45 bg-warn/10', text: 'text-warn' },
};

export function RankBadge({ rank, size = 'md' }: { rank: number; size?: 'sm' | 'md' }) {
  const style = RANK_STYLES[rank] ?? {
    ring: 'border-ink-700 bg-ink-900',
    text: 'text-paper-dim',
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-md border font-display font-semibold leading-none tabular-nums ${style.ring} ${style.text} ${
        size === 'sm' ? 'h-10 w-10 text-lg' : 'h-12 w-12 text-xl'
      }`}
      aria-label={`${rankLabel(rank)} place`}
      title={`${rankLabel(rank)} place`}
    >
      {rank}
    </span>
  );
}
