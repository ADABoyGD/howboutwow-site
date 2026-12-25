// Arcade profile storage. Prefers the Upstash Redis already used by the store,
// then Postgres if DATABASE_URL is set, then in-memory for local preview and tests.
import { createHash } from 'node:crypto';
import { emptyGames, mergeGames, overallScore, publicName } from './games.js';

const PREFIX = 'hbw:arcade:';

export function emailHash(email) {
  return createHash('sha256').update(`hbw-arcade-email:${String(email).trim().toLowerCase()}`).digest('hex');
}

function blankPlayer(playerId, displayName) {
  return {
    playerId,
    displayName: publicName(displayName, playerId),
    emailHash: null,
    games: emptyGames(),
    saves: {},
    updatedAt: Date.now(),
  };
}

function memory() {
  if (!globalThis.__hbwArcade) {
    globalThis.__hbwArcade = { players: new Map(), emails: new Map(), runs: new Set() };
  }
  return globalThis.__hbwArcade;
}

export function resetArcadeStore() {
  globalThis.__hbwArcade = { players: new Map(), emails: new Map(), runs: new Set() };
}

export function arcadeStoreMode(env = process.env) {
  if (env.KV_REST_API_URL && env.KV_REST_API_TOKEN) return 'redis';
  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) return 'redis';
  if (env.DATABASE_URL) return 'postgres';
  return 'memory';
}

function redisConfig(env = process.env) {
  return {
    url: env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL,
    token: env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN,
  };
}

async function redisCmd(args) {
  const { url, token } = redisConfig();
  const res = await fetch(url.replace(/\/$/, ''), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) throw new Error(`Arcade store ${args[0]} failed (${res.status}).`);
  return body.result;
}

const SCHEMA = `
create table if not exists arcade_players (
  player_id text primary key,
  display_name text not null,
  email_hash text unique,
  games jsonb not null,
  saves jsonb not null default '{}'::jsonb,
  overall integer not null default 0,
  updated_at timestamptz not null default now()
);
create table if not exists arcade_runs (
  run_key text primary key,
  player_id text not null,
  created_at timestamptz not null default now()
);
`;

let poolPromise = null;
async function pg() {
  if (!poolPromise) {
    poolPromise = (async () => {
      const { Pool } = await import('pg');
      const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
      await pool.query(SCHEMA);
      return pool;
    })();
  }
  return poolPromise;
}

function fromPg(row) {
  if (!row) return null;
  return {
    playerId: String(row.player_id),
    displayName: String(row.display_name),
    emailHash: row.email_hash ? String(row.email_hash) : null,
    games: row.games || emptyGames(),
    saves: row.saves || {},
    updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : Date.now(),
  };
}

async function redisGetPlayer(playerId) {
  const raw = await redisCmd(['GET', `${PREFIX}player:${playerId}`]);
  return raw ? JSON.parse(raw) : null;
}

async function redisPutPlayer(player) {
  const overall = overallScore(player.games);
  await redisCmd(['SET', `${PREFIX}player:${player.playerId}`, JSON.stringify(player)]);
  await redisCmd(['ZADD', `${PREFIX}board:overall`, String(overall), player.playerId]);
  for (const game of ['word', 'runner', 'punchout', 'twenty', 'genie']) {
    const rating = overallScore({ ...emptyGames(), [game]: player.games[game] });
    await redisCmd(['ZADD', `${PREFIX}board:${game}`, String(rating), player.playerId]);
  }
  if (player.emailHash) await redisCmd(['SET', `${PREFIX}email:${player.emailHash}`, player.playerId]);
}

export async function getPlayer(playerId) {
  const mode = arcadeStoreMode();
  if (mode === 'memory') return memory().players.get(playerId) || null;
  if (mode === 'redis') return redisGetPlayer(playerId);
  const pool = await pg();
  const result = await pool.query('select * from arcade_players where player_id = $1', [playerId]);
  return fromPg(result.rows[0]);
}

export async function getPlayerByEmailHash(hash) {
  const mode = arcadeStoreMode();
  if (mode === 'memory') {
    const id = memory().emails.get(hash);
    return id ? memory().players.get(id) || null : null;
  }
  if (mode === 'redis') {
    const id = await redisCmd(['GET', `${PREFIX}email:${hash}`]);
    return id ? redisGetPlayer(id) : null;
  }
  const pool = await pg();
  const result = await pool.query('select * from arcade_players where email_hash = $1', [hash]);
  return fromPg(result.rows[0]);
}

export async function putPlayer(player) {
  const mode = arcadeStoreMode();
  const next = { ...player, updatedAt: Date.now(), displayName: publicName(player.displayName, player.playerId) };
  if (mode === 'memory') {
    memory().players.set(next.playerId, next);
    if (next.emailHash) memory().emails.set(next.emailHash, next.playerId);
    return next;
  }
  if (mode === 'redis') {
    await redisPutPlayer(next);
    return next;
  }
  const pool = await pg();
  await pool.query(
    `insert into arcade_players (player_id, display_name, email_hash, games, saves, overall, updated_at)
     values ($1,$2,$3,$4::jsonb,$5::jsonb,$6,now())
     on conflict (player_id) do update set
       display_name = excluded.display_name,
       email_hash = excluded.email_hash,
       games = excluded.games,
       saves = excluded.saves,
       overall = excluded.overall,
       updated_at = now()`,
    [next.playerId, next.displayName, next.emailHash, JSON.stringify(next.games), JSON.stringify(next.saves || {}), overallScore(next.games)],
  );
  return next;
}

export async function ensurePlayer(playerId, displayName) {
  const existing = await getPlayer(playerId);
  if (existing) return existing;
  return putPlayer(blankPlayer(playerId, displayName));
}

export async function claimRun(playerId, runKey) {
  const key = `${playerId}:${runKey}`;
  const mode = arcadeStoreMode();
  if (mode === 'memory') {
    if (memory().runs.has(key)) return false;
    memory().runs.add(key);
    return true;
  }
  if (mode === 'redis') {
    const ok = await redisCmd(['SET', `${PREFIX}run:${key}`, '1', 'NX', 'EX', String(60 * 60 * 24 * 40)]);
    return ok === 'OK';
  }
  const pool = await pg();
  try {
    await pool.query('insert into arcade_runs (run_key, player_id) values ($1,$2)', [key, playerId]);
    return true;
  } catch {
    return false;
  }
}

export async function listBoard(game = 'overall', limit = 50) {
  const cap = Math.min(50, Math.max(1, Number(limit) || 50));
  const mode = arcadeStoreMode();
  let players = [];
  if (mode === 'memory') {
    players = [...memory().players.values()];
  } else if (mode === 'redis') {
    const ids = await redisCmd(['ZREVRANGE', `${PREFIX}board:${game}`, '0', String(cap - 1)]);
    const list = Array.isArray(ids) ? ids : [];
    players = (await Promise.all(list.map((id) => redisGetPlayer(id)))).filter(Boolean);
  } else {
    const pool = await pg();
    const order = game === 'overall' ? 'overall desc, display_name asc' : 'overall desc, display_name asc';
    const result = await pool.query(`select * from arcade_players order by ${order} limit $1`, [Math.max(cap, 200)]);
    players = result.rows.map(fromPg);
  }
  const scored = players.map((player) => ({
    player,
    score: game === 'overall' ? overallScore(player.games) : overallScore({ ...emptyGames(), [game]: player.games[game] }),
  }));
  scored.sort((a, b) => b.score - a.score || a.player.displayName.localeCompare(b.player.displayName));
  return scored.filter((row) => row.score > 0).slice(0, cap).map((row) => row.player);
}

export async function mergeIntoEmailPlayer(current, saved) {
  const merged = {
    ...saved,
    displayName: current.displayName && !current.displayName.startsWith('Fan ') ? current.displayName : saved.displayName,
    games: mergeGames(saved.games, current.games),
    saves: { ...(saved.saves || {}), ...(current.saves || {}) },
    emailHash: saved.emailHash,
  };
  if (current.saves?.word && saved.saves?.word) {
    merged.saves.word = current.saves.word.best >= saved.saves.word.best ? current.saves.word : saved.saves.word;
  }
  if ((current.saves?.runnerBest || 0) > (saved.saves?.runnerBest || 0)) merged.saves.runnerBest = current.saves.runnerBest;
  return putPlayer(merged);
}
