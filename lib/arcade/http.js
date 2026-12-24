import {
  GAME_IDS,
  GAMES,
  applyResult,
  containsEmailLeak,
  publicBoardRow,
  publicName,
  publicProfile,
  sanitizeSaves,
  validEmail,
  validPlayerId,
  validRunId,
  validateScore,
} from './games.js';
import {
  arcadeStoreMode,
  claimRun,
  emailHash,
  ensurePlayer,
  getPlayer,
  getPlayerByEmailHash,
  listBoard,
  mergeIntoEmailPlayer,
  putPlayer,
} from './storage.js';

function bad(error, status = 400) {
  return { status, body: { error } };
}

function cleanBody(body) {
  return body && typeof body === 'object' ? body : null;
}

function leakSafe(payload) {
  if (containsEmailLeak(payload)) {
    return { status: 500, body: { error: 'The Arcade board hid a private field.' } };
  }
  return null;
}

export async function readBoard(game = 'overall') {
  const view = game === 'overall' || GAME_IDS.includes(game) ? game : 'overall';
  const rows = (await listBoard(view, 50)).map((player, index) => ({
    rank: index + 1,
    ...publicBoardRow(player, view),
  }));
  const body = {
    game: view,
    games: Object.values(GAMES).map(({ id, name, path, statLabel }) => ({ id, name, path, statLabel })),
    storage: arcadeStoreMode(),
    rows,
  };
  return leakSafe(body) || { status: 200, body };
}

export async function readProfile(playerId) {
  if (!validPlayerId(playerId)) return bad('That player id is not valid.');
  const player = await getPlayer(playerId);
  if (!player) return { status: 200, body: { playerId, displayName: publicName('', playerId), overall: 0, games: publicProfile({ playerId, displayName: publicName('', playerId), games: {}, emailHash: null }).games, ratings: publicProfile({ playerId, displayName: publicName('', playerId), games: {}, emailHash: null }).ratings, saved: false } };
  const body = publicProfile(player);
  return leakSafe(body) || { status: 200, body };
}

export async function submitScore(body) {
  const data = cleanBody(body);
  if (!data) return bad('Send a completed run.');
  if (!validPlayerId(data.playerId)) return bad('That player id is not valid.');
  const game = String(data.game || '');
  const checked = validateScore(game, data.payload || data);
  if (!checked.ok) return bad(checked.error);
  const runId = checked.runKey || (validRunId(data.runId) ? data.runId : '');
  if (!runId) return bad('That run is missing an id.');
  const player = await ensurePlayer(data.playerId, data.displayName);
  const claimed = await claimRun(player.playerId, `${game}:${runId}`);
  if (!claimed) {
    const bodyOut = { duplicate: true, ...publicProfile(player) };
    return leakSafe(bodyOut) || { status: 200, body: bodyOut };
  }
  player.games = applyResult(player.games, game, checked.result);
  if (data.saves) player.saves = { ...(player.saves || {}), ...sanitizeSaves(data.saves) };
  if (data.displayName) player.displayName = publicName(data.displayName, player.playerId);
  const saved = await putPlayer(player);
  const bodyOut = { duplicate: false, ...publicProfile(saved) };
  return leakSafe(bodyOut) || { status: 200, body: bodyOut };
}

export async function saveProgress(body) {
  const data = cleanBody(body);
  if (!data) return bad('Send a display name to save progress.');
  if (!validPlayerId(data.playerId)) return bad('That player id is not valid.');
  const displayName = publicName(data.displayName, data.playerId);
  if (!String(data.displayName || '').trim()) return bad('Enter a display name or handle.');
  const email = String(data.email || '').trim().toLowerCase();
  if (email && !validEmail(email)) return bad('Enter a real email, or leave email blank.');
  let player = await ensurePlayer(data.playerId, displayName);
  player.displayName = displayName;
  if (data.saves) player.saves = { ...(player.saves || {}), ...sanitizeSaves(data.saves) };
  if (email) {
    const hash = emailHash(email);
    const existing = await getPlayerByEmailHash(hash);
    if (existing && existing.playerId !== player.playerId) {
      player = await mergeIntoEmailPlayer(player, existing);
      player.displayName = displayName;
    }
    player.emailHash = hash;
  }
  const saved = await putPlayer(player);
  const bodyOut = {
    ...publicProfile(saved),
    saves: saved.saves || {},
    restoredPlayerId: saved.playerId,
  };
  return leakSafe(bodyOut) || { status: 200, body: bodyOut };
}

export async function restoreProgress(body) {
  const data = cleanBody(body);
  if (!data) return bad('Enter the email used to save progress.');
  const email = String(data.email || '').trim().toLowerCase();
  if (!validEmail(email)) return bad('Enter a real email to restore progress.');
  const player = await getPlayerByEmailHash(emailHash(email));
  if (!player) return bad('No saved Arcade progress matches that email.', 404);
  const bodyOut = {
    ...publicProfile(player),
    saves: player.saves || {},
    restoredPlayerId: player.playerId,
  };
  return leakSafe(bodyOut) || { status: 200, body: bodyOut };
}
