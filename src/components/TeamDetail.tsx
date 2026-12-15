import { useState } from 'react';

import type { Placement, StatSpread, TeamSource, VgcEvent } from '../../lib/types';
import {
  STAT_COLUMNS,
  countryFlag,
  hasRecreation,
  hostOf,
  rankLabel,
  showdownExport,
  statTotal,
  teamSpreadCount,
} from '../lib/format';
import { typeStyle } from '../lib/typeColors';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  Copy,
  ShieldCheck,
  Sparkles,
  Warn,
  XLogo,
} from './icons';
import { PokemonSprite, RankBadge, TypeBadge } from './ui';

const SOURCE_LABEL: Record<string, string> = {
  'open-team-list': 'Official list',
  player: 'Player paste',
  recreation: 'Recreation',
  article: 'Post',
};

/** Painel principal: os 6 sets do time, sempre visíveis sem rolagem. */
export function TeamDetail({
  event,
  placement,
  onBack,
}: {
  event: VgcEvent;
  placement: Placement;
  onBack: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const spreads = teamSpreadCount(placement.team);
  const recreation = hasRecreation(placement.team);
  const handle = placement.twitter?.match(/(?:x|twitter)\.com\/([^/?#]+)/i)?.[1];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(showdownExport(placement.team));
      setCopied(true);
      setCopyError(false);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopyError(true);
      window.setTimeout(() => setCopyError(false), 2400);
    }
  };

  return (
    <main className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-ink">
      <div className="detail-header shrink-0 border-b border-line px-3 py-2 sm:px-4">
        <div className="mx-auto flex w-full max-w-[1100px] items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Top 8"
            className="focus-ring -ml-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line bg-panel text-slate-400 transition-colors hover:text-white lg:hidden"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <RankBadge rank={placement.rank} size="sm" />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate font-display text-[18px] font-bold leading-tight tracking-tight text-white">
                {placement.player}
              </h1>
              <span className="shrink-0 text-[11px] leading-none text-muted">
                {countryFlag(placement.country)} {placement.country}
              </span>
              <span className="hidden shrink-0 rounded border border-line bg-white/[0.03] px-1.5 py-0.5 text-[9.5px] font-semibold leading-none text-slate-400 sm:inline">
                {rankLabel(placement.rank)}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 truncate text-[11.5px] leading-none text-muted">
              <span>{placement.record}</span>
              <span className="text-slate-700">·</span>
              <span className="truncate">{event.shortName}</span>
              <span className="text-slate-700">·</span>
              <span className={spreads > 0 ? 'text-slate-400' : 'text-sky-300/80'}>
                {spreads > 0 ? `${spreads}/6 spreads` : 'no spreads'}
              </span>
              {handle && (
                <a
                  href={placement.twitter}
                  target="_blank"
                  rel="noreferrer"
                  className="focus-ring hidden shrink-0 items-center gap-0.5 rounded text-[11px] text-slate-400 transition-colors hover:text-lime sm:inline-flex"
                >
                  <XLogo className="h-3 w-3" />@{handle}
                </a>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={copy}
            aria-label="Copy Showdown paste"
            title="Copy Showdown paste"
            className={`focus-ring inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-[11.5px] font-semibold transition-colors ${
              copied
                ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                : copyError
                  ? 'border-red-400/40 bg-red-400/10 text-red-300'
                  : 'border-line bg-panel text-slate-300 hover:border-lime/35 hover:text-lime'
            }`}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span className="copy-label hidden sm:inline">
              {copied ? 'Copied' : copyError ? 'Copy failed' : 'Copy paste'}
            </span>
          </button>
        </div>
      </div>

      <div className="detail-body min-h-0 flex-1 overflow-hidden px-2.5 sm:px-4">
        <div className="mx-auto flex h-full min-h-0 w-full max-w-[1100px] flex-col">
          <div className="no-scrollbar flex shrink-0 flex-nowrap items-center gap-1.5 overflow-x-auto">
            {placement.team.sources.map((source, index) => (
              <SourcePill
                key={`${source.kind}-${source.pill ?? source.label}-${source.url}-${index}`}
                source={source}
              />
            ))}
          </div>

          {(recreation || spreads === 0) && (
            <p
              className={`detail-warning mt-1 shrink-0 items-center gap-1.5 truncate text-[10.5px] leading-none ${
                recreation ? 'text-amber-200/75' : 'text-sky-200/60'
              }`}
            >
              <Warn className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {recreation
                  ? 'Spreads recreated by Marco Fiero — not confirmed by the player.'
                  : 'Official lists only — no stat spreads were published for this event.'}
              </span>
            </p>
          )}

          <div className="@container detail-grid grid min-h-0 flex-1 grid-rows-6 overflow-hidden">
            {placement.team.pokemon.map((mon) => (
              <article
                key={`${mon.species}-${mon.sprite}`}
                className="detail-card flex min-h-0 min-w-0 flex-col justify-center overflow-hidden rounded-lg border border-line-soft bg-panel/50 px-2 @[720px]:flex-row @[720px]:items-center @[720px]:gap-x-3 @[720px]:px-3"
              >
                <div className="flex min-w-0 items-center gap-2 @[720px]:w-[292px] @[720px]:shrink-0">
                  <PokemonSprite set={mon} size={32} className="detail-sprite" />
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <h3 className="truncate font-display text-[14px] font-semibold leading-tight text-white @[720px]:text-[15px]">
                        {mon.species}
                      </h3>
                      <div className="flex shrink-0 items-center gap-0.5">
                        {mon.types.map((type) => (
                          <TypeBadge key={type} type={type} />
                        ))}
                      </div>
                    </div>
                    <p
                      className="detail-item-line mt-0.5 truncate text-slate-400"
                      title={`${mon.item ?? 'No item'} · ${mon.ability ?? 'Unknown ability'} · ${mon.nature ?? '—'} Nature · Lv. ${mon.level ?? 50}`}
                    >
                      {mon.item ?? 'No item'}
                      <span className="text-slate-600"> · </span>
                      <span>{mon.ability ?? '—'}</span>
                      <span className="text-slate-600"> · </span>
                      {mon.nature ?? '—'}
                    </p>
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  {mon.stats ? (
                    <MiniStats stats={mon.stats} kind={mon.statsKind ?? 'stat-points'} />
                  ) : (
                    <p className="truncate text-[11.5px] italic text-slate-500">
                      No spread published
                    </p>
                  )}
                </div>

                <ul className="detail-moves grid min-w-0 grid-cols-2 @[720px]:w-[240px] @[720px]:shrink-0">
                  {mon.moves.map((move) => (
                    <li key={move.name} title={move.type} className="flex min-w-0 items-center gap-1 text-slate-300">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: typeStyle(move.type).solid }}
                      />
                      <span className="truncate">{move.name}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

function SourcePill({ source }: { source: TeamSource }) {
  const recreation = source.kind === 'recreation';
  const official = source.kind === 'open-team-list';
  const player = source.kind === 'player';

  return (
    <a
      href={source.url}
      target="_blank"
      rel="noreferrer"
      title={`${source.label} — ${hostOf(source.url)}${source.includesStats ? ' · includes spread' : ''}${
        source.note ? `\n${source.note}` : ''
      }`}
      className={`source-pill focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-md border font-medium transition-colors ${
        recreation
          ? 'border-amber-300/25 bg-amber-300/[0.05] text-amber-200/90 hover:border-amber-300/45'
          : official
            ? 'border-emerald-400/25 bg-emerald-400/[0.04] text-emerald-300/90 hover:border-emerald-400/45'
            : player
              ? 'border-lime/25 bg-lime/[0.04] text-lime/90 hover:border-lime/45'
              : 'border-line bg-panel/50 text-slate-300 hover:border-lime/30 hover:text-lime'
      }`}
    >
      {official || player ? (
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
      ) : recreation ? (
        <Sparkles className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
      )}
      <span className="truncate">{source.pill ?? SOURCE_LABEL[source.kind] ?? 'Source'}</span>
      {source.includesStats && (
        <span
          className="h-1 w-1 shrink-0 rounded-full bg-current opacity-60"
          title="Includes spread"
        />
      )}
    </a>
  );
}

/** Spread compacto: 6 colunas com valor + micro-barra; tamanhos no index.css. */
function MiniStats({ stats, kind }: { stats: StatSpread; kind: 'stat-points' | 'evs' }) {
  const max = kind === 'stat-points' ? 32 : 252;

  return (
    <div>
      <div className="grid grid-cols-6 gap-x-1">
        {STAT_COLUMNS.map(({ key, short }) => {
          const value = stats[key] ?? 0;
          const pct = Math.min(100, (value / max) * 100);
          return (
            <div key={key} title={`${short}: ${value}`} className="min-w-0">
              <div className="stat-label">{short}</div>
              <div
                className={`stat-value ${
                  value > 0 ? 'text-slate-200' : 'text-slate-600'
                }`}
              >
                {value}
              </div>
              <div className="mt-0.5 h-0.5 rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full ${
                    kind === 'stat-points' ? 'bg-lime/80' : 'bg-sky/80'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="stat-footer flex">
        <span>{kind === 'stat-points' ? 'stat points' : 'EVs'}</span>
        <span>{statTotal(stats)}/66</span>
      </div>
    </div>
  );
}

/** Estado vazio do painel principal (desktop): convida a abrir um time. */
export function TeamDetailEmpty({ event }: { event: VgcEvent }) {
  const champion = event.placements[0];
  if (!champion) return null;

  return (
    <main className="hidden min-h-0 min-w-0 flex-1 flex-col items-center justify-center bg-ink px-6 lg:flex">
      <div className="w-full max-w-sm text-center">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          {event.shortName} · Top 8
        </p>
        <div className="mt-4 flex justify-center gap-1">
          {champion.team.pokemon.map((mon) => (
            <PokemonSprite key={`${mon.species}-${mon.sprite}`} set={mon} size={48} />
          ))}
        </div>
        <p className="mt-4 text-[14px] font-semibold text-slate-200">
          Pick a team to see its six sets
        </p>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-400">
          Items, abilities, natures, moves and every published stat spread — all on one screen.
        </p>
        <a
          href={`#/events/${event.slug}/${champion.rank}`}
          className="focus-ring mt-4 inline-flex h-9 items-center gap-1.5 rounded-md bg-lime px-3.5 text-[12px] font-semibold text-[#0a0f05] transition-colors hover:bg-lime-soft"
        >
          Open champion team
        </a>
      </div>
    </main>
  );
}
