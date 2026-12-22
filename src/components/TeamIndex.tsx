import { useMemo, useState } from 'react';

import type { Placement, VgcEvent } from '../../lib/types';
import { countryFlag, formatDateRange, hasRecreation, teamSpreadCount } from '../lib/format';
import { LEVEL_TAG } from '../lib/levels';
import { hrefFor } from '../lib/router';
import { ArrowRight, Chart, Pencil, Search } from './icons';
import { PokemonSprite } from './ui';

const RANK_TONE: Record<number, string> = {
  1: 'border-accent/50 bg-accent/15 text-accent-soft',
  2: 'border-ink-600 bg-ink-800 text-paper',
  3: 'border-warn/45 bg-warn/10 text-warn',
};

/** Coluna do meio: cabeçalho do evento + Top 8. */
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
    <section className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-ink-950">
      <header className="shrink-0 border-b border-ink-800 px-3.5 pb-3 pt-3.5 sm:px-4">
        <div className="flex items-center gap-2">
          <span
            className={`rounded border px-2 py-0.5 text-xs font-semibold leading-none ${
              LEVEL_TAG[event.level] ?? LEVEL_TAG.Special
            }`}
          >
            {event.level}
          </span>
          <span className="truncate text-xs text-muted">{event.format}</span>
          <span className="ml-auto shrink-0 text-xs tabular-nums text-muted">
            {event.placements.length} teams
          </span>
        </div>

        <h1
          className="mt-2 line-clamp-2 font-display text-[22px] font-semibold leading-[1.1] text-paper"
          title={event.name}
        >
          {event.name}
        </h1>
        <p className="mt-1.5 truncate text-[13px] leading-snug text-muted">
          {formatDateRange(event.startDate, event.endDate)} · {countryFlag(event.country)}{' '}
          {event.city}
          {event.playerCount ? ` · ${event.playerCount.toLocaleString('en-US')} players` : ''}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-none text-muted">
          <span className={totalSpreads > 0 ? 'text-paper-dim' : 'text-warn'}>
            {totalSpreads > 0 ? `${totalSpreads}/48 spreads` : 'No spreads published'}
          </span>
          {recreationTeams > 0 && (
            <span className="inline-flex items-center gap-1 text-warn">
              <Pencil className="h-3.5 w-3.5 shrink-0" />
              {recreationTeams} recreated
            </span>
          )}
        </div>

        <div className="mt-3 flex items-center gap-2">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Player, Pokémon or move"
              aria-label="Search teams"
              className="h-11 w-full rounded-md border border-ink-700 bg-ink-900 pl-9 pr-3 text-base text-paper outline-none transition-colors placeholder:text-faint focus:border-accent lg:h-10 lg:text-sm"
            />
          </label>
          <button
            type="button"
            onClick={() => setOnlySpreads((value) => !value)}
            aria-pressed={onlySpreads}
            title="Only teams with spreads"
            aria-label="Only teams with spreads"
            className={`grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-md border transition-colors lg:h-10 lg:w-10 ${
              onlySpreads
                ? 'border-accent/50 bg-accent/10 text-accent'
                : 'border-ink-700 bg-ink-900 text-muted hover:border-ink-600 hover:text-paper'
            }`}
          >
            <Chart className="h-4 w-4" />
          </button>
        </div>
      </header>

      {totalSpreads === 0 && (
        <p className="shrink-0 border-b border-ink-800 px-4 py-2 text-[13px] leading-snug text-muted">
          Official lists only — no stat spreads were published for this event.
        </p>
      )}

      {filtered.length > 0 ? (
        <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
          <ul className="team-rows">
            {filtered.map((placement) => (
              <TeamRow
                key={placement.rank}
                event={event}
                placement={placement}
                active={placement.rank === activeRank}
              />
            ))}
          </ul>
        </div>
      ) : (
        <div className="min-h-0 flex-1 px-4 py-10 text-center">
          <p className="text-sm text-muted">No teams match that filter.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setOnlySpreads(false);
            }}
            className="mt-3 h-10 cursor-pointer rounded-md border border-ink-700 px-4 text-[13px] font-medium text-paper-dim transition-colors hover:border-accent hover:text-accent"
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
        className={`group relative flex h-full min-w-0 items-center gap-3 border-b border-ink-800 px-3.5 py-2.5 transition-colors sm:px-4 lg:py-1.5 ${
          active ? 'bg-ink-850' : 'hover:bg-ink-900'
        }`}
      >
        {active && <span className="absolute inset-y-0 left-0 w-0.5 bg-accent" aria-hidden />}

        <span
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-md border font-display text-lg font-semibold leading-none tabular-nums ${
            RANK_TONE[placement.rank] ?? 'border-ink-700 bg-ink-900 text-paper-dim'
          }`}
        >
          {placement.rank}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-2">
            <span
              className={`truncate text-[15px] font-semibold leading-tight ${
                active ? 'text-paper' : 'text-paper-dim group-hover:text-paper'
              }`}
            >
              {placement.player}
            </span>
            <span className="hidden shrink-0 items-center gap-1 text-xs text-muted sm:inline-flex">
              {countryFlag(placement.country)} {placement.country}
            </span>
          </span>

          <span className="mt-1 flex items-center gap-1.5 text-xs leading-none text-muted">
            <span className="shrink-0">{placement.record}</span>
            <span className="shrink-0 text-ink-600">·</span>
            <span className={`truncate ${spreads > 0 ? 'text-paper-dim' : 'text-faint'}`}>
              {spreads > 0 ? `${spreads}/6 spreads` : 'no spread'}
            </span>
            {recreation && (
              <Pencil className="h-3.5 w-3.5 shrink-0 text-warn" aria-label="Recreated spread" />
            )}
          </span>

          <span className="team-sprites mt-2 items-center gap-0.5">
            {placement.team.pokemon.map((mon) => (
              <PokemonSprite key={`${mon.species}-${mon.sprite}`} set={mon} size={24} />
            ))}
          </span>
        </span>

        <ArrowRight className="h-4 w-4 shrink-0 text-faint transition-colors group-hover:text-accent" />
      </a>
    </li>
  );
}
