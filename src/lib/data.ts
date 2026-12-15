import seedJson from '../../lib/seed/events.json';
import type { EventsPayload } from '../../lib/types';

export const seedPayload = seedJson as unknown as EventsPayload;

export interface LoadedData {
  payload: EventsPayload;
  storage: 'upstash' | 'local' | 'bundled' | 'unknown';
  /** true quando a última sincronização no servidor tem mais de 1h. */
  stale: boolean;
}

export interface SyncRequestResult {
  ok: boolean;
  locked?: boolean;
  skipped?: boolean;
  changed?: boolean;
  error?: string;
}

/** Busca os dados na API; se ela não existir (dev sem API), usa o seed local. */
export async function fetchPayload(): Promise<LoadedData | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch('/api/events', {
      signal: controller.signal,
      headers: { accept: 'application/json' },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as EventsPayload & {
      storage?: LoadedData['storage'];
      stale?: boolean;
    };
    if (!Array.isArray(json.events) || json.events.length === 0) return null;
    return {
      payload: json,
      storage: json.storage ?? 'unknown',
      stale: Boolean(json.stale),
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/** Pede uma sincronização no servidor (POST /api/sync). */
export async function requestSync(
  options: { force?: boolean } = {},
): Promise<SyncRequestResult | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 110_000);

  try {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ force: Boolean(options.force) }),
      signal: controller.signal,
    });
    let json: Record<string, unknown> = {};
    try {
      json = (await res.json()) as Record<string, unknown>;
    } catch {
      // resposta sem JSON (ex.: preview estático sem API)
    }
    const message = typeof json.error === 'string' ? json.error : undefined;
    if (res.status === 409) {
      return { ok: false, locked: true, error: message };
    }
    if (!res.ok) {
      return { ok: false, error: message ?? `HTTP ${res.status}` };
    }
    return {
      ok: true,
      skipped: Boolean(json.skipped),
      changed: Boolean(json.changed),
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}
