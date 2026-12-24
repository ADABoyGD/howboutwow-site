// Stable DraftCaster player IDs. Rank is not an identity: boards move, slugs do not.

const SUFFIXES = new Set(['jr', 'sr', 'ii', 'iii', 'iv', 'v']);

export function normalizePlayerName(name) {
  return String(name || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((part) => part && !SUFFIXES.has(part))
    .join(' ');
}

export function slugifyPlayerName(name) {
  return normalizePlayerName(name).replace(/\s+/g, '-');
}

export function slugifySchool(school) {
  return String(school || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function assignPlayerSlugs(players) {
  const counts = new Map();
  for (const player of players) {
    const base = slugifyPlayerName(player.name);
    counts.set(base, (counts.get(base) || 0) + 1);
  }
  const used = new Set();
  return players.map((player) => {
    const base = slugifyPlayerName(player.name);
    let slug = base;
    if ((counts.get(base) || 0) > 1) slug = `${base}-${slugifySchool(player.school)}`;
    if (used.has(slug)) {
      throw new Error(`Duplicate player slug ${slug} for ${player.name} (${player.school})`);
    }
    used.add(slug);
    return slug;
  });
}

export function namesMatch(a, b) {
  return normalizePlayerName(a) === normalizePlayerName(b);
}

export function espnLinkMatchesPlayer(link, playerName) {
  const haystack = normalizePlayerName(`${link?.label || ''} ${link?.url || ''}`);
  const needle = normalizePlayerName(playerName);
  if (!needle) return false;
  if (haystack.includes(needle)) return true;
  const compactHay = haystack.replace(/\s+/g, '');
  const compactNeedle = needle.replace(/\s+/g, '');
  if (compactHay.includes(compactNeedle)) return true;
  const parts = needle.split(' ').filter(Boolean);
  const last = parts[parts.length - 1];
  return Boolean(last && last.length >= 3 && haystack.includes(last));
}
