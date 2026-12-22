import { useEffect, useRef } from 'react';

import type { EventsPayload } from '../../lib/types';
import { Close } from './icons';
import { TournamentSidebar } from './TournamentSidebar';

/** Gaveta de torneios no mobile/tablet. */
export function EventsSheet({
  payload,
  activeSlug,
  onClose,
}: {
  payload: EventsPayload;
  activeSlug?: string;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;

      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);

      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const inside = panelRef.current.contains(document.activeElement);

      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKeyDown);
      opener?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        aria-label="Close tournament list"
        onClick={onClose}
        className="animate-fade absolute inset-0 cursor-default bg-black/70"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Tournaments"
        className="animate-slide-in absolute inset-y-0 left-0 flex w-[min(88vw,340px)] flex-col border-r border-ink-700 bg-ink-950 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-ink-800 px-4">
          <div className="min-w-0">
            <p className="font-display text-[17px] font-semibold leading-none text-paper">
              Tournaments
            </p>
            <p className="mt-1 text-xs text-muted">Season {payload.season}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="icon-btn h-11 w-11"
          >
            <Close className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1">
          <TournamentSidebar payload={payload} activeSlug={activeSlug} onNavigate={onClose} />
        </div>
      </div>
    </div>
  );
}
