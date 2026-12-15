import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { Redis } from '@upstash/redis';

import seed from './seed/events.json';
import type { EventsPayload } from './types';

/**
 * Armazenamento em dois modos:
 *
 *  - PRODUÇÃO: Upstash Redis quando UPSTASH_REDIS_REST_URL/TOKEN existem.
 *  - LOCAL:    `.local-store.json` na raiz do projeto, sem conta e sem deploy.
 *
 * O seed versionado (`lib/seed/events.json`) é gravado no banco na primeira
 * leitura e também quando ele for mais novo que o payload salvo (ex.: depois
 * de `npm run ingest` + deploy). O sync automático (`lib/sync.ts`) regrava o
 * payload a partir das fontes remotas.
 */
const KEY = 'vgc-top-teams:v1:payload';
const LOCK_KEY = 'vgc-top-teams:v1:sync-lock';
const LOCAL_FILE = path.join(process.cwd(), '.local-store.json');

export const seedPayload = seed as EventsPayload;

export type StorageMode = 'upstash' | 'local' | 'bundled';

export interface LoadedPayload {
  payload: EventsPayload;
  storage: StorageMode;
}

export function isUpstashConfigured(): boolean {
  return Boolean(
    (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL) &&
      (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN),
  );
}

let redis: Redis | null = null;

function getRedis(): Redis {
  if (redis) return redis;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) {
    throw new Error(
      'Upstash Redis não configurado (UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).',
    );
  }
  redis = new Redis({ url, token });
  return redis;
}

/** `true` quando `candidate` tem `generatedAt` mais recente que `current`. */
function isNewerSeed(
  candidate: EventsPayload,
  current: EventsPayload | undefined,
): boolean {
  const candidateTime = Date.parse(candidate.generatedAt ?? '');
  if (!Number.isFinite(candidateTime)) return false;
  const currentTime = Date.parse(current?.generatedAt ?? '');
  if (!Number.isFinite(currentTime)) return true;
  return candidateTime > currentTime;
}

// ------------------------------------------------------------------- local

interface LocalEntry {
  value: unknown;
  updatedAt: string;
}

async function readLocal(): Promise<Record<string, LocalEntry>> {
  try {
    const raw = await readFile(LOCAL_FILE, 'utf8');
    return JSON.parse(raw) as Record<string, LocalEntry>;
  } catch {
    return {};
  }
}

async function writeLocal(entry: LocalEntry): Promise<void> {
  const data = await readLocal();
  data[KEY] = entry;
  await writeFile(LOCAL_FILE, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

// ------------------------------------------------------------------ public

export async function loadPayload(): Promise<LoadedPayload> {
  if (isUpstashConfigured()) {
    const stored = await getRedis().get<EventsPayload>(KEY);
    if (stored?.events?.length) {
      if (isNewerSeed(seedPayload, stored)) {
        await getRedis().set(KEY, seedPayload);
        return { payload: seedPayload, storage: 'bundled' };
      }
      return { payload: stored, storage: 'upstash' };
    }
    await getRedis().set(KEY, seedPayload);
    return { payload: seedPayload, storage: 'bundled' };
  }

  const local = await readLocal();
  const stored = local[KEY]?.value as EventsPayload | undefined;
  if (stored?.events?.length) {
    if (isNewerSeed(seedPayload, stored)) {
      await writeLocal({ value: seedPayload, updatedAt: new Date().toISOString() });
      return { payload: seedPayload, storage: 'bundled' };
    }
    return { payload: stored, storage: 'local' };
  }

  await writeLocal({ value: seedPayload, updatedAt: new Date().toISOString() });
  return { payload: seedPayload, storage: 'bundled' };
}

export async function savePayload(payload: EventsPayload): Promise<void> {
  if (isUpstashConfigured()) {
    await getRedis().set(KEY, payload);
    return;
  }
  await writeLocal({ value: payload, updatedAt: new Date().toISOString() });
}

// ------------------------------------------------------------------- lock

export interface SyncLockHandle {
  release(): Promise<void>;
}

/**
 * Lock de sincronização: impede dois syncs simultâneos (cron + aba aberta +
 * botão manual). Em produção usa `SET NX PX` no Upstash; no modo local usa um
 * lock em memória do processo (o servidor local é um processo só).
 */
let localLock: { token: string; expiresAt: number } | null = null;

export async function acquireSyncLock(
  ttlMs: number,
): Promise<SyncLockHandle | null> {
  const token = randomUUID();

  if (isUpstashConfigured()) {
    const ok = await getRedis().set(LOCK_KEY, token, { nx: true, px: ttlMs });
    if (ok !== 'OK') return null;
    return {
      async release() {
        try {
          const current = await getRedis().get<string>(LOCK_KEY);
          if (current === token) await getRedis().del(LOCK_KEY);
        } catch (error) {
          console.error('Falha ao liberar lock de sync:', error);
        }
      },
    };
  }

  const now = Date.now();
  if (localLock && localLock.expiresAt > now) return null;
  localLock = { token, expiresAt: now + ttlMs };
  return {
    async release() {
      if (localLock?.token === token) localLock = null;
    },
  };
}
