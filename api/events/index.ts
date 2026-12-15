import { STALE_AFTER_MS } from '../../lib/config';
import type { ApiRequest, ApiResponse } from '../../lib/http';
import { loadPayload } from '../../lib/store';

/**
 * GET /api/events — todos os eventos com Top 8 completo.
 *
 * `stale` indica que a última sincronização tem mais de 1h; o frontend então
 * dispara `POST /api/sync` em background e reconsulta sem bloquear a tela.
 */
export default async function handler(_req: ApiRequest, res: ApiResponse) {
  try {
    const { payload, storage } = await loadPayload();
    const lastSync = Date.parse(payload.syncedAt ?? payload.generatedAt);
    const stale =
      !Number.isFinite(lastSync) || Date.now() - lastSync > STALE_AFTER_MS;

    res.status(200).json({ ...payload, storage, stale });
  } catch (error) {
    console.error('Erro em /api/events:', error);
    res.status(500).json({
      error:
        error instanceof Error
          ? error.message
          : 'Erro interno ao carregar os eventos.',
    });
  }
}
