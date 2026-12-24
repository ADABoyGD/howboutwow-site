import { readFileSync } from 'node:fs';
import { assignPlayerSlugs, espnLinkMatchesPlayer, namesMatch } from './player-id.js';

function loadJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function bioKey(card) {
  return JSON.stringify({
    hook: card.broadcast_hook || '',
    production: card.production || '',
    strengths: card.strengths || [],
    weaknesses: card.weaknesses || [],
    scheme_fit: card.scheme_fit || '',
  });
}

export function checkDraftcasterIdentity({
  dataPath = 'public/mock-draft/data.json',
  scoutingPath = 'public/mock-draft/scouting.json',
  gamePath = 'public/mock-draft/game.html',
} = {}) {
  const errors = [];
  const data = loadJson(dataPath);
  const scouting = loadJson(scoutingPath);
  const prospects = data.prospects || [];
  const expectedSlugs = assignPlayerSlugs(prospects);
  const seenSlugs = new Set();
  const bios = new Map();
  const hooks = new Map();

  prospects.forEach((player, index) => {
    const expected = expectedSlugs[index];
    if (!player.slug || !player.player_id) errors.push(`${player.name}: missing slug/player_id`);
    if (player.slug !== expected) errors.push(`${player.name}: slug ${player.slug} != ${expected}`);
    if (player.player_id !== player.slug) errors.push(`${player.name}: player_id does not match slug`);
    if (seenSlugs.has(player.slug)) errors.push(`duplicate slug ${player.slug}`);
    seenSlugs.add(player.slug);

    if (!player.has_scouting) return;
    const card = scouting[player.slug];
    if (!card) {
      errors.push(`${player.name}: has_scouting but no card for slug ${player.slug}`);
      return;
    }
    if (!namesMatch(card.player_name, player.name)) {
      errors.push(`${player.name}: card player_name "${card.player_name}" does not match`);
    }
    if (card.slug !== player.slug || card.player_id !== player.slug) {
      errors.push(`${player.name}: card slug/player_id does not match prospect`);
    }
    for (const link of card.media_links || []) {
      const label = String(link.label || '');
      const url = String(link.url || '');
      if (/espn player page/i.test(label) || /espn\.com\/college-football\/player\//i.test(url)) {
        if (!espnLinkMatchesPlayer(link, player.name)) {
          errors.push(`${player.name}: ESPN media link does not match player (${label})`);
        }
      }
    }
    const hook = card.broadcast_hook || '';
    if (hook) {
      if (hooks.has(hook) && hooks.get(hook) !== player.name) {
        errors.push(`duplicate broadcast hook for ${player.name} and ${hooks.get(hook)}`);
      } else hooks.set(hook, player.name);
    }
    const bio = bioKey(card);
    if (bios.has(bio) && bios.get(bio) !== player.name) {
      errors.push(`duplicate scouting bio for ${player.name} and ${bios.get(bio)}`);
    } else bios.set(bio, player.name);
  });

  for (const key of Object.keys(scouting)) {
    if (/^\d+$/.test(key)) errors.push(`scouting.json still keyed by rank ${key}`);
    if (!seenSlugs.has(key)) errors.push(`scouting.json has unknown slug ${key}`);
  }

  const game = readFileSync(gamePath, 'utf8');
  if (game.includes("cache:'force-cache'") || game.includes('cache:"force-cache"')) {
    errors.push('game.html still uses cache force-cache');
  }
  if (!game.includes('scouting.json?v=20261224b') || !game.includes('data.json?v=20261224b')) {
    errors.push('game.html cache-busting query is not v=20261224b on both data files');
  }
  if (game.includes('s[rank]') || game.includes('s[String(rank)]')) {
    errors.push('game.html still joins scouting cards by rank');
  }
  if (!game.includes('scoutingCardFor') || !game.includes('player_name')) {
    errors.push('game.html is missing stable slug lookup or player_name verification');
  }

  return errors;
}
