import type { EventLevel } from '../../lib/types';

/** Cores por nível de evento, compartilhadas entre sidebar e cabeçalho. */
export const LEVEL_TAG: Record<EventLevel, string> = {
  International: 'border-accent/40 bg-accent/10 text-accent-soft',
  Regional: 'border-link/35 bg-link/10 text-link-soft',
  Special: 'border-ink-600 bg-ink-800 text-paper-dim',
  'Premier Ball League': 'border-ok/35 bg-ok/10 text-ok',
};

export const LEVEL_DOT: Record<EventLevel, string> = {
  International: 'bg-accent',
  Regional: 'bg-link',
  Special: 'bg-faint',
  'Premier Ball League': 'bg-ok',
};
