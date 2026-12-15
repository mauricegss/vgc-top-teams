/**
 * Gera `lib/seed/events.json` (seed versionado no repositório) usando o mesmo
 * pipeline do sync automático (`lib/sync.ts`).
 *
 * Uso:
 *   npm run ingest
 *
 * O site em produção se atualiza sozinho pelo cron horário (`GET /api/sync`) e
 * pelo sync disparado ao abrir quando os dados têm mais de 1h (`POST /api/sync`).
 * Este script serve para versionar o seed (fallback offline e ponto de partida
 * do Upstash/arquivo local). Para configurar fontes, edite `lib/config.ts`.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { buildSeedPayload } from '../lib/sync';

const payload = await buildSeedPayload((message) => console.log(message));

const output = path.resolve(process.cwd(), 'lib/seed/events.json');
await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, JSON.stringify(payload, null, 2) + '\n', 'utf8');

console.log(`\n✓ Seed escrito em ${output}`);
