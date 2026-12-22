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
  Pencil,
  ShieldCheck,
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

/** Painel principal: os 6 sets do time. */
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
    <main className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-ink-950">
      <div className="shrink-0 border-b border-ink-800 px-3 py-2.5 sm:px-4">
        <div className="mx-auto flex w-full max-w-[1160px] items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Top 8"
            className="icon-btn h-11 w-11 lg:hidden"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <RankBadge rank={placement.rank} size="sm" />

          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
              <h1 className="truncate font-display text-xl font-semibold leading-tight text-paper sm:text-2xl">
                {placement.player}
              </h1>
              <span className="shrink-0 text-xs leading-none text-muted">
                {countryFlag(placement.country)} {placement.country}
              </span>
              <span className="hidden shrink-0 rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-xs leading-none text-paper-dim sm:inline">
                {rankLabel(placement.rank)}
              </span>
            </div>
            <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[13px] leading-tight text-muted">
              <span className="shrink-0">{placement.record}</span>
              <span className="text-ink-600">·</span>
              <span className="truncate">{event.shortName}</span>
              <span className="hidden shrink-0 text-ink-600 sm:inline">·</span>
              <span
                className={`hidden shrink-0 sm:inline ${
                  spreads > 0 ? 'text-paper-dim' : 'text-warn'
                }`}
              >
                {spreads > 0 ? `${spreads}/6 spreads` : 'no spreads'}
              </span>
              {handle && (
                <a
                  href={placement.twitter}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden shrink-0 items-center gap-1 rounded text-link transition-colors hover:text-link-soft xl:inline-flex"
                >
                  <XLogo className="h-3.5 w-3.5" />@{handle}
                </a>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={copy}
            aria-label="Copy Showdown paste"
            title="Copy Showdown paste"
            className={`inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-[13px] font-semibold transition-colors sm:h-9 ${
              copied
                ? 'border-ok/40 bg-ok/10 text-ok'
                : copyError
                  ? 'border-danger/40 bg-danger/10 text-danger'
                  : 'border-ink-700 bg-ink-900 text-paper-dim hover:border-accent hover:text-accent'
            }`}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span className="copy-label hidden sm:inline">
              {copied ? 'Copied' : copyError ? 'Copy failed' : 'Copy paste'}
            </span>
          </button>
        </div>
      </div>

      <div className="detail-scroll custom-scrollbar min-h-0 flex-1 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2 sm:px-4 sm:pb-3">
        <div className="detail-inner mx-auto flex w-full max-w-[1160px] flex-col">
          <div className="no-scrollbar flex shrink-0 flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5">
            {placement.team.sources.map((source, index) => (
              <SourcePill
                key={`${source.kind}-${source.pill ?? source.label}-${source.url}-${index}`}
                source={source}
              />
            ))}
          </div>

          {(recreation || spreads === 0) && (
            <p
              className={`detail-warning mt-1.5 shrink-0 items-start gap-1.5 text-[13px] leading-snug sm:items-center ${
                recreation ? 'text-warn' : 'text-link-soft'
              }`}
              title={
                recreation
                  ? 'Spreads recreated by Marco Fiero — not confirmed by the player.'
                  : 'Official lists only — no stat spreads were published for this event.'
              }
            >
              <Warn className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" />
              <span className="min-w-0 sm:truncate">
                {recreation
                  ? 'Spreads recreated by Marco Fiero — not confirmed by the player.'
                  : 'Official lists only — no stat spreads were published for this event.'}
              </span>
            </p>
          )}

          <div className="detail-grid mt-1.5 min-h-0">
            {placement.team.pokemon.map((mon) => (
              <article
                key={`${mon.species}-${mon.sprite}`}
                className="detail-card flex min-w-0 flex-col justify-center gap-1 overflow-hidden rounded-lg border border-ink-800 bg-ink-900 px-3"
              >
                <div className="detail-identity flex min-w-0 items-center gap-2.5">
                  <PokemonSprite set={mon} size={36} className="detail-sprite" />
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <h3 className="detail-species truncate font-display text-base font-semibold leading-tight text-paper">
                        {mon.species}
                      </h3>
                      <div className="flex shrink-0 items-center gap-0.5">
                        {mon.types.map((type) => (
                          <TypeBadge key={type} type={type} />
                        ))}
                      </div>
                    </div>
                    <p
                      className="detail-item-line mt-0.5 truncate text-paper-dim"
                      title={`${mon.item ?? 'No item'} · ${mon.ability ?? 'Unknown ability'} · ${mon.nature ?? '—'} Nature · Lv. ${mon.level ?? 50}`}
                    >
                      {mon.item ?? 'No item'}
                      <span className="text-ink-600"> · </span>
                      <span>{mon.ability ?? '—'}</span>
                      <span className="text-ink-600"> · </span>
                      {mon.nature ?? '—'}
                    </p>
                  </div>
                </div>

                <div className="detail-card-row">
                  <div className="min-w-0 flex-1">
                    {mon.stats ? (
                      <MiniStats stats={mon.stats} kind={mon.statsKind ?? 'stat-points'} />
                    ) : (
                      <p className="text-[13px] italic text-faint">No spread published</p>
                    )}
                  </div>

                  <ul className="detail-moves grid min-w-0 grid-cols-2">
                    {mon.moves.map((move) => (
                      <li
                        key={move.name}
                        title={move.type}
                        className="flex min-w-0 items-center gap-1 text-paper-dim"
                      >
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: typeStyle(move.type).solid }}
                        />
                        <span className="truncate">{move.name}</span>
                      </li>
                    ))}
                  </ul>
                </div>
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
      className={`source-pill inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md border px-3 text-[13px] font-medium transition-colors sm:h-8 sm:px-2.5 ${
        recreation
          ? 'border-warn/35 bg-warn/10 text-warn hover:border-warn/60'
          : official
            ? 'border-ok/30 bg-ok/10 text-ok hover:border-ok/55'
            : player
              ? 'border-link/30 bg-link/10 text-link hover:border-link/55'
              : 'border-ink-700 bg-ink-900 text-paper-dim hover:border-accent hover:text-accent'
      }`}
    >
      {official || player ? (
        <ShieldCheck className="h-4 w-4 shrink-0" />
      ) : recreation ? (
        <Pencil className="h-4 w-4 shrink-0" />
      ) : (
        <ArrowUpRight className="h-4 w-4 shrink-0" />
      )}
      <span className="truncate">{source.pill ?? SOURCE_LABEL[source.kind] ?? 'Source'}</span>
      {source.includesStats && (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60"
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
              <div className={`stat-value ${value > 0 ? 'text-paper' : 'text-faint'}`}>
                {value}
              </div>
              <div className="mt-1 h-1 rounded-full bg-ink-800">
                <div
                  className={`h-full rounded-full ${
                    kind === 'stat-points' ? 'bg-accent' : 'bg-link'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="stat-footer">
        <span>{kind === 'stat-points' ? 'stat points' : 'EVs'}</span>
        <span className="tabular-nums">
          {statTotal(stats)}/{kind === 'stat-points' ? 66 : 508}
        </span>
      </div>
    </div>
  );
}

/** Estado vazio do painel principal (desktop): convida a abrir um time. */
export function TeamDetailEmpty({ event }: { event: VgcEvent }) {
  const champion = event.placements[0];
  if (!champion) return null;

  return (
    <main className="hidden min-h-0 min-w-0 flex-1 flex-col items-center justify-center bg-ink-950 px-6 lg:flex">
      <div className="w-full max-w-sm text-center">
        <p className="text-[13px] font-medium text-muted">
          {event.shortName} · Top 8
        </p>
        <div className="mt-4 flex justify-center gap-1">
          {champion.team.pokemon.map((mon) => (
            <PokemonSprite key={`${mon.species}-${mon.sprite}`} set={mon} size={48} />
          ))}
        </div>
        <p className="mt-4 font-display text-2xl font-semibold leading-tight text-paper">
          Pick a team to see its six sets
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Items, abilities, natures, moves and every published stat spread — all on one screen.
        </p>
        <a
          href={`#/events/${event.slug}/${champion.rank}`}
          className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-md bg-accent px-4 text-[13px] font-semibold text-on-accent transition-colors hover:bg-accent-soft"
        >
          Open champion team
        </a>
      </div>
    </main>
  );
}
