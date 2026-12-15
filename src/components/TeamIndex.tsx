import { useMemo, useState } from 'react';

import type { Placement, VgcEvent } from '../../lib/types';
import { countryFlag, formatDateRange, hasRecreation, teamSpreadCount } from '../lib/format';
import { LEVEL_TAG } from '../lib/levels';
import { hrefFor } from '../lib/router';
import { ArrowRight, Search, Sparkles } from './icons';
import { PokemonSprite } from './ui';

const RANK_TONE: Record<number, string> = {
  1: 'border-amber-300/40 bg-amber-300/10 text-amber-200',
  2: 'border-slate-300/35 bg-slate-300/10 text-slate-200',
  3: 'border-orange-400/35 bg-orange-400/10 text-orange-200',
};

/** Coluna do meio: cabeçalho do evento + Top 8, sempre inteiro na viewport. */
export function TeamIndex({
  event,
  activeRank,
}: {
  event: VgcEvent;
  activeRank?: number;
}) {
  const [query, setQuery] = useState('');
  const [onlySpreads, setOnlySpreads] = useState(false);

  const totalSpreads = event.placements.reduce(
    (sum, placement) => sum + teamSpreadCount(placement.team),
    0,
  );
  const recreationTeams = event.placements.filter((placement) =>
    placement.team.sources.some((source) => source.kind === 'recreation'),
  ).length;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return event.placements.filter((placement) => {
      if (onlySpreads && teamSpreadCount(placement.team) === 0) return false;
      if (!term) return true;
      return (
        placement.player.toLowerCase().includes(term) ||
        placement.country.toLowerCase().includes(term) ||
        placement.team.pokemon.some((mon) => mon.species.toLowerCase().includes(term)) ||
        placement.team.pokemon.some((mon) =>
          mon.moves.some((move) => move.name.toLowerCase().includes(term)),
        )
      );
    });
  }, [event.placements, onlySpreads, query]);

  return (
    <section className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-ink-soft/20">
      <header className="shrink-0 border-b border-line px-3 pb-2 pt-2.5">
        <div className="flex items-center gap-1.5">
          <span
            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-none tracking-wide ${
              LEVEL_TAG[event.level] ?? LEVEL_TAG.Special
            }`}
          >
            {event.level}
          </span>
          <span className="truncate text-[10.5px] text-slate-400">{event.format}</span>
          <span className="ml-auto shrink-0 text-[10.5px] tabular-nums text-slate-500">
            {event.placements.length} teams
          </span>
        </div>

        <h1
          className="mt-1.5 line-clamp-2 font-display text-[18px] font-bold leading-[1.15] tracking-tight text-white"
          title={event.name}
        >
          {event.name}
        </h1>
        <p className="mt-1 truncate text-[11.5px] leading-snug text-muted">
          {formatDateRange(event.startDate, event.endDate)} · {countryFlag(event.country)}{' '}
          {event.city}
          {event.playerCount ? ` · ${event.playerCount.toLocaleString('en-US')} players` : ''}
        </p>

        <div className="mt-1.5 flex items-center gap-2 text-[11px] leading-none text-muted">
          <span className={totalSpreads > 0 ? 'text-slate-300' : 'text-sky-300/80'}>
            {totalSpreads > 0 ? `${totalSpreads}/48 spreads` : 'No spreads published'}
          </span>
          {recreationTeams > 0 && (
            <>
              <span className="h-1 w-1 rounded-full bg-line" />
              <span className="inline-flex items-center gap-1 text-amber-300/85">
                <Sparkles className="h-3 w-3" />
                {recreationTeams} recreated
              </span>
            </>
          )}
        </div>

        <div className="mt-2 flex items-center gap-1.5">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Player, Pokémon or move"
              aria-label="Search teams"
              className="focus-ring h-8 w-full rounded-md border border-line bg-ink/70 pl-8 pr-2.5 text-[12px] text-slate-200 placeholder:text-slate-500"
            />
          </label>
          <button
            type="button"
            onClick={() => setOnlySpreads((value) => !value)}
            aria-pressed={onlySpreads}
            title="Only teams with spreads"
            aria-label="Only teams with spreads"
            className={`focus-ring grid h-8 w-8 shrink-0 place-items-center rounded-md border transition-colors ${
              onlySpreads
                ? 'border-lime/40 bg-lime/10 text-lime'
                : 'border-line bg-ink/70 text-slate-500 hover:border-lime/25 hover:text-slate-300'
            }`}
          >
            <Sparkles className="h-4 w-4" />
          </button>
        </div>
      </header>

      {totalSpreads === 0 && (
        <p className="shrink-0 border-b border-line px-3 py-1.5 text-[11px] leading-snug text-sky-200/70">
          Official lists only — no stat spreads were published for this event.
        </p>
      )}

      {filtered.length > 0 ? (
        <ul className="grid min-h-0 flex-1 grid-rows-8 overflow-hidden">
          {filtered.map((placement) => (
            <TeamRow
              key={placement.rank}
              event={event}
              placement={placement}
              active={placement.rank === activeRank}
            />
          ))}
        </ul>
      ) : (
        <div className="min-h-0 flex-1 px-4 py-10 text-center">
          <p className="text-[13px] text-muted">No teams match that filter.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setOnlySpreads(false);
            }}
            className="focus-ring mt-3 rounded border border-line px-3 py-1.5 text-[11.5px] font-medium text-slate-300 transition-colors hover:border-lime/30 hover:text-lime"
          >
            Clear filters
          </button>
        </div>
      )}
    </section>
  );
}

function TeamRow({
  event,
  placement,
  active,
}: {
  event: VgcEvent;
  placement: Placement;
  active: boolean;
}) {
  const spreads = teamSpreadCount(placement.team);
  const recreation = hasRecreation(placement.team);

  return (
    <li className="min-h-0 overflow-hidden">
      <a
        href={hrefFor({ page: 'event', slug: event.slug, team: placement.rank })}
        aria-current={active ? 'true' : undefined}
        className={`focus-ring group relative flex h-full min-w-0 items-center gap-2.5 border-b border-line-soft px-3 py-1 transition-colors ${
          active ? 'bg-panel-2' : 'hover:bg-panel/50'
        }`}
      >
        {active && <span className="absolute inset-y-0 left-0 w-0.5 bg-lime" aria-hidden />}

        <span
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-md border font-display text-[13.5px] font-bold tabular-nums ${
            RANK_TONE[placement.rank] ?? 'border-line bg-white/[0.03] text-slate-400'
          }`}
        >
          {placement.rank}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span
              className={`truncate text-[14px] font-semibold ${
                active ? 'text-white' : 'text-slate-200 group-hover:text-white'
              }`}
            >
              {placement.player}
            </span>
            <span className="shrink-0 text-[11px] text-muted">
              {countryFlag(placement.country)} {placement.country}
            </span>
          </span>

          <span className="mt-1 flex items-center gap-1.5 text-[11px] leading-none text-muted">
            <span>{placement.record}</span>
            <span className="text-slate-700">·</span>
            <span className={spreads > 0 ? 'text-slate-400' : 'text-slate-500'}>
              {spreads > 0 ? `${spreads}/6 spreads` : 'no spread'}
            </span>
            {recreation && (
              <Sparkles
                className="h-3 w-3 text-amber-300/75"
                aria-label="Recreated spread"
              />
            )}
          </span>

          <span className="mt-1.5 flex -space-x-1.5 [@media(max-height:720px)]:hidden">
            {placement.team.pokemon.map((mon) => (
              <PokemonSprite key={`${mon.species}-${mon.sprite}`} set={mon} size={22} />
            ))}
          </span>
        </span>

        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-600 transition-colors group-hover:text-lime" />
      </a>
    </li>
  );
}
