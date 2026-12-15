import { MIN_SYNC_INTERVAL_MS } from '../lib/config';
import type { ApiRequest, ApiResponse } from '../lib/http';
import { runSync } from '../lib/sync';

/**
 * GET  → chamado pelo cron do Vercel (a cada hora). Exige
 *        Authorization: Bearer ${CRON_SECRET} — o Vercel injeta esse header
 *        automaticamente quando a variável CRON_SECRET está definida.
 * POST → sincronização sob demanda: disparada pelo site ao abrir com dados
 *        velhos (> 1h) e pelo botão "Sync" da barra superior. `{ force: true }`
 *        no corpo ignora o intervalo mínimo entre tentativas automáticas.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method === 'GET') {
    const secret = process.env.CRON_SECRET;
    const auth = req.headers.authorization;
    if (!secret || auth !== `Bearer ${secret}`) {
      res.status(401).json({ error: 'Não autorizado.' });
      return;
    }
  } else if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use GET (cron) ou POST.' });
    return;
  }

  const body =
    req.body && typeof req.body === 'object'
      ? (req.body as { force?: boolean })
      : {};
  const force = req.method === 'POST' && body.force === true;

  try {
    const result = await runSync({
      minIntervalMs:
        req.method === 'POST' && !force ? MIN_SYNC_INTERVAL_MS : 0,
    });

    if (result.locked) {
      res.status(409).json({
        ...result,
        error: 'Já existe uma sincronização em andamento.',
      });
      return;
    }

    if (result.skipped) {
      res.status(200).json({
        ...result,
        message: 'Sincronização recente; nada a fazer.',
      });
      return;
    }

    res.status(200).json(result);
  } catch (error) {
    console.error('Erro em /api/sync:', error);
    res.status(500).json({
      error:
        error instanceof Error
          ? error.message
          : 'Erro interno na sincronização.',
    });
  }
}
