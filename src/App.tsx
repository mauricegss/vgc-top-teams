import { useCallback, useEffect, useRef, useState } from 'react';

import { AppBar } from './components/AppBar';
import { EventsSheet } from './components/EventsSheet';
import { TeamDetail, TeamDetailEmpty } from './components/TeamDetail';
import { TeamIndex } from './components/TeamIndex';
import { TournamentSidebar } from './components/TournamentSidebar';
import { fetchPayload, requestSync, seedPayload } from './lib/data';
import { navigate, useRoute } from './lib/router';
import type { EventsPayload } from '../lib/types';

/** Enquanto o site está aberto, reconsulta os dados a cada 5 minutos. */
const DATA_POLL_MS = 5 * 60 * 1000;
/** Se o sync falhar (rede), tenta de novo depois. */
const STALE_RETRY_MS = 15 * 1000;
/** Se outra sincronização estiver rodando (cron/outra aba), reconsulta antes. */
const LOCK_RETRY_MS = 6 * 1000;

export default function App() {
  const [payload, setPayload] = useState<EventsPayload>(seedPayload);
  const [eventsOpen, setEventsOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const route = useRoute();
  const syncingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const manualSync = useCallback(async () => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    setSyncing(true);
    try {
      await requestSync({ force: true });
      const loaded = await fetchPayload();
      if (loaded && mountedRef.current) setPayload(loaded.payload);
    } finally {
      syncingRef.current = false;
      if (mountedRef.current) setSyncing(false);
    }
  }, []);

  // Atualização automática sem manutenção: ao abrir o site (se os dados
  // tiverem mais de 1h), a cada 5 min com a aba aberta e ao voltar para a aba.
  useEffect(() => {
    let cancelled = false;
    let retryTimer: number | undefined;

    const scheduleRetry = (delay: number) => {
      window.clearTimeout(retryTimer);
      retryTimer = window.setTimeout(() => {
        void tick();
      }, delay);
    };

    const applyLoaded = async () => {
      const loaded = await fetchPayload();
      if (cancelled || !loaded) return null;
      if (mountedRef.current) setPayload(loaded.payload);
      return loaded;
    };

    const tick = async () => {
      const loaded = await applyLoaded();
      if (cancelled || !loaded) return;
      if (!loaded.stale) return;
      if (syncingRef.current) {
        scheduleRetry(LOCK_RETRY_MS);
        return;
      }
      syncingRef.current = true;
      setSyncing(true);
      try {
        const result = await requestSync({ force: false });
        if (cancelled) return;
        if (result?.locked) {
          scheduleRetry(LOCK_RETRY_MS);
          return;
        }
        const after = await applyLoaded();
        if (after?.stale) scheduleRetry(STALE_RETRY_MS);
      } finally {
        syncingRef.current = false;
        if (!cancelled) setSyncing(false);
      }
    };

    void tick();
    const interval = window.setInterval(() => {
      void tick();
    }, DATA_POLL_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !syncingRef.current) {
        void tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.clearTimeout(retryTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Fecha a gaveta ao navegar (evento/time) e restaura o scroll da página.
  useEffect(() => {
    setEventsOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route]);

  const selectedEvent =
    route.page === 'event'
      ? payload.events.find((event) => event.slug === route.slug)
      : payload.events[0];

  const activePlacement =
    selectedEvent && route.page === 'event' && route.team !== undefined
      ? selectedEvent.placements.find((placement) => placement.rank === route.team)
      : undefined;

  const closeSheet = useCallback(() => setEventsOpen(false), []);

  const missing =
    route.page === 'event' && !selectedEvent
      ? route.slug
      : null;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink text-slate-200">
      <AppBar
        season={payload.season}
        format={payload.format}
        generatedAt={payload.generatedAt}
        syncing={syncing}
        onSync={manualSync}
        onOpenEvents={() => setEventsOpen(true)}
      />

      <div className="flex min-h-0 flex-1">
        <div className="hidden w-[264px] shrink-0 border-r border-line lg:block">
          <TournamentSidebar payload={payload} activeSlug={selectedEvent?.slug} />
        </div>

        {selectedEvent ? (
          <>
            <div
              className={`min-h-0 w-full shrink-0 border-r border-line lg:flex lg:w-[344px] ${
                activePlacement ? 'hidden' : 'flex'
              }`}
            >
              <TeamIndex key={selectedEvent.slug} event={selectedEvent} activeRank={activePlacement?.rank} />
            </div>

            {activePlacement ? (
              <TeamDetail
                key={`${selectedEvent.slug}-${activePlacement.rank}`}
                event={selectedEvent}
                placement={activePlacement}
                onBack={() => navigate({ page: 'event', slug: selectedEvent.slug })}
              />
            ) : (
              <TeamDetailEmpty event={selectedEvent} />
            )}
          </>
        ) : (
          <main className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center px-6 text-center">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              404 · Event not found
            </span>
            <h1 className="mt-2 font-display text-xl font-bold text-white">
              That event isn&apos;t in the archive yet.
            </h1>
            <p className="mt-2 max-w-sm text-[12.5px] leading-relaxed text-slate-400">
              We only add an event after its full Top 8 and team lists are published.
              {missing ? ` “${missing}” is not one of them.` : ''}
            </p>
            {payload.events[0] && (
              <a
                href={`#/events/${payload.events[0].slug}`}
                className="focus-ring mt-4 inline-flex h-9 items-center gap-1.5 rounded-md bg-lime px-3.5 text-[12px] font-semibold text-[#0a0f05] transition-colors hover:bg-lime-soft"
              >
                Open latest event
              </a>
            )}
          </main>
        )}
      </div>

      {eventsOpen && (
        <EventsSheet
          payload={payload}
          activeSlug={selectedEvent?.slug}
          onClose={closeSheet}
        />
      )}
    </div>
  );
}
