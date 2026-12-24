import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkDraftcasterIdentity } from '../lib/draftcaster/check-identity.js';
import { assignPlayerSlugs, namesMatch } from '../lib/draftcaster/player-id.js';

const data = JSON.parse(readFileSync(new URL('../public/mock-draft/data.json', import.meta.url), 'utf8'));
const scouting = JSON.parse(readFileSync(new URL('../public/mock-draft/scouting.json', import.meta.url), 'utf8'));
const game = readFileSync(new URL('../public/mock-draft/game.html', import.meta.url), 'utf8');

describe('DraftCaster scouting identity', () => {
  it('passes the automated identity, ESPN, and duplicate-bio checks', () => {
    assert.deepEqual(checkDraftcasterIdentity(), []);
  });

  it('gives every prospect a unique stable slug', () => {
    const slugs = assignPlayerSlugs(data.prospects);
    assert.equal(new Set(slugs).size, data.prospects.length);
    data.prospects.forEach((player, i) => {
      assert.equal(player.slug, slugs[i]);
      assert.equal(player.player_id, slugs[i]);
    });
  });

  it('looks up cards by slug and refuses a mismatched player_name', () => {
    const pieper = data.prospects.find((p) => p.name === 'Kade Pieper');
    const heard = data.prospects.find((p) => p.name === 'Lance Heard');
    const jones = data.prospects.find((p) => p.name === 'Kelley Jones');
    const bolden = data.prospects.find((p) => p.name === 'KJ Bolden');
    for (const player of [pieper, heard, jones, bolden]) {
      const card = scouting[player.slug];
      assert.ok(card, `missing card for ${player.name}`);
      assert.equal(card.player_name, player.name);
      assert.ok(namesMatch(card.player_name, player.name));
    }
    assert.notEqual(scouting[pieper.slug].broadcast_hook, scouting[heard.slug].broadcast_hook);
    assert.match(scouting[heard.slug].broadcast_hook, /Kentucky/);
    assert.match(scouting[pieper.slug].broadcast_hook, /Iowa/);
    assert.equal(scouting['26'], undefined);
    assert.equal(scouting['27'], undefined);
  });

  it('does not fetch board or scouting JSON with force-cache', () => {
    assert.equal(game.includes("cache:'force-cache'"), false);
    assert.match(game, /data\.json\?v=20261224b/);
    assert.match(game, /scouting\.json\?v=20261224b/);
    assert.match(game, /cache:'no-cache'/);
    assert.match(game, /scoutingCardFor/);
  });
});
