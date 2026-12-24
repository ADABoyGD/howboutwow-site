// Shared Arcade catalog, payload checks, and overall scoring.
// Each hosted game is capped at 400 rating points so one endless game cannot
// dominate the Overall board. DraftCaster is hosted off-site and is not scored here.

export const GAME_IDS = ['word', 'runner', 'punchout', 'twenty', 'genie'];

export const GAMES = {
  word: { id: 'word', name: 'HOWBOUT WORD', path: '/howbout-word/', statLabel: 'Best streak' },
  runner: { id: 'runner', name: 'HOWBOUT RUNNER', path: '/howbout-runner/', statLabel: 'Best yards' },
  punchout: { id: 'punchout', name: "Mike Irvin's Punchout", path: '/mike-irvin-punchout/', statLabel: 'Best score' },
  twenty: { id: 'twenty', name: 'HOWBOUT 20-0', path: '/howbout20-0/', statLabel: 'Best points' },
  genie: { id: 'genie', name: 'Jerry Genie', path: '/jerry-genie/', statLabel: 'Genie wins' },
};

export const RATING_CAP = 400;

const PLAYER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const RUN_ID = /^[a-z0-9:_-]{6,80}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function validPlayerId(id) {
  return PLAYER_ID.test(String(id || ''));
}

export function validRunId(id) {
  return RUN_ID.test(String(id || ''));
}

export function validEmail(email) {
  const value = String(email || '').trim().toLowerCase();
  return value.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function publicName(name, playerId = '') {
  const clean = String(name ?? '')
    .replace(/[<>\n\r]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  if (!clean || (clean.includes('@') && clean.includes('.'))) {
    const tail = String(playerId).replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase() || 'HBW';
    return `Fan ${tail}`;
  }
  return clean;
}

export function chicagoDay(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

function int(value, min, max) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
}

function nearDay(day, now = new Date()) {
  if (!DAY.test(day)) return false;
  const today = chicagoDay(now);
  if (day === today) return true;
  const prev = new Date(now.getTime() - 36 * 60 * 60 * 1000);
  return day === chicagoDay(prev);
}

export function emptyGames() {
  return {
    word: { played: 0, wins: 0, streak: 0, best: 0, lastDay: null },
    runner: { runs: 0, bestYards: 0, bestStars: 0, bestTds: 0 },
    punchout: { runs: 0, bestScore: 0, fightsWon: 0, champs: 0 },
    twenty: { runs: 0, bestPoints: 0, perfects: 0, champs: 0 },
    genie: { played: 0, wins: 0, firstGuessWins: 0, bestQuestions: 0 },
  };
}

export function gameRating(game, stats) {
  if (game === 'word') return Math.min(RATING_CAP, (stats.best || 0) * 40 + (stats.wins || 0) * 8);
  if (game === 'runner') return Math.min(RATING_CAP, Math.floor((stats.bestYards || 0) / 5) + (stats.bestTds || 0) * 4);
  if (game === 'punchout') {
    return Math.min(RATING_CAP, (stats.fightsWon || 0) * 20 + ((stats.champs || 0) > 0 ? 80 : 0) + Math.floor((stats.bestScore || 0) / 500));
  }
  if (game === 'twenty') return Math.min(RATING_CAP, Math.floor((stats.bestPoints || 0) / 5) + (stats.perfects || 0) * 40);
  if (game === 'genie') {
    const speed = stats.bestQuestions ? Math.max(0, 32 - stats.bestQuestions) * 4 : 0;
    return Math.min(RATING_CAP, (stats.wins || 0) * 20 + (stats.firstGuessWins || 0) * 15 + speed);
  }
  return 0;
}

export function overallScore(games) {
  return GAME_IDS.reduce((sum, id) => sum + gameRating(id, games[id] || {}), 0);
}

export function publicGameStat(game, stats) {
  if (game === 'word') return { label: 'Best streak', value: stats.best || 0, extra: `${stats.wins || 0} wins` };
  if (game === 'runner') return { label: 'Best yards', value: stats.bestYards || 0, extra: `${stats.bestTds || 0} TDs` };
  if (game === 'punchout') return { label: 'Best score', value: stats.bestScore || 0, extra: `${stats.fightsWon || 0} fights` };
  if (game === 'twenty') return { label: 'Best points', value: stats.bestPoints || 0, extra: `${stats.perfects || 0} perfect` };
  if (game === 'genie') return { label: 'Genie wins', value: stats.wins || 0, extra: stats.bestQuestions ? `${stats.bestQuestions} questions` : 'No wins yet' };
  return { label: 'Score', value: 0, extra: '' };
}

export function validateScore(game, payload, now = new Date()) {
  if (!GAME_IDS.includes(game) || !payload || typeof payload !== 'object') {
    return { ok: false, error: 'That score payload is not valid.' };
  }
  if (game === 'word') {
    const day = String(payload.day || '');
    const won = Boolean(payload.won);
    const guesses = int(payload.guesses, 1, 6);
    const streak = int(payload.streak, 0, 4000);
    const best = int(payload.best, 0, 4000);
    const played = int(payload.played, 1, 4000);
    const wins = int(payload.wins, 0, 4000);
    if (!nearDay(day, now) || guesses == null || streak == null || best == null || played == null || wins == null) {
      return { ok: false, error: 'That HOWBOUT WORD result does not check out.' };
    }
    if (won && guesses > 6) return { ok: false, error: 'That HOWBOUT WORD result does not check out.' };
    if (!won && guesses !== 6) return { ok: false, error: 'A missed HOWBOUT WORD day uses all 6 guesses.' };
    if (wins > played || streak > best || streak > wins || best > played) {
      return { ok: false, error: 'That HOWBOUT WORD streak does not check out.' };
    }
    return { ok: true, runKey: `word:${day}`, result: { day, won, guesses, streak, best, played, wins } };
  }
  if (game === 'runner') {
    const yards = int(payload.yards, 0, 15000);
    const stars = int(payload.stars, 0, 400);
    const tds = int(payload.tds, 0, 150);
    if (yards == null || stars == null || tds == null) return { ok: false, error: 'That HOWBOUT RUNNER result does not check out.' };
    if (tds !== Math.floor(yards / 100)) return { ok: false, error: 'HOWBOUT RUNNER touchdowns must match the yards.' };
    if (stars > yards + 30) return { ok: false, error: 'That HOWBOUT RUNNER star count does not check out.' };
    return { ok: true, result: { yards, stars, tds } };
  }
  if (game === 'punchout') {
    const score = int(payload.score, 0, 2000000);
    const fightsWon = int(payload.fightsWon, 0, 14);
    const time = int(payload.time, 0, 20000);
    const champ = Boolean(payload.champ);
    if (score == null || fightsWon == null || time == null) return { ok: false, error: 'That Punchout result does not check out.' };
    if (champ && fightsWon !== 14) return { ok: false, error: 'A Punchout title needs all 14 fights.' };
    return { ok: true, result: { score, fightsWon, time, champ } };
  }
  if (game === 'twenty') {
    const points = int(payload.points, 0, 4000);
    const wins = int(payload.wins, 0, 17);
    const playoffWins = int(payload.playoffWins, 0, 3);
    const perfect = Boolean(payload.perfect);
    const champion = Boolean(payload.champion);
    if (points == null || wins == null || playoffWins == null) return { ok: false, error: 'That HOWBOUT 20-0 result does not check out.' };
    if (perfect && (wins !== 17 || playoffWins !== 3)) return { ok: false, error: 'A 20-0 mark needs 17 wins and 3 playoff wins.' };
    if (champion && playoffWins !== 3) return { ok: false, error: 'A Super Bowl win needs 3 playoff wins.' };
    return { ok: true, result: { points, wins, playoffWins, perfect, champion } };
  }
  const won = Boolean(payload.won);
  const questions = int(payload.questions, 0, 32);
  const guesses = int(payload.guesses, 0, 3);
  if (questions == null || guesses == null) return { ok: false, error: 'That Jerry Genie result does not check out.' };
  if (won && (questions < 8 || guesses < 1)) return { ok: false, error: 'A Jerry Genie win needs a real question count.' };
  return { ok: true, result: { won, questions, guesses } };
}

export function applyResult(games, game, result) {
  const next = { ...emptyGames(), ...games };
  next[game] = { ...emptyGames()[game], ...(games?.[game] || {}) };
  if (game === 'word') {
    next.word.played = Math.max(next.word.played, result.played);
    next.word.wins = Math.max(next.word.wins, result.wins);
    next.word.streak = result.streak;
    next.word.best = Math.max(next.word.best, result.best, result.streak);
    next.word.lastDay = result.day;
  } else if (game === 'runner') {
    next.runner.runs += 1;
    next.runner.bestYards = Math.max(next.runner.bestYards, result.yards);
    next.runner.bestStars = Math.max(next.runner.bestStars, result.stars);
    next.runner.bestTds = Math.max(next.runner.bestTds, result.tds);
  } else if (game === 'punchout') {
    next.punchout.runs += 1;
    next.punchout.bestScore = Math.max(next.punchout.bestScore, result.score);
    next.punchout.fightsWon = Math.max(next.punchout.fightsWon, result.fightsWon);
    if (result.champ) next.punchout.champs += 1;
  } else if (game === 'twenty') {
    next.twenty.runs += 1;
    next.twenty.bestPoints = Math.max(next.twenty.bestPoints, result.points);
    if (result.perfect) next.twenty.perfects += 1;
    if (result.champion) next.twenty.champs += 1;
  } else if (game === 'genie') {
    next.genie.played += 1;
    if (result.won) {
      next.genie.wins += 1;
      if (result.guesses === 1) next.genie.firstGuessWins += 1;
      next.genie.bestQuestions = next.genie.bestQuestions ? Math.min(next.genie.bestQuestions, result.questions) : result.questions;
    }
  }
  return next;
}

export function mergeGames(a, b) {
  const left = { ...emptyGames(), ...a };
  const right = { ...emptyGames(), ...b };
  return {
    word: {
      played: Math.max(left.word.played, right.word.played),
      wins: Math.max(left.word.wins, right.word.wins),
      streak: Math.max(left.word.streak, right.word.streak),
      best: Math.max(left.word.best, right.word.best),
      lastDay: [left.word.lastDay, right.word.lastDay].filter(Boolean).sort().at(-1) || null,
    },
    runner: {
      runs: Math.max(left.runner.runs, right.runner.runs),
      bestYards: Math.max(left.runner.bestYards, right.runner.bestYards),
      bestStars: Math.max(left.runner.bestStars, right.runner.bestStars),
      bestTds: Math.max(left.runner.bestTds, right.runner.bestTds),
    },
    punchout: {
      runs: Math.max(left.punchout.runs, right.punchout.runs),
      bestScore: Math.max(left.punchout.bestScore, right.punchout.bestScore),
      fightsWon: Math.max(left.punchout.fightsWon, right.punchout.fightsWon),
      champs: Math.max(left.punchout.champs, right.punchout.champs),
    },
    twenty: {
      runs: Math.max(left.twenty.runs, right.twenty.runs),
      bestPoints: Math.max(left.twenty.bestPoints, right.twenty.bestPoints),
      perfects: Math.max(left.twenty.perfects, right.twenty.perfects),
      champs: Math.max(left.twenty.champs, right.twenty.champs),
    },
    genie: {
      played: Math.max(left.genie.played, right.genie.played),
      wins: Math.max(left.genie.wins, right.genie.wins),
      firstGuessWins: Math.max(left.genie.firstGuessWins, right.genie.firstGuessWins),
      bestQuestions: [left.genie.bestQuestions, right.genie.bestQuestions].filter(Boolean).sort((x, y) => x - y)[0] || 0,
    },
  };
}

export function sanitizeSaves(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const out = {};
  if (raw.word && typeof raw.word === 'object') {
    const played = int(raw.word.played, 0, 4000);
    const wins = int(raw.word.wins, 0, 4000);
    const streak = int(raw.word.streak, 0, 4000);
    const best = int(raw.word.best, 0, 4000);
    if (played != null && wins != null && streak != null && best != null && wins <= played && streak <= best) {
      out.word = {
        played, wins, streak, best,
        lastDay: DAY.test(raw.word.lastDay) ? raw.word.lastDay : null,
        lastWinDay: Number.isInteger(raw.word.lastWinDay) ? raw.word.lastWinDay : null,
      };
    }
  }
  const runnerBest = int(raw.runnerBest, 0, 15000);
  if (runnerBest != null) out.runnerBest = runnerBest;
  if (Array.isArray(raw.punchoutBoard)) {
    out.punchoutBoard = raw.punchoutBoard.slice(0, 12).map((row) => ({
      score: int(row?.score, 0, 2000000) ?? 0,
      time: int(row?.time, 0, 20000) ?? 0,
      opp: String(row?.opp || '').replace(/[<>]/g, '').slice(0, 24),
      result: String(row?.result || '').replace(/[<>]/g, '').slice(0, 16),
      champ: Boolean(row?.champ),
      at: Number(row?.at) || 0,
    }));
  }
  if (raw.genie && typeof raw.genie === 'object') {
    const played = int(raw.genie.played, 0, 10000);
    const wins = int(raw.genie.wins, 0, 10000);
    if (played != null && wins != null && wins <= played) out.genie = { played, wins };
  }
  if (raw.twentyName) out.twentyName = publicName(raw.twentyName);
  return out;
}

export function publicProfile(player) {
  const games = { ...emptyGames(), ...(player.games || {}) };
  const ratings = Object.fromEntries(GAME_IDS.map((id) => [id, gameRating(id, games[id])]));
  return {
    playerId: player.playerId,
    displayName: player.displayName,
    overall: overallScore(games),
    ratings,
    games,
    saved: Boolean(player.emailHash),
  };
}

export function publicBoardRow(player, game) {
  const profile = publicProfile(player);
  if (game === 'overall') {
    return {
      displayName: profile.displayName,
      overall: profile.overall,
      ratings: profile.ratings,
    };
  }
  const stat = publicGameStat(game, profile.games[game]);
  return {
    displayName: profile.displayName,
    rating: profile.ratings[game],
    stat: stat.value,
    extra: stat.extra,
    label: stat.label,
  };
}

export function containsEmailLeak(value) {
  const text = JSON.stringify(value);
  return /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text) || /"email"/i.test(text);
}
