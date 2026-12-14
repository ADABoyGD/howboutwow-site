import { randomBytes } from "node:crypto";
import {
  chicagoDate,
  derivePlan,
  evaluate,
  legendsBefore,
  publicName,
  injuryEvent,
  reelView,
  resolveRoster,
  validEmail,
  weekKey
} from "./engine.js";
import { dailySeed, openPayload, safeEqual, sealPayload } from "./sign.js";
import { exportWeek, findRun, leaderboard, saveRun } from "./storage.js";
function actionsKey(actions) {
  return JSON.stringify(actions);
}
async function issueSeed(body) {
  const mode = "unlimited";
  const recentSeasons = mode === "daily" || !Array.isArray(body.recentSeasons) ? [] : body.recentSeasons.filter((season) => season >= 1966 && season <= 2025).slice(0, 48);
  const recentCardIds = mode === "daily" || !Array.isArray(body.recentCardIds) ? [] : body.recentCardIds.map(String).slice(0, 96);
  const seed = mode === "daily" ? dailySeed(chicagoDate()) : randomBytes(16).toString("hex");
  const recentBossIds = Array.isArray(body.recentBossIds) ? body.recentBossIds.map(String).slice(0, 32) : [];
  const recentBuckets = Array.isArray(body.recentBuckets) ? body.recentBuckets.map(String).slice(0, 16) : [];
  const plan = derivePlan(seed, mode, recentSeasons, recentCardIds, recentBossIds, recentBuckets);
  const token = sealPayload({ seed, mode, recentSeasons, recentCardIds, recentBossIds, recentBuckets });
  const reel = reelView(plan, 0, 0);
  return {
    status: 200,
    body: {
      token,
      plan: { mode, slateId: plan.slateId, spinCount: plan.spins.length },
      reel,
      weekKey: weekKey(),
      date: chicagoDate()
    }
  };
}
function recentFrom(body, mode) {
  const recentSeasons = mode === "daily" || !Array.isArray(body.recentSeasons) ? [] : body.recentSeasons.filter((season) => season >= 1966 && season <= 2025).slice(0, 48);
  const recentCardIds = mode === "daily" || !Array.isArray(body.recentCardIds) ? [] : body.recentCardIds.map(String).slice(0, 96);
  return { recentSeasons, recentCardIds };
}
function openPlan(body) {
  const opened = openPayload(body.token);
  if (!opened?.seed) return { status: 400, body: { error: "This run token does not check out." } };
  const mode = "unlimited";
  if (mode === "daily" && opened.seed !== dailySeed(chicagoDate())) return { status: 400, body: { error: "That daily run is not today's Chicago date." } };
  const plan = derivePlan(opened.seed, mode, opened.recentSeasons ?? [], opened.recentCardIds ?? [], opened.recentBossIds ?? [], opened.recentBuckets ?? []);
  return { ok: true, mode, plan, seed: opened.seed, recentSeasons: opened.recentSeasons ?? [], recentCardIds: opened.recentCardIds ?? [] };
}
function canSeeSpin(spinIndex, picks, passes) {
  if (!Number.isInteger(spinIndex) || spinIndex < 0 || spinIndex > 7) return "That round is not in this run.";
  const passed = new Set(Array.isArray(passes) ? passes.map(Number) : []);
  const picked = new Set((Array.isArray(picks) ? picks : []).map((pick) => pick.spinIndex));
  for (let index = 0; index < spinIndex; index += 1) {
    if (!picked.has(index) && !passed.has(index)) return "The next reel is not open yet.";
  }
  return "";
}
async function issueReel(body) {
  const opened = openPlan(body);
  if (!opened.ok) return opened;
  const picks = Array.isArray(body.picks) ? body.picks : [];
  const spinIndex = Number(body.spinIndex);
  // One pick per completed round, in order. Extra or out-of-order picks mean
  // the client state got out of sync; dealing another reel would strand it.
  const pickSpins = picks.map((pick) => pick?.spinIndex);
  if (!Number.isInteger(spinIndex) || picks.length !== spinIndex || pickSpins.some((value, index) => value !== index)) {
    return { status: 400, body: { error: "That draft got out of sync. Restart the run." } };
  }
  const blocked = canSeeSpin(spinIndex, picks, body.passes);
  if (blocked) return { status: 400, body: { error: blocked } };
  const reroll = body.rerollSpinIndex;
  if (reroll !== undefined && reroll !== null && (!Number.isInteger(reroll) || reroll < 0 || reroll > 7)) return { status: 400, body: { error: "That Reroll is not in this run." } };
  if (Number.isInteger(reroll) && reroll > spinIndex) return { status: 400, body: { error: "That reel is not open yet." } };
  // A Reroll spent on an earlier round is history, not an error: the client
  // keeps sending rerollSpinIndex on every later reel request.
  if (Number.isInteger(reroll) && reroll === spinIndex && picks.some((pick) => pick.spinIndex === reroll)) return { status: 400, body: { error: "That round is already drafted." } };
  const reel = reelView(opened.plan, spinIndex, legendsBefore(picks, spinIndex), reroll === spinIndex, picks.filter((pick) => pick.spinIndex < spinIndex));
  return { status: 200, body: { reel } };
}
async function issueInjury(body) {
  const opened = openPlan(body);
  if (!opened.ok) return opened;
  const resolved = resolveRoster(opened.plan, body.actions ?? {});
  if (!resolved.ok) return { status: 400, body: { error: resolved.error } };
  return { status: 200, body: { injury: injuryEvent(opened.plan.seed, resolved.roster) } };
}
async function submitRun(body) {
  const mode = "unlimited";
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!validEmail(email)) return { status: 400, body: { error: "Enter a real email to post this run to the leaderboard and be eligible for prizes." } };
  if (!body.actions) return { status: 400, body: { error: "This run is missing a roster." } };
  const opened = openPlan(body);
  if (!opened.ok) return opened;
  const plan = opened.plan;
  body.seed = opened.seed;
  const graded = evaluate(plan, body.actions);
  if (!graded.ok) return { status: 400, body: { error: graded.error } };
  const displayName = publicName(body.displayName);
  const run = {
    id: `${email}|${body.seed}`,
    email,
    displayName,
    weekKey: weekKey(),
    mode,
    points: graded.sim.points,
    wins: graded.sim.finalWins,
    losses: graded.sim.finalLosses,
    playoffWins: graded.sim.playoffWins,
    perfect: graded.sim.perfect,
    seed: body.seed,
    challenged: false,
    actionsKey: actionsKey(body.actions)
  };
  const existing = await findRun(email, body.seed);
  const upgrade = false;
  const saved = await saveRun(run, upgrade);
  const official = saved.duplicate ? saved.row : run;
  return {
    status: 200,
    body: {
      saved: saved.saved,
      duplicate: saved.duplicate,
      warning: saved.warning ?? null,
      displayName,
      weekKey: run.weekKey,
      result: saved.duplicate ? { points: official.points, wins: official.wins, losses: official.losses, playoffWins: official.playoffWins, perfect: official.perfect } : graded.sim,
      graded: saved.duplicate ? null : { sim: graded.sim, roster: graded.roster, best: graded.best, bestSim: graded.bestSim, slateId: plan.slateId, bossIds: plan.bossIds }
    }
  };
}
async function publicBoard(week = "current") {
  const key = week === "current" || !week ? weekKey() : week;
  const rows = await leaderboard(key);
  return { weekKey: key, rows };
}
async function adminExport(header, week = "current") {
  const secret = process.env.HOWBOUT20_ADMIN_SECRET;
  if (!secret) return { status: 503, body: { error: "Admin export is off until HOWBOUT20_ADMIN_SECRET is set." } };
  if (!header || !safeEqual(header, secret)) return { status: 401, body: { error: "Admin secret does not match." } };
  const key = week === "current" || !week ? weekKey() : week;
  const rows = await exportWeek(key);
  return { status: 200, body: { weekKey: key, rows } };
}
export {
  actionsKey,
  adminExport,
  issueInjury,
  issueReel,
  issueSeed,
  publicBoard,
  submitRun
};
