/**
 * Configuração das fontes do site — editar só aqui quando quiser adicionar
 * um evento, uma fonte publicada pelo jogador ou uma recriação.
 *
 * Tudo o que tem URL configurada (Victory Road, VRPastes, Poképastes do
 * jogador, Poképastes de recriação) é buscado de novo a cada sincronização:
 *   - cron do Vercel de hora em hora (`GET /api/sync`);
 *   - ao abrir o site quando os dados têm mais de 1h (`POST /api/sync`).
 *
 * O que ainda depende de configuração manual:
 *   - jogador que publicou SÓ os prints (sem Poképaste): transcreva os
 *     stat points do print "Stats" em `playerTeams[rank].screenshotSpreads`
 *     (ver comentário em `ScreenshotSpreadConfig`);
 *   - novas recriações do Marco Fiero: adicione a URL do Poképaste no mapa
 *     `recreation.pastes`;
 *   - um evento que ainda não está na lista: cadastre em `PENDING_EVENTS`
 *     (ele vira evento completo sozinho assim que o Victory Road publicar a
 *     tabela "Top cut").
 */
import type { EventLevel, SourceKind } from './types';

export const SEASON = '2027';
export const FORMAT = 'Regulation Set M-C';

/** Dados com mais de 1h são considerados velhos e disparam sync ao abrir o site. */
export const STALE_AFTER_MS = 60 * 60 * 1000;

/** Intervalo mínimo entre POSTs automáticos (botão manual com force ignora). */
export const MIN_SYNC_INTERVAL_MS = 15 * 1000;

/** Tempo máximo que o lock de sincronização fica preso se o processo morrer. */
export const SYNC_LOCK_TTL_MS = 2 * 60 * 1000;

export interface RecreationConfig {
  postUrl: string;
  author: string;
  /** rank -> URL do pokepaste */
  pastes: Record<number, string>;
}

export interface PlayerLinkConfig {
  /** Texto curto do pill (ex.: "X post", "Team report"). */
  pill: string;
  label: string;
  url: string;
  kind: SourceKind;
  includesStats?: boolean;
  author?: string;
  note?: string;
}

/**
 * Spread transcrito dos prints do próprio jogador (Pokémon Champions >
 * "Replicate This Battle Team?"), usado quando ele NÃO publicou Poképaste.
 *
 * Convenção das telas (mesma do vgc-channel-teams): são duas abas,
 * `Moves & More` e `Stats`, e a aba ATIVA fica verde. Itens, habilidades,
 * naturezas e golpes vêm do OTS oficial (e podem ser conferidos em
 * `Moves & More`); os stat points de cada Pokémon são lidos do print `Stats`.
 * O código de réplica pode aparecer só dentro do print — transcreva-o em
 * `replicaCode` e comente na `note`. Use prints só quando não existir paste.
 */
export interface ScreenshotSpreadConfig {
  /** Espécie como no time/OTS (ex.: "Raichu Mega Y", "Floette Mega", "Incineroar"). */
  species: string;
  /** Stat points lidos do print "Stats" (ex.: "32 HP / 4 Def / 7 SpD / 23 Spe"). */
  stats: string;
}

/** Time cujo spread foi publicado pelo próprio jogador (prioridade sobre recriações). */
export interface PlayerTeamConfig {
  /** Poképaste com os spreads publicados pelo jogador (quando existe). */
  pasteUrl?: string;
  /**
   * Fallback para post só com prints: spreads transcritos das telas do dono.
   * Ignorado se `pasteUrl` existir — Poképaste sempre tem prioridade.
   */
  screenshotSpreads?: ScreenshotSpreadConfig[];
  /**
   * Link do post com os prints (normalmente o tweet do jogador). Se omitido,
   * usa a URL do primeiro item de `links`. Se o mesmo link também estiver em
   * `links`, ele é ignorado para não duplicar o pill; use `links` para fontes
   * extras (relato, vídeo etc.).
   */
  screenshotUrl?: string;
  /** Texto do pill da fonte do spread; padrão "Player paste" / "Screenshots". */
  spreadPill?: string;
  /** Label/tooltip da fonte do spread; padrão "Player paste" / "Screenshots". */
  spreadLabel?: string;
  /** Atribuição exibida no pill e no title. */
  author: string;
  /** Código de réplica/Team ID no jogo, quando divulgado (inclusive só no print). */
  replicaCode?: string;
  note: string;
  links: PlayerLinkConfig[];
}

export interface EventConfig {
  slug: string;
  name: string;
  shortName: string;
  level: EventLevel;
  startDate: string;
  endDate: string;
  city: string;
  country: string;
  countryName: string;
  format: string;
  playerCount?: number;
  vrUrl: string;
  /** rank -> fonte publicada pelo dono do time (vence a recriação). */
  playerTeams?: Record<number, PlayerTeamConfig>;
  recreation?: RecreationConfig;
}

/**
 * Evento futuro/aguardando publicação: fica na lista "Awaiting top cut" e é
 * promovido automaticamente para a lista principal quando a página do Victory
 * Road passar a ter a tabela "Top cut". Aceita `playerTeams`/`recreation`
 * opcionais para quando o Top 8 sair.
 */
export interface PendingEventConfig {
  slug: string;
  name: string;
  shortName: string;
  level: EventLevel;
  startDate: string;
  endDate: string;
  /** Data exibida na UI enquanto o evento está pendente (ISO YYYY-MM-DD). */
  date: string;
  city: string;
  country: string;
  countryName: string;
  playerCount?: number;
  vrUrl: string;
  note: string;
  playerTeams?: Record<number, PlayerTeamConfig>;
  recreation?: RecreationConfig;
}

export const MARCO = 'Marco Fiero';

export const EVENTS: EventConfig[] = [
  {
    slug: '2027-las-vegas',
    name: '2027 Las Vegas Regional Championships',
    shortName: 'Las Vegas Regional',
    level: 'Regional',
    startDate: '2026-12-05',
    endDate: '2026-12-06',
    city: 'Las Vegas, Nevada',
    country: 'USA',
    countryName: 'United States',
    format: FORMAT,
    playerCount: 984,
    vrUrl: 'https://victoryroad.pro/2027-las-vegas/',
  },
  {
    slug: '2027-stuttgart',
    name: '2027 Stuttgart Regional Championships',
    shortName: 'Stuttgart Regional',
    level: 'Regional',
    startDate: '2026-11-28',
    endDate: '2026-11-29',
    city: 'Stuttgart',
    country: 'DEU',
    countryName: 'Germany',
    format: FORMAT,
    playerCount: 892,
    vrUrl: 'https://victoryroad.pro/2027-stuttgart/',
    playerTeams: {
      1: {
        pasteUrl: 'https://pokepast.es/5c69fd4d0f100991',
        author: 'Koen van Cann (@koon_ky)',
        replicaCode: 'JUS5PKYWKR',
        note: "Stat spread from the player's shared team (replica code JUS5PKYWKR; paste via VGCPastes).",
        links: [
          {
            pill: 'X post',
            label: "Player's shared team post on X",
            url: 'https://x.com/koon_ky/status/2127174107791761601',
            kind: 'player',
            includesStats: true,
            author: 'Koen van Cann (@koon_ky)',
            note: 'Post where the player shared the team and replica code JUS5PKYWKR.',
          },
        ],
      },
      2: {
        pasteUrl: 'https://pokepast.es/3fc65edf904820fa',
        author: 'Frederik Høj Nielsen (@Hoej_Hs)',
        replicaCode: 'YCGFDA1FLX',
        note: "Stat spread from the player's shared team (replica code YCGFDA1FLX; paste via VGCPastes, shared with Nikolaj Høj).",
        links: [
          {
            pill: 'X post',
            label: "Player's shared team post on X",
            url: 'https://x.com/Hoej_Hs/status/2127094027166347448',
            kind: 'player',
            includesStats: true,
            author: 'Frederik Høj Nielsen (@Hoej_Hs)',
            note: 'Post where the player shared the team and replica code YCGFDA1FLX.',
          },
        ],
      },
      3: {
        pasteUrl: 'https://pokepast.es/95df30a60aa79845',
        author: 'Antoine Guyader (@AntoineDG26)',
        replicaCode: '93XG403UJ6',
        note: "Stat spread published by the player (owner's paste, replica code 93XG403UJ6; built with Karl & Rayan).",
        links: [
          {
            pill: 'X post',
            label: "Player's team post on X",
            url: 'https://x.com/AntoineDG26/status/2127458052433485851',
            kind: 'player',
            includesStats: true,
            author: 'Antoine Guyader (@AntoineDG26)',
            note: 'Post where the player shared the owner-built paste and replica code 93XG403UJ6.',
          },
        ],
      },
      5: {
        pasteUrl: 'https://pokepast.es/a06734890eeb9de4',
        author: 'Luca Ceribelli (@cereevgc)',
        replicaCode: 'E04L04HXNR',
        note: "Stat spread from the player's shared team (replica code E04L04HXNR; paste via VGCPastes).",
        links: [
          {
            pill: 'X post',
            label: "Player's shared team post on X",
            url: 'https://x.com/cereevgc/status/2127058477159797075',
            kind: 'player',
            includesStats: true,
            author: 'Luca Ceribelli (@cereevgc)',
            note: 'Post where the player shared the team and replica code E04L04HXNR.',
          },
        ],
      },
    },
    recreation: {
      postUrl: 'https://www.patreon.com/marcofiero/posts/recreation-teams-176932195',
      author: MARCO,
      pastes: {
        1: 'https://pokepast.es/628bf58d886b1375',
        2: 'https://pokepast.es/0fcc773f0482baef',
        3: 'https://pokepast.es/03237e8839c61afe',
        4: 'https://pokepast.es/487f78e2eb21e5cf',
        5: 'https://pokepast.es/d669dc25c9ba701c',
        6: 'https://pokepast.es/4edca08f6eeaa97c',
        7: 'https://pokepast.es/2427c6043816a602',
        8: 'https://pokepast.es/d5178b727210d74b',
      },
    },
  },
  {
    slug: '2027-laic',
    name: '2027 Latin America International Championships',
    shortName: 'LAIC',
    level: 'International',
    startDate: '2026-11-20',
    endDate: '2026-11-22',
    city: 'São Paulo',
    country: 'BRA',
    countryName: 'Brazil',
    format: FORMAT,
    playerCount: 652,
    vrUrl: 'https://victoryroad.pro/2027-laic/',
    playerTeams: {
      1: {
        pasteUrl: 'https://pokepast.es/7d5d6bd8c614e74e',
        author: 'Masahiro Taoka (@last_dress3)',
        replicaCode: 'N4BL4FBR4D',
        note: 'Stat spread published by the player; matches his written team report and in-game Team ID N4BL4FBR4D.',
        links: [
          {
            pill: 'X post',
            label: "Player's team post on X",
            url: 'https://x.com/last_dress3/status/2124633616093507923',
            kind: 'player',
            includesStats: true,
            author: 'Masahiro Taoka (@last_dress3)',
            note: 'Post where the player shared the team, replica code N4BL4FBR4D and Poképaste.',
          },
          {
            pill: 'Report',
            label: 'Team report (Hatena Blog)',
            url: 'https://soprano3yuiui.hatenablog.com/entry/2026/11/27/191059',
            kind: 'article',
            includesStats: true,
            author: 'Masahiro Taoka',
            note: 'Player-written report with each spread, final stats and Team ID N4BL4FBR4D.',
          },
        ],
      },
      6: {
        pasteUrl: 'https://pokepast.es/6592f1630e4c780f',
        author: 'Louis Markl (@Louisvgc)',
        replicaCode: '6YL39K7KT6',
        note: "Owner's stat spread for the same six sets (items, abilities, natures and moves match this LAIC open team list); the paste is titled Stuttgart Regional 2027 Top 16, replica code 6YL39K7KT6.",
        links: [
          {
            pill: 'X post',
            label: "Player's Stuttgart Top 16 team post on X (same six sets)",
            url: 'https://x.com/Louisvgc/status/2127048382606684636',
            kind: 'player',
            includesStats: true,
            author: 'Louis Markl (@Louisvgc)',
            note: 'Post where the player shared the team, replica code 6YL39K7KT6 and Poképaste.',
          },
        ],
      },
      4: {
        pasteUrl: 'https://pokepast.es/9dd11c10ad931fc9',
        author: 'Samuel Pereira (@SamuVGC_)',
        replicaCode: 'PTM8CUKRJX',
        note: "Stat spread published by the player via X (owner's Poképaste, replica code PTM8CUKRJX; reviewed by Champions Dex).",
        links: [
          {
            pill: 'X post',
            label: "Player's team post on X",
            url: 'https://x.com/SamuVGC_/status/2124314376668877202',
            kind: 'player',
            includesStats: true,
            author: 'Samuel Pereira (@SamuVGC_)',
            note: 'Post where the player shared the team, replica code PTM8CUKRJX and Poképaste.',
          },
        ],
      },
    },
    recreation: {
      postUrl: 'https://www.patreon.com/marcofiero/posts/recreation-teams-176460668',
      author: MARCO,
      pastes: {
        1: 'https://pokepast.es/1765f33d5969cbe0',
        2: 'https://pokepast.es/a5e5c27cae327370',
        3: 'https://pokepast.es/2275130346a6a0fb',
        4: 'https://pokepast.es/5a2baa7f61871f30',
        5: 'https://pokepast.es/4ba609ebd28e4e24',
        6: 'https://pokepast.es/ee4f159d900b4d76',
        7: 'https://pokepast.es/3ab607d41ae8a67c',
        8: 'https://pokepast.es/90e081853f5e8f98',
      },
    },
  },
];

export const PENDING_EVENTS: PendingEventConfig[] = [
  {
    slug: '2027-singapore-pbl',
    name: '2027 Singapore Premier Ball League',
    shortName: 'Singapore PBL',
    level: 'Premier Ball League',
    startDate: '2026-12-12',
    endDate: '2026-12-12',
    date: '2026-12-12',
    city: 'Singapore',
    country: 'SGP',
    countryName: 'Singapore',
    vrUrl: 'https://victoryroad.pro/2027-singapore-pbl/',
    note: 'Top cut not published on Victory Road yet.',
  },
  {
    slug: '2027-hong-kong-pbl',
    name: '2027 Hong Kong Premier Ball League',
    shortName: 'Hong Kong PBL',
    level: 'Premier Ball League',
    startDate: '2026-12-05',
    endDate: '2026-12-05',
    date: '2026-12-05',
    city: 'Hong Kong',
    country: 'HKG',
    countryName: 'Hong Kong',
    vrUrl: 'https://victoryroad.pro/2027-hong-kong-pbl/',
    note: 'Top cut not published on Victory Road yet.',
  },
];
