import type { PokemonSet, StatSpread, Team, TeamSource } from '../../lib/types';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function parse(iso: string): Date {
  return new Date(`${iso}T12:00:00Z`);
}

export function formatDateRange(start: string, end: string): string {
  const a = parse(start);
  const b = parse(end);
  if (a.getUTCFullYear() !== b.getUTCFullYear()) {
    return `${MONTHS[a.getUTCMonth()]} ${a.getUTCDate()}, ${a.getUTCFullYear()} – ${MONTHS[b.getUTCMonth()]} ${b.getUTCDate()}, ${b.getUTCFullYear()}`;
  }
  if (a.getUTCMonth() === b.getUTCMonth()) {
    return `${MONTHS[a.getUTCMonth()]} ${a.getUTCDate()}–${b.getUTCDate()}, ${b.getUTCFullYear()}`;
  }
  return `${MONTHS[a.getUTCMonth()]} ${a.getUTCDate()} – ${MONTHS[b.getUTCMonth()]} ${b.getUTCDate()}, ${b.getUTCFullYear()}`;
}

export function formatDate(iso: string): string {
  const d = parse(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

export function formatUpdated(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const ISO3_TO_ISO2: Record<string, string> = {
  ARG: 'AR', AUS: 'AU', AUT: 'AT', BEL: 'BE', BRA: 'BR', CAN: 'CA',
  CHE: 'CH', CHL: 'CL', CHN: 'CN', COL: 'CO', CRI: 'CR', CZE: 'CZ',
  DEU: 'DE', DNK: 'DK', ECU: 'EC', EGY: 'EG', ESP: 'ES', FIN: 'FI',
  FRA: 'FR', GBR: 'GB', GTM: 'GT', HKG: 'HK', IDN: 'ID', IND: 'IN',
  IRL: 'IE', ISR: 'IL', ITA: 'IT', JPN: 'JP', KOR: 'KR', MEX: 'MX',
  MYS: 'MY', NLD: 'NL', NOR: 'NO', NZL: 'NZ', PER: 'PE', PHL: 'PH',
  POL: 'PL', PRI: 'PR', PRT: 'PT', SGP: 'SG', SWE: 'SE', THA: 'TH',
  TUR: 'TR', TWN: 'TW', URY: 'UY', USA: 'US', VNM: 'VN', ZAF: 'ZA',
};

export function countryFlag(code: string): string {
  const iso2 = ISO3_TO_ISO2[code.toUpperCase()];
  if (!iso2) return '';
  return String.fromCodePoint(
    ...[...iso2].map((char) => 0x1f1e6 + char.charCodeAt(0) - 65),
  );
}

export function rankLabel(rank: number): string {
  if (rank === 1) return '1st';
  if (rank === 2) return '2nd';
  if (rank === 3) return '3rd';
  return `${rank}th`;
}

export const STAT_COLUMNS: { key: keyof StatSpread; short: string; label: string }[] = [
  { key: 'hp', short: 'HP', label: 'HP' },
  { key: 'atk', short: 'Atk', label: 'Attack' },
  { key: 'def', short: 'Def', label: 'Defense' },
  { key: 'spa', short: 'SpA', label: 'Sp. Atk' },
  { key: 'spd', short: 'SpD', label: 'Sp. Def' },
  { key: 'spe', short: 'Spe', label: 'Speed' },
];

export function statTotal(stats: StatSpread): number {
  return STAT_COLUMNS.reduce((sum, { key }) => sum + (stats[key] ?? 0), 0);
}

export function teamSpreadCount(team: Team): number {
  return team.pokemon.filter((mon) => Boolean(mon.stats)).length;
}

export function teamSource(team: Team, kind: TeamSource['kind']): TeamSource | undefined {
  return team.sources.find((source) => source.kind === kind);
}

export function hasRecreation(team: Team): boolean {
  return team.sources.some((source) => source.kind === 'recreation');
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Gera um paste no formato Showdown (importável), com EVs/stat points quando houver. */
export function showdownExport(team: Team): string {
  return team.pokemon
    .map((mon) => {
      const lines: string[] = [];
      lines.push(mon.item ? `${mon.dexName} @ ${mon.item}` : mon.dexName);
      if (mon.ability) lines.push(`Ability: ${mon.ability}`);
      if (mon.level) lines.push(`Level: ${mon.level}`);
      if (mon.stats) {
        const spread = STAT_COLUMNS.filter(({ key }) => (mon.stats?.[key] ?? 0) > 0)
          .map(({ key, short }) => `${mon.stats?.[key]} ${short}`)
          .join(' / ');
        if (spread) lines.push(`EVs: ${spread}`);
      }
      if (mon.nature) lines.push(`${mon.nature} Nature`);
      for (const move of mon.moves) lines.push(`- ${move.name}`);
      return lines.join('\n');
    })
    .join('\n\n');
}

export function spriteUrl(set: PokemonSet): string {
  return `https://cdn.metavgc.com/pokemon/${set.sprite}/sprite.webp`;
}
