import type { EventsPayload } from '../../lib/types';
import { countryFlag, formatDate, formatDateRange, formatUpdated } from '../lib/format';
import { LEVEL_DOT } from '../lib/levels';
import { hrefFor } from '../lib/router';
import { ArrowUpRight } from './icons';

/** Lista de torneios (eventos completos) e eventos ainda sem Top 8. */
export function TournamentSidebar({
  payload,
  activeSlug,
  onNavigate,
}: {
  payload: EventsPayload;
  activeSlug?: string;
  onNavigate?: () => void;
}) {
  return (
    <aside className="flex h-full min-h-0 w-full flex-col bg-ink-950">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-ink-800 px-4">
        <h2 className="font-display text-[17px] font-semibold leading-none text-paper">
          Tournaments
        </h2>
        <span className="rounded-md border border-ink-700 bg-ink-900 px-2 py-1 text-xs leading-none tabular-nums text-muted">
          {payload.events.length}
        </span>
      </div>

      <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-2">
        <ul>
          {payload.events.map((event) => {
            const active = event.slug === activeSlug;
            return (
              <li key={event.slug}>
                <a
                  href={hrefFor({ page: 'event', slug: event.slug })}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={`group flex gap-2.5 border-l-2 px-4 py-3 transition-colors ${
                    active
                      ? 'border-accent bg-ink-850'
                      : 'border-transparent hover:bg-ink-900'
                  }`}
                >
                  <span
                    className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${
                      LEVEL_DOT[event.level] ?? LEVEL_DOT.Special
                    }`}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span
                        className={`truncate text-sm font-semibold leading-tight ${
                          active ? 'text-paper' : 'text-paper-dim group-hover:text-paper'
                        }`}
                      >
                        {event.shortName}
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-muted">
                        {event.placements.length}
                      </span>
                    </span>
                    <span className="mt-1 block truncate text-[13px] leading-tight text-muted">
                      {formatDateRange(event.startDate, event.endDate)} ·{' '}
                      {countryFlag(event.country)} {event.city}
                    </span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>

        {payload.pendingEvents.length > 0 && (
          <>
            <div className="mt-4 flex items-center justify-between px-4 pb-1.5 pt-2">
              <h2 className="text-xs font-semibold text-muted">Awaiting top cut</h2>
              <span className="text-xs tabular-nums text-muted">
                {payload.pendingEvents.length}
              </span>
            </div>
            <ul>
              {payload.pendingEvents.map((event) => (
                <li key={event.slug}>
                  <a
                    href={event.url}
                    target="_blank"
                    rel="noreferrer"
                    title={event.note}
                    onClick={onNavigate}
                    className="group flex gap-2.5 border-l-2 border-transparent px-4 py-2.5 transition-colors hover:bg-ink-900"
                  >
                    <span
                      className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-ink-600"
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-paper-dim group-hover:text-paper">
                          {event.shortName}
                        </span>
                        <span className="shrink-0 rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-xs leading-none text-muted">
                          Pending
                        </span>
                      </span>
                      <span className="mt-1 flex items-center gap-1 text-xs leading-tight text-muted">
                        <span className="truncate">
                          {formatDate(event.date)} · {countryFlag(event.country)} {event.city}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="shrink-0 border-t border-ink-800 px-4 py-3 text-xs leading-relaxed text-muted">
        <p>
          Compositions from{' '}
          <a
            href="https://victoryroad.pro/"
            target="_blank"
            rel="noreferrer"
            className="text-paper-dim underline-offset-2 hover:text-paper hover:underline"
          >
            Victory Road
          </a>
          ; spreads are player-published or clearly marked recreations.
        </p>
        <p className="mt-1.5">
          Updated {formatUpdated(payload.generatedAt)} · Fan project, not affiliated with TPC.
        </p>
      </div>
    </aside>
  );
}
