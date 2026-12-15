import type { ApiRequest, ApiResponse } from '../../lib/http';
import { loadPayload } from '../../lib/store';

/** GET /api/events/:slug — um evento com o Top 8 completo. */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  const raw = req.query?.slug;
  const slug = Array.isArray(raw) ? raw[0] : raw;

  if (!slug) {
    res.status(400).json({ error: 'Slug do evento é obrigatório.' });
    return;
  }

  try {
    const { payload, storage } = await loadPayload();
    const event = payload.events.find((item) => item.slug === slug);

    if (!event) {
      res.status(404).json({ error: `Evento não encontrado: ${slug}` });
      return;
    }

    res.status(200).json({ ...event, storage });
  } catch (error) {
    console.error(`Erro em /api/events/${slug}:`, error);
    res.status(500).json({
      error:
        error instanceof Error
          ? error.message
          : 'Erro interno ao carregar o evento.',
    });
  }
}
