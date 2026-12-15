/**
 * Pipeline de dados + sincronização automática.
 *
 * Fontes:
 *  - Victory Road: tabela "Top cut" de cada evento (rank, cartel, país, jogador,
 *    sprites do time e links dos open team lists). Eventos em PENDING_EVENTS são
 *    conferidos a cada sync e promovidos sozinhos quando o Top cut aparece.
 *  - VRPastes (backend público): sets oficiais (item, habilidade, natureza, golpes).
 *  - Jogador (prioridade): Poképaste ou prints ("Moves & More" + "Stats")
 *    publicados pelo próprio dono do time. É marcado como "player" no JSON e
 *    substitui a recriação daquele time.
 *  - Marco Fiero (Patreon, posts gratuitos): spreads recriados quando o jogador
 *    não publicou o spread. São marcados como "recreation" no JSON — nunca como
 *    time original.
 *
 * O mesmo pipeline é usado por:
 *  - `npm run ingest` (scripts/ingest.ts) para gerar o seed versionado;
 *  - `runSync()` no cron horário (`GET /api/sync`) e sob demanda (`POST /api/sync`).
 */
import {
  EVENTS,
  FORMAT,
  PENDING_EVENTS,
  SEASON,
  SYNC_LOCK_TTL_MS,
  type EventConfig,
  type PendingEventConfig,
  type PlayerTeamConfig,
} from './config';
import { acquireSyncLock, loadPayload, savePayload } from './store';
import type {
  EventsPayload,
  Move,
  PendingEvent,
  Placement,
  PokemonSet,
  StatKind,
  StatSpread,
  Team,
  TeamSource,
  VgcEvent,
} from './types';

export type Logger = (message: string) => void;

const UA = 'vgc-top-teams/0.1 (+https://github.com/)';
const REQUEST_TIMEOUT_MS = 20_000;

// ----------------------------------------------------------------- helpers

const stripTags = (html: string): string =>
  html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;|&#8217;|&#8216;|&rsquo;|&lsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Normaliza o nome de espécie para casar OTS x sprites x recriações. */
function baseKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/-/g, ' ')
    .replace(/\([mf]\)/g, ' ')
    .replace(/\b(mega|form|hisui|alola|galar|paldea|eternal|male|female)\b/g, ' ')
    .replace(/\b[xyzmf]\b/g, ' ')
    .replace(/[^a-z0-9]/g, '');
}

function spriteSlug(displayName: string): string {
  const tokens = displayName
    .trim()
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[._]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const megaIndex = tokens.findIndex((t) => /^mega$/i.test(t));
  if (megaIndex >= 0) {
    const base = tokens.slice(0, megaIndex).join('-').toLowerCase();
    const suffix = tokens
      .slice(megaIndex + 1)
      .map((t) => t.toLowerCase())
      .filter((t) => /^[xyz]$/.test(t));
    return [base, 'mega', ...suffix].join('-');
  }

  const genderIndex = tokens.findIndex((t) => /^[MF]$/.test(t));
  if (genderIndex >= 0) {
    const base = tokens.slice(0, genderIndex).join('-').toLowerCase();
    const gender = tokens[genderIndex].toUpperCase() === 'F' ? 'female' : 'male';
    return [base, gender].join('-').toLowerCase().replace(/[^a-z0-9-]/g, '');
  }

  return tokens.join('-').toLowerCase().replace(/[^a-z0-9-]/g, '');
}

function normalizeDexName(displayName: string, apiSpecies?: string): string {
  const source = apiSpecies && !/mega/i.test(displayName) ? apiSpecies : displayName;
  const tokens = source
    .trim()
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[\s_]+/)
    .filter(Boolean);

  const megaIndex = tokens.findIndex((t) => /^mega$/i.test(t));
  if (megaIndex >= 0) {
    return [
      ...tokens.slice(0, megaIndex),
      'Mega',
      ...tokens.slice(megaIndex + 1).filter((t) => /^[XYZ]$/i.test(t)),
    ]
      .map((t, i) => (i === 0 ? t[0].toUpperCase() + t.slice(1) : t))
      .join('-');
  }
  return tokens
    .map((t, i) =>
      i === 0 ? t[0].toUpperCase() + t.slice(1) : t[0].toUpperCase() + t.slice(1),
    )
    .join('-');
}

const STAT_LABELS: Record<string, keyof StatSpread> = {
  HP: 'hp',
  Atk: 'atk',
  Def: 'def',
  SpA: 'spa',
  SpD: 'spd',
  Spe: 'spe',
};

const STAT_KEYS: Record<string, keyof StatSpread> = {
  hp: 'hp',
  atk: 'atk',
  def: 'def',
  spa: 'spa',
  spd: 'spd',
  spe: 'spe',
};

// ------------------------------------------------------------------- fetch

class PermanentFetchError extends Error {}
class NoTopCutError extends Error {
  constructor(url: string) {
    super(`Top cut ainda não publicado em ${url}`);
    this.name = 'NoTopCutError';
  }
}

/**
 * GET com timeout e uma nova tentativa em erro de rede/5xx. 4xx (exceto 429)
 * falha na hora — não adianta repetir.
 */
async function request(url: string): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 600));
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': UA },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (res.ok) return res;
      const message = `${res.status} ${res.statusText} — ${url}`;
      if (res.status < 500 && res.status !== 429) throw new PermanentFetchError(message);
      lastError = new Error(message);
    } catch (error) {
      if (error instanceof PermanentFetchError) throw error;
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`Falha ao buscar ${url}`);
}

async function fetchText(url: string): Promise<string> {
  return (await request(url)).text();
}

async function fetchJson<T>(url: string): Promise<T> {
  return (await (await request(url)).json()) as T;
}

// -------------------------------------------------------- Victory Road parsing

interface VrPlacement {
  rank: number;
  record: string;
  country: string;
  player: string;
  twitter?: string;
  sprites: { display: string; slug: string }[];
  teamListUrl?: string;
}

async function parseVictoryRoad(config: EventConfig): Promise<VrPlacement[]> {
  const html = await fetchText(config.vrUrl);
  const heading = html.search(/<h3[^>]*>\s*Top cut\s*<\/h3>/i);
  if (heading < 0) throw new NoTopCutError(config.vrUrl);

  const tableStart = html.indexOf('<table', heading);
  const tableEnd = html.indexOf('</table>', tableStart);
  if (tableStart < 0 || tableEnd < 0) throw new Error('Tabela Top cut inválida.');

  const table = html.slice(tableStart, tableEnd);
  const rows = [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => m[1]);
  const placements: VrPlacement[] = [];

  for (const row of rows.slice(1)) {
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
    if (cells.length < 7) continue;

    const rankMatch = stripTags(cells[0]).match(/\d+/);
    const rank = rankMatch ? Number(rankMatch[0]) : placements.length + 1;
    if (rank < 1 || rank > 8) continue;

    const playerHtml = cells[3];
    const twitter =
      (playerHtml.match(
        /href="(https?:\/\/(?:www\.)?(?:x|twitter)\.com\/[^"]+)"/i,
      ) || [])[1] || undefined;

    const sprites = [...cells[5].matchAll(/<img[^>]*title="([^"]+)"[^>]*>/gi)]
      .map((m) => stripTags(m[1]).replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .map((display) => ({ display, slug: spriteSlug(display) }));

    const links = [...cells[6].matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    const teamListUrl = links.find((l) => /(vrpastes\.com|pokepast\.es)/i.test(l));

    placements.push({
      rank,
      record: stripTags(cells[1]),
      country: (cells[2].match(/title="([^"]+)"/) || [])[1] || '',
      player: stripTags(
        (playerHtml.match(/<b>([\s\S]*?)<\/b>/) || [])[1] || playerHtml,
      ),
      twitter,
      sprites,
      teamListUrl,
    });
  }

  if (placements.length === 0) throw new NoTopCutError(config.vrUrl);
  return placements.sort((a, b) => a.rank - b.rank);
}

// ------------------------------------------------------------- VRPastes data

interface VrPasteSet {
  name?: string;
  species?: string;
  item?: string;
  ability?: string;
  nature?: string;
  moves?: string[];
  type1?: string;
  type2?: string;
  movesWithTypes?: { name: string; type: string }[];
}

async function fetchVrPaste(url: string): Promise<VrPasteSet[]> {
  const id = url.match(/vrpastes\.com\/([A-Za-z0-9]+)/)?.[1];
  if (!id) throw new Error(`VRPastes ID não encontrado em ${url}`);
  const data = await fetchJson<{ teams?: VrPasteSet[] }>(
    `https://vrpaste-backend.vercel.app/api/paste/${id}?lang=english`,
  );
  if (!data.teams?.length) throw new Error(`Paste vazio: ${url}`);
  return data.teams;
}

// ------------------------------------------------------------ Showdown paste

interface ParsedPasteSet {
  dexName: string;
  item?: string;
  ability?: string;
  nature?: string;
  level?: number;
  moves: string[];
  stats?: StatSpread;
  statsKind?: StatKind;
}

function parseShowdownPaste(paste: string): ParsedPasteSet[] {
  const blocks = paste
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter((b) => b && !/^==+/.test(b));

  return blocks.map((block) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const header = lines[0] ?? '';
    const [rawName, ...itemParts] = header.split(' @ ');
    const item = itemParts.join(' @ ').trim() || undefined;

    let ability: string | undefined;
    let nature: string | undefined;
    let level: number | undefined;
    let stats: StatSpread | undefined;
    const moves: string[] = [];

    for (const line of lines.slice(1)) {
      const abilityMatch = line.match(/^Ability:\s*(.+)$/i);
      if (abilityMatch) {
        ability = abilityMatch[1].trim();
        continue;
      }
      const levelMatch = line.match(/^Level:\s*(\d+)/i);
      if (levelMatch) {
        level = Number(levelMatch[1]);
        continue;
      }
      const evMatch = line.match(/^(?:EVs|SPs):\s*(.+)$/i);
      if (evMatch) {
        const spread: StatSpread = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
        for (const part of evMatch[1].split('/')) {
          const m = part.trim().match(/^(\d+)\s+(HP|Atk|Def|SpA|SpD|Spe)$/i);
          if (!m) continue;
          const key = STAT_LABELS[m[2].replace(/^./, (c) => c.toUpperCase())];
          if (key) spread[key] = Number(m[1]);
        }
        stats = spread;
        continue;
      }
      const natureMatch = line.match(/^([A-Za-z]+)\s+Nature$/i);
      if (natureMatch) {
        nature = natureMatch[1][0].toUpperCase() + natureMatch[1].slice(1).toLowerCase();
        continue;
      }
      if (line.startsWith('-')) moves.push(line.replace(/^-\s*/, '').trim());
    }

    const maxStat = stats ? Math.max(...Object.values(stats)) : 0;
    const statsKind: StatKind | undefined = stats
      ? maxStat > 32
        ? 'evs'
        : 'stat-points'
      : undefined;

    return {
      dexName: rawName.replace(/\s*\([MF]\)\s*$/i, '').trim(),
      item,
      ability,
      nature,
      level,
      moves,
      stats,
      statsKind,
    };
  });
}

async function fetchPasteSets(url: string): Promise<ParsedPasteSet[]> {
  const data = await fetchJson<{ paste?: string }>(`${url.replace(/\/$/, '')}/json`);
  if (!data.paste) throw new Error(`Poképaste sem texto: ${url}`);
  return parseShowdownPaste(data.paste);
}

// ----------------------------------------------------- player screenshots

/**
 * Lê um spread de stat points transcrito do print "Stats" do jogador.
 * Formatos aceitos: "32 HP / 4 Def / 7 SpD / 23 Spe" ou
 * "HP 32 / Atk 0 / Def 4 / SpA 0 / SpD 7 / Spe 23". Exige total 66 e máx. 32.
 */
export function parseStatSpreadText(text: string, species = 'Pokémon'): StatSpread {
  const spread: StatSpread = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  const seen = new Set<keyof StatSpread>();
  const token =
    /(\d+)\s*(HP|Atk|Def|SpA|SpD|Spe)\b|\b(HP|Atk|Def|SpA|SpD|Spe)\s*[:=]?\s*(\d+)/gi;
  let match: RegExpExecArray | null;

  while ((match = token.exec(text))) {
    const rawLabel = (match[2] ?? match[3] ?? '').toLowerCase();
    const key = STAT_KEYS[rawLabel];
    const rawValue = match[1] ?? match[4];
    if (!key || rawValue === undefined) continue;
    if (seen.has(key)) {
      throw new Error(`Stat repetido (${match[2] ?? match[3]}) em "${species}": "${text}"`);
    }
    seen.add(key);
    const value = Number(rawValue);
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`Stat inválido em "${species}": "${text}"`);
    }
    spread[key] = value;
  }

  if (seen.size === 0) {
    throw new Error(
      `Nenhum stat reconhecido em "${species}": "${text}" (use ex.: "32 HP / 4 Def / 7 SpD / 23 Spe").`,
    );
  }
  if (Object.values(spread).some((value) => value > 32)) {
    throw new Error(`Stat acima de 32 em "${species}": "${text}"`);
  }
  const total = Object.values(spread).reduce((sum, value) => sum + value, 0);
  if (total !== 66) {
    throw new Error(
      `Spread de "${species}" soma ${total} stat points (esperado 66): "${text}"`,
    );
  }
  return spread;
}

function screenshotSpreadSets(player: PlayerTeamConfig): ParsedPasteSet[] {
  return (player.screenshotSpreads ?? []).map((entry) => ({
    dexName: entry.species,
    moves: [],
    stats: parseStatSpreadText(entry.stats, entry.species),
    statsKind: 'stat-points' as StatKind,
  }));
}

// ---------------------------------------------------------------- enrichment

let showdownMoves: Record<string, { name: string; type: string }> | null = null;
let showdownDex: Record<string, { name: string; types: string[] }> | null = null;

async function loadShowdownData() {
  if (showdownMoves && showdownDex) return;
  const [moves, dex] = await Promise.all([
    fetchJson<Record<string, { name: string; type: string }>>(
      'https://play.pokemonshowdown.com/data/moves.json',
    ),
    fetchJson<Record<string, { name: string; types: string[] }>>(
      'https://play.pokemonshowdown.com/data/pokedex.json',
    ),
  ]);
  showdownMoves = moves;
  showdownDex = dex;
}

function moveType(name: string, fallback?: Map<string, string>): string {
  const fromOts = fallback?.get(name.toLowerCase());
  if (fromOts) return fromOts;
  if (!showdownMoves) return 'Normal';
  const direct = showdownMoves[name.toLowerCase().replace(/[^a-z0-9]/g, '')];
  if (direct?.type) return direct.type;
  const found = Object.values(showdownMoves).find(
    (m) => m.name.toLowerCase() === name.toLowerCase(),
  );
  return found?.type ?? 'Normal';
}

function dexTypes(dexName: string, fallback?: string[]): string[] {
  if (fallback?.length) return fallback;
  if (!showdownDex) return [];
  const key = dexName.toLowerCase().replace(/[^a-z0-9]/g, '');
  const direct = showdownDex[key];
  if (direct?.types) return direct.types;
  const found = Object.values(showdownDex).find(
    (d) => d.name.toLowerCase() === dexName.toLowerCase(),
  );
  return found?.types ?? [];
}

interface SpreadChoice {
  sets: ParsedPasteSet[];
  /** URL do Poképaste (null quando os spreads vieram de prints transcritos). */
  pasteUrl: string | null;
  origin: 'player' | 'recreation';
  player?: PlayerTeamConfig;
}

function buildTeam(
  vr: VrPlacement,
  otsSets: VrPasteSet[],
  spreadSource: SpreadChoice | null,
  config: EventConfig,
): Team {
  const otsTypes = new Map<string, string>();
  for (const set of otsSets) {
    for (const move of set.movesWithTypes ?? []) {
      otsTypes.set(move.name.toLowerCase(), move.type);
    }
  }

  const used = new Set<number>();

  const pokemon: PokemonSet[] = vr.sprites.map((sprite) => {
    const key = baseKey(sprite.display);

    // Casa o set do OTS com o sprite do Victory Road (formas/megas variam).
    let otsIndex = otsSets.findIndex(
      (set, index) => !used.has(index) && baseKey(set.species || set.name || '') === key,
    );
    if (otsIndex < 0 && used.size < otsSets.length) {
      otsIndex = otsSets.findIndex((_, index) => !used.has(index));
    }
    const ots = otsIndex >= 0 ? otsSets[otsIndex] : undefined;
    if (otsIndex >= 0) used.add(otsIndex);

    // Overlay do spread (jogador ou recriação), casando por espécie.
    // A composição oficial (item, habilidade, natureza, golpes) sempre vence.
    const matchedSpread = spreadSource?.sets.find(
      (set) => baseKey(set.dexName) === key,
    );

    const item = ots?.item || matchedSpread?.item;
    const ability = ots?.ability || matchedSpread?.ability;
    const nature = ots?.nature || matchedSpread?.nature;
    const level = matchedSpread?.level ?? 50;

    const moveNames =
      ots?.moves?.length && ots.moves.length > 0
        ? ots.moves
        : (matchedSpread?.moves ?? []);
    const moves: Move[] = moveNames.map((name) => ({
      name,
      type: moveType(name, otsTypes),
    }));

    // type2 igual a type1 = espécie mono-tipo; mantemos só um.
    const types =
      ots?.type1 && ots.type2 && ots.type2 !== ots.type1
        ? [ots.type1, ots.type2]
        : dexTypes(
            matchedSpread?.dexName || sprite.display,
            ots?.type1 ? [ots.type1] : undefined,
          );

    const stats = matchedSpread?.stats;

    return {
      species: sprite.display,
      dexName: normalizeDexName(sprite.display, ots?.species || ots?.name),
      sprite: sprite.slug,
      types,
      item,
      ability,
      nature,
      level,
      moves,
      ...(stats
        ? { stats, statsKind: matchedSpread?.statsKind ?? 'stat-points' }
        : {}),
    };
  });

  const sources: TeamSource[] = [];

  if (vr.teamListUrl) {
    sources.push({
      kind: 'open-team-list',
      label: 'Open team list (OTS)',
      pill: 'Official list',
      url: vr.teamListUrl,
      author: 'Victory Road / VRPastes',
      includesStats: false,
      note: 'Official open team list: items, abilities, natures and moves.',
    });
  }

  if (spreadSource?.origin === 'player' && spreadSource.player) {
    const player = spreadSource.player;
    // Quando o spread vem de prints, o pill "Screenshots" aponta para o post
    // do jogador; um link em `links` com a mesma URL é ignorado para não
    // duplicar o pill.
    const screenshotUrl = spreadSource.pasteUrl
      ? null
      : (player.screenshotUrl ?? player.links[0]?.url ?? config.vrUrl);

    if (spreadSource.pasteUrl) {
      sources.push({
        kind: 'player',
        label: player.spreadLabel ?? 'Player-published spread (Poképaste)',
        pill: player.spreadPill ?? 'Player paste',
        url: spreadSource.pasteUrl,
        author: player.author,
        includesStats: true,
        note: player.note,
      });
    } else {
      sources.push({
        kind: 'player',
        label:
          player.spreadLabel ??
          "Player-published spread (transcribed from the owner's screenshots)",
        pill: player.spreadPill ?? 'Screenshots',
        url: screenshotUrl ?? config.vrUrl,
        author: player.author,
        includesStats: true,
        note: player.note,
      });
    }

    for (const link of player.links) {
      if (screenshotUrl && link.url === screenshotUrl) continue;
      sources.push({
        kind: link.kind,
        label: link.label,
        pill: link.pill,
        url: link.url,
        author: link.author ?? player.author,
        includesStats: link.includesStats ?? false,
        note: link.note,
      });
    }
  } else if (config.recreation) {
    if (spreadSource?.pasteUrl) {
      sources.push({
        kind: 'recreation',
        label: 'Recreated spreads (Poképaste)',
        pill: 'Recreation',
        url: spreadSource.pasteUrl,
        author: config.recreation.author,
        includesStats: true,
        note: 'Spreads recreated from streams and videos — not confirmed by the player.',
      });
    }
    sources.push({
      kind: 'article',
      label: `Free ${config.recreation.author} Patreon post`,
      pill: 'Patreon post',
      url: config.recreation.postUrl,
      author: config.recreation.author,
      includesStats: true,
      note: 'Public post with recreations for all eight Top 8 teams.',
    });
  }

  return { pokemon, sources };
}

// ------------------------------------------------------------------ events

async function buildEvent(config: EventConfig, log: Logger): Promise<VgcEvent> {
  const vr = await parseVictoryRoad(config);
  log(`  ${vr.length} colocados no Top 8`);

  const results = await Promise.all(
    vr.map(async (row) => {
      const ots = row.teamListUrl ? await fetchVrPaste(row.teamListUrl) : [];
      const player = config.playerTeams?.[row.rank];
      let spreadSource: SpreadChoice | null = null;

      if (player) {
        if (player.pasteUrl) {
          const sets = await fetchPasteSets(player.pasteUrl);
          if (!sets.some((set) => set.stats)) {
            throw new Error(
              `Poképaste do jogador sem spreads: ${player.pasteUrl} (#${row.rank} ${row.player})`,
            );
          }
          spreadSource = {
            sets,
            pasteUrl: player.pasteUrl,
            origin: 'player',
            player,
          };
        } else if (player.screenshotSpreads?.length) {
          spreadSource = {
            sets: screenshotSpreadSets(player),
            pasteUrl: null,
            origin: 'player',
            player,
          };
        } else {
          throw new Error(
            `playerTeams #${row.rank} (${row.player}) precisa de pasteUrl ou screenshotSpreads.`,
          );
        }
      }

      if (!spreadSource) {
        const recUrl = config.recreation?.pastes[row.rank];
        if (recUrl) {
          spreadSource = {
            sets: await fetchPasteSets(recUrl),
            pasteUrl: recUrl,
            origin: 'recreation',
          };
        }
      }

      const team = buildTeam(row, ots, spreadSource, config);
      const withStats = team.pokemon.filter((pokemon) => pokemon.stats).length;
      const isPlayer = spreadSource?.origin === 'player';
      const isScreenshotPlayer = Boolean(
        spreadSource && spreadSource.origin === 'player' && !spreadSource.pasteUrl,
      );

      if (isScreenshotPlayer && withStats < team.pokemon.length) {
        throw new Error(
          `#${row.rank} ${row.player}: spreads de print casaram com ${withStats}/${team.pokemon.length} Pokémon — confira os nomes das espécies em screenshotSpreads.`,
        );
      }
      if (isPlayer && !isScreenshotPlayer && withStats < team.pokemon.length) {
        log(
          `⚠ #${row.rank} ${row.player}: só ${withStats}/${team.pokemon.length} spreads do jogador casaram com o OTS.`,
        );
      }

      return {
        row,
        team,
        origin: spreadSource?.origin ?? null,
        withStats,
        isScreenshotPlayer,
      };
    }),
  );

  results.sort((a, b) => a.row.rank - b.row.rank);

  const placements: Placement[] = results.map(
    ({ row, team, origin, withStats, isScreenshotPlayer }) => {
      const label =
        origin === 'player'
          ? `player-published${isScreenshotPlayer ? ', prints' : ''}`
          : origin === 'recreation'
            ? 'recreation'
            : '';
      log(
        `  #${row.rank} ${row.player} — ${team.pokemon.length} Pokémon, ${withStats} spreads${
          label ? ` (${label})` : ''
        }`,
      );

      return {
        rank: row.rank,
        record: row.record,
        country: row.country,
        player: row.player,
        twitter: row.twitter,
        team,
        note:
          withStats > 0
            ? undefined
            : 'Spread not published — the official list only includes items, abilities, natures and moves.',
      };
    },
  );

  const champion = placements[0]?.player ?? '';

  return {
    slug: config.slug,
    name: config.name,
    shortName: config.shortName,
    level: config.level,
    startDate: config.startDate,
    endDate: config.endDate,
    city: config.city,
    country: config.country,
    countryName: config.countryName,
    format: config.format,
    playerCount: config.playerCount,
    champion,
    placements,
    links: [
      { label: 'Victory Road event page', url: config.vrUrl },
      ...(config.recreation
        ? [
            {
              label: `${config.recreation.author} recreations (Patreon)`,
              url: config.recreation.postUrl,
            },
          ]
        : []),
    ],
    updatedAt: new Date().toISOString(),
  };
}

function pendingToEventConfig(pending: PendingEventConfig): EventConfig {
  return {
    slug: pending.slug,
    name: pending.name,
    shortName: pending.shortName,
    level: pending.level,
    startDate: pending.startDate,
    endDate: pending.endDate,
    city: pending.city,
    country: pending.country,
    countryName: pending.countryName,
    format: FORMAT,
    playerCount: pending.playerCount,
    vrUrl: pending.vrUrl,
    playerTeams: pending.playerTeams,
    recreation: pending.recreation,
  };
}

function pendingToPublic(pending: PendingEventConfig): PendingEvent {
  return {
    slug: pending.slug,
    name: pending.name,
    shortName: pending.shortName,
    date: pending.date,
    city: pending.city,
    country: pending.country,
    countryName: pending.countryName,
    level: pending.level,
    url: pending.vrUrl,
    note: pending.note,
  };
}

// -------------------------------------------------------------- build/merge

export interface BuildStatus {
  slug: string;
  status: 'new' | 'promoted' | 'updated' | 'unchanged' | 'kept';
  teams: number;
  error?: string;
}

export interface BuildOutcome {
  events: VgcEvent[];
  pendingEvents: PendingEvent[];
  statuses: BuildStatus[];
  errors: string[];
}

/**
 * JSON canônico (chaves ordenadas, `undefined` omitido como no JSON.stringify)
 * para comparar conteúdo sem nos importar com ordem de chaves nem com o
 * `updatedAt`. Objetos recém-montados têm chaves `undefined` que somem quando
 * o payload é gravado/lido do JSON — por isso o filtro é essencial.
 */
function canonical(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonical(item ?? null)).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .filter((key) => record[key] !== undefined)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical(record[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

function eventContent(event: VgcEvent): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...event };
  delete copy.updatedAt;
  return copy;
}

function reconcile(
  built: VgcEvent,
  prev: VgcEvent | undefined,
  newStatus: 'new' | 'promoted',
): { event: VgcEvent; status: BuildStatus } {
  if (prev) {
    const same =
      canonical(eventContent(built)) === canonical(eventContent(prev));
    if (same) {
      return {
        event: prev,
        status: { slug: built.slug, status: 'unchanged', teams: prev.placements.length },
      };
    }
    return {
      event: built,
      status: { slug: built.slug, status: 'updated', teams: built.placements.length },
    };
  }
  return {
    event: built,
    status: { slug: built.slug, status: newStatus, teams: built.placements.length },
  };
}

/**
 * Monta o payload a partir das fontes remotas, reconciliando com o payload
 * anterior: eventos que falharam permanecem com a última versão salva e
 * `updatedAt` só muda quando o conteúdo daquele evento muda.
 */
export async function buildPayload(
  options: { previous?: EventsPayload | null; strict?: boolean; log?: Logger } = {},
): Promise<BuildOutcome> {
  const log = options.log ?? (() => {});
  const previous = options.previous ?? null;
  const previousBySlug = new Map(
    (previous?.events ?? []).map((event) => [event.slug, event]),
  );

  try {
    await loadShowdownData();
  } catch (error) {
    log(
      `⚠ Dados do Showdown indisponíveis: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }

  const buildEstablished = async (config: EventConfig) => {
    const prev = previousBySlug.get(config.slug);
    log(`\n▶ ${config.name}`);
    try {
      const built = await buildEvent(config, log);
      const rec = reconcile(built, prev, 'new');
      return { event: rec.event, status: rec.status, error: undefined as string | undefined };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (options.strict) throw error;
      if (prev) {
        log(
          `⚠ ${config.shortName}: falha no sync (${message}); mantendo a última versão salva.`,
        );
        return {
          event: prev,
          status: {
            slug: config.slug,
            status: 'kept' as const,
            teams: prev.placements.length,
            error: message,
          },
          error: message,
        };
      }
      log(`⚠ ${config.shortName}: falha no sync (${message}); evento ignorado.`);
      return {
        event: null,
        status: {
          slug: config.slug,
          status: 'kept' as const,
          teams: 0,
          error: message,
        },
        error: message,
      };
    }
  };

  const buildPending = async (pending: PendingEventConfig) => {
    const prev = previousBySlug.get(pending.slug);
    try {
      const built = await buildEvent(pendingToEventConfig(pending), (message) =>
        log(message.replace(/^/, `  [${pending.shortName}] `)),
      );
      log(`  ⇢ ${pending.shortName}: Top cut encontrado — promovido para a lista principal.`);
      const rec = reconcile(built, prev, 'promoted');
      return {
        kind: 'promoted' as const,
        entry: { event: rec.event, status: rec.status, error: undefined as string | undefined },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // Se o evento já tinha sido promovido numa sync anterior, uma falha
      // passageira (5xx, timeout, página fora do ar) mantém a última versão
      // em vez de rebaixá-lo para "pendente".
      if (prev) {
        log(
          `⚠ ${pending.shortName}: falha no sync (${message}); mantendo a última versão salva.`,
        );
        return {
          kind: 'promoted' as const,
          entry: {
            event: prev,
            status: {
              slug: pending.slug,
              status: 'kept' as const,
              teams: prev.placements.length,
              error: message,
            },
            error: message,
          },
        };
      }
      if (error instanceof NoTopCutError) {
        return {
          kind: 'pending' as const,
          pendingEvent: pendingToPublic(pending),
          error: undefined as string | undefined,
        };
      }
      log(`⚠ ${pending.shortName} (pendente): ${message}`);
      return {
        kind: 'pending' as const,
        pendingEvent: pendingToPublic(pending),
        error: message,
      };
    }
  };

  // Eventos e pendentes em paralelo: cada evento já busca os 8 times em paralelo.
  const [established, pendingResults] = await Promise.all([
    Promise.all(EVENTS.map((config) => buildEstablished(config))),
    Promise.all(PENDING_EVENTS.map((pending) => buildPending(pending))),
  ]);

  const entries: { event: VgcEvent; status: BuildStatus }[] = [];
  const statuses: BuildStatus[] = [];
  const errors: string[] = [];

  for (const result of established) {
    statuses.push(result.status);
    if (result.event) entries.push({ event: result.event, status: result.status });
    if (result.error) errors.push(result.error);
  }

  const pendingEvents: PendingEvent[] = [];
  for (const result of pendingResults) {
    if (result.kind === 'promoted') {
      entries.push(result.entry);
      statuses.push(result.entry.status);
      if (result.entry.error) errors.push(result.entry.error);
    } else {
      pendingEvents.push(result.pendingEvent);
      if (result.error) errors.push(result.error);
    }
  }

  entries.sort(
    (a, b) =>
      (b.event.endDate || b.event.startDate).localeCompare(
        a.event.endDate || a.event.startDate,
      ) || a.event.slug.localeCompare(b.event.slug),
  );
  pendingEvents.sort((a, b) => b.date.localeCompare(a.date));

  return {
    events: entries.map((entry) => entry.event),
    pendingEvents,
    statuses,
    errors,
  };
}

/** Gera o payload do seed versionado (`npm run ingest`), falhando alto em erro. */
export async function buildSeedPayload(
  log: Logger = (message) => console.log(message),
): Promise<EventsPayload> {
  const outcome = await buildPayload({ previous: null, strict: true, log });
  const nowIso = new Date().toISOString();
  log(
    `\nPendentes: ${
      outcome.pendingEvents.map((event) => event.shortName).join(', ') || 'nenhum'
    }`,
  );
  return {
    season: SEASON,
    format: FORMAT,
    generatedAt: nowIso,
    syncedAt: nowIso,
    events: outcome.events,
    pendingEvents: outcome.pendingEvents,
  };
}

// ----------------------------------------------------------------- runSync

export interface RunSyncOptions {
  /** Se informado, ignora a chamada quando a última sync foi há menos que isso. */
  minIntervalMs?: number;
  log?: Logger;
}

export interface SyncResult {
  ok: boolean;
  locked?: boolean;
  skipped?: boolean;
  changed: boolean;
  generatedAt: string;
  syncedAt: string;
  durationMs: number;
  events: BuildStatus[];
  pending: string[];
  errors: string[];
}

/**
 * Sincronização completa: adquire lock (Upstash ou memória local), remonta o
 * payload a partir das fontes, preserva eventos que falharam e grava no
 * armazenamento. `generatedAt` só avança quando o conteúdo muda; `syncedAt`
 * registra a última tentativa concluída (usado para saber se os dados estão
 * velhos e disparar o sync ao abrir o site).
 */
export async function runSync(options: RunSyncOptions = {}): Promise<SyncResult> {
  const log = options.log ?? ((message: string) => console.log(message));
  const started = Date.now();
  const lock = await acquireSyncLock(SYNC_LOCK_TTL_MS);

  if (!lock) {
    return {
      ok: false,
      locked: true,
      changed: false,
      generatedAt: '',
      syncedAt: '',
      durationMs: 0,
      events: [],
      pending: [],
      errors: ['Sincronização já em andamento.'],
    };
  }

  try {
    const { payload: previous } = await loadPayload();
    const prevSyncedAt = previous.syncedAt ?? previous.generatedAt;
    const lastAttempt = Date.parse(prevSyncedAt);

    if (
      options.minIntervalMs &&
      Number.isFinite(lastAttempt) &&
      Date.now() - lastAttempt < options.minIntervalMs
    ) {
      log(
        `↻ Sync ignorado: última sincronização foi há ${Math.round(
          (Date.now() - lastAttempt) / 1000,
        )}s.`,
      );
      return {
        ok: true,
        skipped: true,
        changed: false,
        generatedAt: previous.generatedAt,
        syncedAt: prevSyncedAt,
        durationMs: Date.now() - started,
        events: [],
        pending: previous.pendingEvents.map((event) => event.slug),
        errors: [],
      };
    }

    log(
      `↻ Sync iniciado — ${previous.events.length} evento(s), ${previous.pendingEvents.length} pendente(s).`,
    );

    const outcome = await buildPayload({ previous, strict: false, log });
    const nowIso = new Date().toISOString();
    const prevContentKey = canonical({
      events: previous.events.map(eventContent),
      pendingEvents: previous.pendingEvents,
    });
    const nextContentKey = canonical({
      events: outcome.events.map(eventContent),
      pendingEvents: outcome.pendingEvents,
    });
    const contentChanged = prevContentKey !== nextContentKey;
    const generatedAt = contentChanged ? nowIso : previous.generatedAt;

    const payload: EventsPayload = {
      season: SEASON,
      format: FORMAT,
      generatedAt,
      syncedAt: nowIso,
      events: outcome.events,
      pendingEvents: outcome.pendingEvents,
    };
    await savePayload(payload);

    const durationMs = Date.now() - started;
    const updated = outcome.statuses
      .filter((status) => ['new', 'promoted', 'updated'].includes(status.status))
      .map((status) => `${status.slug} (${status.status})`);
    log(
      `✓ Sync concluído em ${(durationMs / 1000).toFixed(1)}s — ${
        contentChanged
          ? `dados atualizados: ${updated.join(', ') || 'estrutura'}`
          : 'sem mudanças'
      }${outcome.errors.length ? ` · ${outcome.errors.length} erro(s)` : ''}`,
    );

    return {
      ok: outcome.errors.length === 0,
      changed: contentChanged,
      generatedAt,
      syncedAt: nowIso,
      durationMs,
      events: outcome.statuses,
      pending: outcome.pendingEvents.map((event) => event.slug),
      errors: outcome.errors,
    };
  } finally {
    await lock.release();
  }
}
