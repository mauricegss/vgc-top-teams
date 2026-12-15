import { formatUpdated } from '../lib/format';
import { ArrowUpRight, Menu, Refresh } from './icons';

/** Barra superior fina: marca, temporada e atalhos. */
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
  return (
    <header className="z-30 flex h-12 shrink-0 items-center gap-2 border-b border-line bg-ink px-3 sm:px-4">
      <a href="#/" className="focus-ring flex items-center gap-2 rounded-md py-1">
        <svg viewBox="0 0 64 64" className="h-7 w-7 shrink-0" aria-hidden>
          <circle cx="32" cy="32" r="29" fill="#070a0f" stroke="#c8f751" strokeWidth="3" />
          <path d="M3 32h58" stroke="#c8f751" strokeWidth="4" />
          <circle cx="32" cy="32" r="9" fill="#070a0f" stroke="#c8f751" strokeWidth="4" />
          <circle cx="32" cy="32" r="3.5" fill="#c8f751" />
        </svg>
        <span className="font-display text-[15px] font-bold tracking-tight text-white">
          VGC <span className="text-lime">Top</span> Teams
        </span>
      </a>

      <span className="hidden text-[11px] uppercase tracking-[0.14em] text-slate-500 xl:inline">
        The Top 8, decoded
      </span>

      <div className="ml-auto flex min-w-0 items-center gap-2">
        <span className="hidden h-8 items-center gap-1.5 rounded border border-line bg-panel px-2.5 text-[11px] text-muted md:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-lime" />
          {season}
          <span className="text-slate-600">/</span>
          <span className="text-slate-300">{format}</span>
        </span>

        <span className="hidden whitespace-nowrap text-[11px] text-slate-500 2xl:inline">
          Updated {formatUpdated(generatedAt)}
        </span>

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
          className="focus-ring inline-flex h-8 shrink-0 items-center gap-1 rounded border border-line bg-panel px-2 text-[11.5px] font-medium text-slate-300 transition-colors hover:border-lime/30 hover:text-lime disabled:cursor-wait disabled:opacity-60 sm:px-2.5"
        >
          <Refresh className={`h-3.5 w-3.5${syncing ? ' animate-spin' : ''}`} />
          <span className="hidden sm:inline">{syncing ? 'Syncing' : 'Sync'}</span>
        </button>

        <a
          href="https://victoryroad.pro/2027-season-calendar"
          target="_blank"
          rel="noreferrer"
          className="focus-ring hidden h-8 items-center gap-1 rounded border border-line bg-panel px-2.5 text-[11.5px] font-medium text-slate-300 transition-colors hover:border-lime/30 hover:text-lime sm:inline-flex"
        >
          Calendar
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>

        <button
          type="button"
          onClick={onOpenEvents}
          aria-label="Open tournament list"
          className="focus-ring inline-flex h-8 items-center gap-1.5 rounded border border-line bg-panel px-2.5 text-[11.5px] font-medium text-slate-300 transition-colors hover:border-lime/30 hover:text-lime lg:hidden"
        >
          <Menu className="h-4 w-4" />
          <span className="hidden sm:inline">Tournaments</span>
        </button>
      </div>
    </header>
  );
}
