import { formatUpdated } from '../lib/format';
import { ArrowUpRight, BrandMark, Menu, Refresh } from './icons';

/** Barra superior: marca, temporada e ações. No mobile as ações ficam numa linha própria. */
export function AppBar({
  season,
  format,
  generatedAt,
  syncing,
  onSync,
  onOpenEvents,
}: {
  season: string;
  format: string;
  generatedAt: string;
  syncing: boolean;
  onSync: () => void;
  onOpenEvents: () => void;
}) {
  const actionClass =
    'inline-flex h-11 min-w-0 shrink-0 items-center justify-center gap-1.5 rounded-md border border-ink-700 bg-ink-900 px-2.5 text-[13px] font-medium text-paper-dim transition-colors hover:border-ink-600 hover:bg-ink-850 hover:text-paper sm:h-9';

  return (
    <header className="relative z-30 shrink-0 border-b border-ink-800 bg-ink-950 px-3 py-2 sm:flex sm:h-14 sm:items-center sm:gap-2.5 sm:px-4 sm:py-0">
      <div className="flex min-w-0 items-center gap-3">
        <a
          href="#/"
          className="flex min-w-0 items-center gap-2 rounded-md py-1"
          aria-label="VGC Top Teams — latest event"
        >
          <BrandMark className="h-5 w-5 shrink-0 text-accent" />
          <span className="truncate font-display text-[17px] font-semibold leading-none text-paper sm:text-lg">
            VGC <span className="font-medium text-paper-dim">Top Teams</span>
          </span>
        </a>

        <span className="ml-auto hidden h-8 min-w-0 items-center gap-1.5 rounded-md border border-ink-700 bg-ink-900 px-2.5 text-xs text-muted md:inline-flex">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
          <span className="shrink-0 text-paper-dim">{season}</span>
          <span className="shrink-0 text-ink-600">/</span>
          <span className="max-w-[170px] truncate">{format}</span>
        </span>

        <span
          className="hidden whitespace-nowrap text-xs text-muted xl:inline"
          title={`Updated ${formatUpdated(generatedAt)}`}
        >
          Updated {formatUpdated(generatedAt)}
        </span>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-2 sm:contents">
        <button
          type="button"
          onClick={onOpenEvents}
          aria-label="Open tournament list"
          className={`${actionClass} lg:hidden`}
        >
          <Menu className="h-4 w-4 shrink-0" />
          <span className="truncate">Events</span>
        </button>

        <button
          type="button"
          onClick={onSync}
          disabled={syncing}
          aria-label={syncing ? 'Syncing data' : 'Sync data now'}
          title={
            syncing
              ? 'Syncing with the sources…'
              : `Sync data now · updated ${formatUpdated(generatedAt)}`
          }
          className="inline-flex h-11 min-w-0 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-accent px-2.5 text-[13px] font-semibold text-on-accent transition-colors hover:bg-accent-soft disabled:cursor-wait disabled:opacity-60 sm:order-2 sm:ml-auto sm:h-9"
        >
          {syncing ? (
            <span
              className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-on-accent/30 border-t-on-accent"
              aria-hidden
            />
          ) : (
            <Refresh className="h-4 w-4 shrink-0" />
          )}
          <span className="truncate">{syncing ? 'Syncing' : 'Sync'}</span>
        </button>

        <a
          href="https://victoryroad.pro/2027-season-calendar"
          target="_blank"
          rel="noreferrer"
          className={`${actionClass} sm:order-3`}
        >
          <span className="truncate">Calendar</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
        </a>
      </div>
    </header>
  );
}
