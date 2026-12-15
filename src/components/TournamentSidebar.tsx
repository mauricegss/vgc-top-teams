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
    <aside className="flex h-full min-h-0 w-full flex-col bg-ink-soft/40">
      <div className="flex h-10 shrink-0 items-center justify-between px-3">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
          Tournaments
        </h2>
        <span className="text-[11px] tabular-nums text-slate-500">{payload.events.length}</span>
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
                  className={`focus-ring group flex gap-2.5 border-l-2 px-3 py-2 transition-colors ${
                    active
                      ? 'border-lime bg-panel/70'
                      : 'border-transparent hover:bg-panel/40'
                  }`}
                >
                  <span
                    className={`mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full ${
                      LEVEL_DOT[event.level] ?? LEVEL_DOT.Special
                    }`}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span
                        className={`truncate text-[13.5px] font-semibold ${
                          active ? 'text-white' : 'text-slate-300 group-hover:text-white'
                        }`}
                      >
                        {event.shortName}
                      </span>
                      <span className="shrink-0 text-[11px] tabular-nums text-slate-500">
                        {event.placements.length}
                      </span>
                    </span>
                    <span className="mt-1 block truncate text-[10.5px] leading-none text-muted">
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
            <div className="mt-4 flex items-center justify-between px-3 pb-1">
              <h2 className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-500">
                Awaiting top cut
              </h2>
              <span className="text-[10.5px] tabular-nums text-slate-500">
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
                    className="focus-ring group flex gap-2.5 border-l-2 border-transparent px-3 py-2 transition-colors hover:bg-panel/40"
                  >
                    <span className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-line" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-1.5">
                        <span className="truncate text-[12.5px] font-medium text-slate-300 group-hover:text-white">
                          {event.shortName}
                        </span>
                        <span className="shrink-0 rounded border border-line bg-white/[0.03] px-1.5 py-0.5 text-[9px] font-semibold uppercase leading-none tracking-wide text-slate-400">
                          Pending
                        </span>
                      </span>
                      <span className="mt-1 flex items-center gap-1 text-[10.5px] leading-none text-slate-500">
                        <span className="truncate">
                          {formatDate(event.date)} · {countryFlag(event.country)} {event.city}
                        </span>
                        <ArrowUpRight className="h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="shrink-0 border-t border-line px-3 py-2 text-[10.5px] leading-snug text-slate-500 [@media(max-height:620px)]:hidden">
        <p>
          Compositions from{' '}
          <a
            href="https://victoryroad.pro/"
            target="_blank"
            rel="noreferrer"
            className="text-slate-400 underline-offset-2 hover:text-slate-200 hover:underline"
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
