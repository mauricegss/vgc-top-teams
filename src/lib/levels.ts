import type { EventLevel } from '../../lib/types';

/** Cores por nível de evento, compartilhadas entre sidebar e cabeçalho. */
export const LEVEL_TAG: Record<EventLevel, string> = {
  International: 'border-violet/40 bg-violet/10 text-violet-200',
  Regional: 'border-sky/30 bg-sky/10 text-sky-200',
  Special: 'border-line bg-white/5 text-slate-300',
  'Premier Ball League': 'border-lime/30 bg-lime/10 text-lime',
};

export const LEVEL_DOT: Record<EventLevel, string> = {
  International: 'bg-violet',
  Regional: 'bg-sky',
  Special: 'bg-slate-400',
  'Premier Ball League': 'bg-lime',
};
