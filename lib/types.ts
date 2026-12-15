/** Tipos compartilhados entre o frontend (src) e as API routes (api). */

export type EventLevel = 'International' | 'Regional' | 'Special' | 'Premier Ball League';

/** Champions usa "stat points" (máx. 32 por atributo); formatos antigos usam EVs. */
export type StatKind = 'stat-points' | 'evs';

export interface StatSpread {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

export interface Move {
  name: string;
  /** Tipo do move (ex.: "Dark"), usado para colorir os chips. */
  type: string;
}

export interface PokemonSet {
  /** Nome como aparece no time (ex.: "Garchomp Mega Z"). */
  species: string;
  /** Nome no formato Showdown/Pokédex (ex.: "Garchomp-Mega-Z"). */
  dexName: string;
  /** Slug usado pelo CDN de sprites. */
  sprite: string;
  types: string[];
  item?: string;
  ability?: string;
  nature?: string;
  level?: number;
  moves: Move[];
  stats?: StatSpread;
  statsKind?: StatKind;
}

export type SourceKind = 'open-team-list' | 'player' | 'recreation' | 'article';

export interface TeamSource {
  kind: SourceKind;
  label: string;
  /** Texto curto opcional exibido no pill da UI (ex.: "X post", "Team report"). */
  pill?: string;
  url: string;
  author?: string;
  /** true quando a fonte publica spread (stat points/EVs). */
  includesStats: boolean;
  note?: string;
}

export interface Team {
  pokemon: PokemonSet[];
  /** Todas as fontes usadas/consultadas para este time. */
  sources: TeamSource[];
}

export interface Placement {
  rank: number;
  /** Cartel suíço/fase final quando publicado (ex.: "10-2"). */
  record: string;
  /** Código ISO de 3 letras (ex.: "USA"). */
  country: string;
  player: string;
  /** Perfil público do jogador (X/Twitter), quando conhecido. */
  twitter?: string;
  team: Team;
  note?: string;
}

export interface VgcEvent {
  slug: string;
  name: string;
  shortName: string;
  level: EventLevel;
  /** ISO date (YYYY-MM-DD). */
  startDate: string;
  endDate: string;
  city: string;
  country: string;
  countryName: string;
  format: string;
  playerCount?: number;
  champion: string;
  placements: Placement[];
  links: { label: string; url: string }[];
  updatedAt: string;
}

/** Eventos recentes que ainda não têm Top 8 aberto publicado. */
export interface PendingEvent {
  slug: string;
  name: string;
  shortName: string;
  date: string;
  city: string;
  country: string;
  countryName: string;
  level: EventLevel;
  url: string;
  note: string;
}

export interface EventsPayload {
  season: string;
  format: string;
  /** Última mudança de conteúdo (ou geração do seed). Exibido como "Updated". */
  generatedAt: string;
  /** Última sincronização concluída (mesmo sem mudança de conteúdo). */
  syncedAt?: string;
  events: VgcEvent[];
  pendingEvents: PendingEvent[];
}
