import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GET as boardRoute } from '../api/arcade/leaderboard.js';
import { POST as scoreRoute } from '../api/arcade/score.js';
import { POST as saveRoute } from '../api/arcade/save.js';
import { POST as restoreRoute } from '../api/arcade/restore.js';
import { GET as profileRoute } from '../api/arcade/profile.js';
import { containsEmailLeak, gameRating, overallScore, publicName, validateScore } from '../lib/arcade/games.js';
import { resetArcadeStore } from '../lib/arcade/storage.js';

delete process.env.KV_REST_API_URL;
delete process.env.KV_REST_API_TOKEN;
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;
delete process.env.DATABASE_URL;

const PLAYER_A = '11111111-1111-4111-8111-111111111111';
const PLAYER_B = '22222222-2222-4222-8222-222222222222';

afterEach(() => resetArcadeStore());

async function read(response) {
  return { status: response.status, body: await response.json() };
}

function scoreRequest(body) {
  return scoreRoute(new Request('http://localhost/api/arcade/score', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }));
}

describe('Arcade leaderboard', { concurrency: false }, () => {
  it('sanitizes display names and rejects email-looking handles', () => {
    assert.equal(publicName('  How Bout  ', PLAYER_A), 'How Bout');
    assert.equal(publicName('fan@example.com', PLAYER_A).startsWith('Fan '), true);
    assert.equal(publicName('<script>', PLAYER_A), 'script');
  });

  it('rejects tampered runner and word payloads', () => {
    assert.equal(validateScore('runner', { yards: 250, stars: 4, tds: 1 }).ok, false);
    assert.equal(validateScore('runner', { yards: 250, stars: 4, tds: 2 }).ok, true);
    assert.equal(validateScore('word', { day: '1999-01-01', won: true, guesses: 3, streak: 1, best: 1, played: 1, wins: 1 }).ok, false);
    assert.equal(validateScore('punchout', { score: 1200, fightsWon: 3, time: 90, champ: true }).ok, false);
  });

  it('records scores, aggregates the overall board, and never leaks email', async () => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const word = await read(await scoreRequest({
      playerId: PLAYER_A,
      displayName: 'Eighty Eight',
      game: 'word',
      payload: { day: today, won: true, guesses: 3, streak: 2, best: 2, played: 4, wins: 3 },
    }));
    assert.equal(word.status, 200);
    assert.equal(word.body.games.word.best, 2);

    const runner = await read(await scoreRequest({
      playerId: PLAYER_A,
      game: 'runner',
      runId: 'runner-test-1',
      payload: { yards: 420, stars: 6, tds: 4 },
    }));
    assert.equal(runner.status, 200);
    assert.equal(runner.body.games.runner.bestYards, 420);

    const other = await read(await scoreRequest({
      playerId: PLAYER_B,
      displayName: 'Lane Star',
      game: 'genie',
      runId: 'genie-test-1',
      payload: { won: true, questions: 12, guesses: 1 },
    }));
    assert.equal(other.status, 200);

    const overall = await read(await boardRoute(new Request('http://localhost/api/arcade/leaderboard?game=overall')));
    assert.equal(overall.status, 200);
    assert.equal(overall.body.rows.length, 2);
    assert.equal(overall.body.rows[0].displayName, 'Eighty Eight');
    assert.ok(overall.body.rows[0].overall > overall.body.rows[1].overall);
    assert.equal(containsEmailLeak(overall.body), false);
    assert.equal(JSON.stringify(overall.body).includes('@'), false);

    const wordBoard = await read(await boardRoute(new Request('http://localhost/api/arcade/leaderboard?game=word')));
    assert.equal(wordBoard.body.rows[0].stat, 2);
    assert.equal(containsEmailLeak(wordBoard.body), false);
  });

  it('saves optional email progress and restores it on another player id without exposing email', async () => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    await scoreRequest({
      playerId: PLAYER_A,
      displayName: 'Restore Me',
      game: 'word',
      payload: { day: today, won: true, guesses: 2, streak: 1, best: 1, played: 1, wins: 1 },
    });
    const saved = await read(await saveRoute(new Request('http://localhost/api/arcade/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: PLAYER_A,
        displayName: 'Restore Me',
        email: 'fan@example.com',
        saves: { runnerBest: 333, word: { played: 1, wins: 1, streak: 1, best: 1, lastDay: today, lastWinDay: 1 } },
      }),
    })));
    assert.equal(saved.status, 200);
    assert.equal(saved.body.saved, true);
    assert.equal(containsEmailLeak(saved.body), false);
    assert.equal(JSON.stringify(saved.body).includes('fan@example.com'), false);

    const restored = await read(await restoreRoute(new Request('http://localhost/api/arcade/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'fan@example.com' }),
    })));
    assert.equal(restored.status, 200);
    assert.equal(restored.body.playerId, PLAYER_A);
    assert.equal(restored.body.displayName, 'Restore Me');
    assert.equal(restored.body.saves.runnerBest, 333);
    assert.equal(containsEmailLeak(restored.body), false);
    assert.equal(JSON.stringify(restored.body).includes('fan@example.com'), false);

    const profile = await read(await profileRoute(new Request(`http://localhost/api/arcade/profile?playerId=${PLAYER_A}`)));
    assert.equal(profile.body.displayName, 'Restore Me');
    assert.equal(containsEmailLeak(profile.body), false);
  });

  it('caps each game rating so overall scoring stays fair', () => {
    assert.equal(gameRating('runner', { bestYards: 9000, bestTds: 90 }), 400);
    const overall = overallScore({
      word: { best: 20, wins: 40 },
      runner: { bestYards: 9000, bestTds: 90 },
      punchout: { fightsWon: 14, champs: 1, bestScore: 200000 },
      twenty: { bestPoints: 3000, perfects: 4 },
      genie: { wins: 40, firstGuessWins: 20, bestQuestions: 8 },
    });
    assert.equal(overall, 2000);
  });
});
