import type { ApiRequest, ApiResponse } from '../lib/http';
import { isUpstashConfigured, seedPayload, savePayload } from '../lib/store';

/**
 * POST /api/seed — regrava o seed versionado no armazenamento.
 *
 * Protegido por SEED_SECRET (header `x-seed-secret`). Sem a env var a rota
 * fica desativada — evita que qualquer pessoa sobrescreva o banco.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST.' });
    return;
  }

  const secret = process.env.SEED_SECRET;
  if (!secret) {
    res.status(503).json({
      error: 'SEED_SECRET não configurado; rota de seed desativada.',
    });
    return;
  }

  const header = req.headers['x-seed-secret'];
  const provided = Array.isArray(header) ? header[0] : header;
  if (provided !== secret) {
    res.status(401).json({ error: 'x-seed-secret inválido.' });
    return;
  }

  try {
    await savePayload(seedPayload);
    res.status(200).json({
      ok: true,
      storage: isUpstashConfigured() ? 'upstash' : 'local',
      events: seedPayload.events.length,
      generatedAt: seedPayload.generatedAt,
    });
  } catch (error) {
    console.error('Erro em /api/seed:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Erro ao gravar o seed.',
    });
  }
}
