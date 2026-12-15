import type { ApiRequest, ApiResponse } from '../lib/http';
import { isUpstashConfigured, loadPayload } from '../lib/store';

/** GET /api/health — confirma o modo de armazenamento e a versão dos dados. */
export default async function handler(_req: ApiRequest, res: ApiResponse) {
  try {
    const { payload, storage } = await loadPayload();
    res.status(200).json({
      ok: true,
      storage,
      upstashConfigured: isUpstashConfigured(),
      season: payload.season,
      events: payload.events.map((event) => ({
        slug: event.slug,
        teams: event.placements.length,
        updatedAt: event.updatedAt,
      })),
      generatedAt: payload.generatedAt,
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      error:
        error instanceof Error ? error.message : 'Erro ao carregar o payload.',
    });
  }
}

export const runtime = 'nodejs';
