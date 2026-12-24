import { randomBytes } from "crypto";
import { WILD_CARDS, type WildCardId } from "./data";
import {
  type DraftActions,
  type Mode,
  chicagoDate,
  derivePlan,
  evaluate,
  publicName,
  validEmail,
  weekKey,
} from "./engine";
import { safeEqual, signPayload, signedBody } from "./sign";
import { exportWeek, findRun, leaderboard, saveRun, type StoredRun } from "./storage";

const WILD_IDS = new Set<string>(WILD_CARDS.map((card) => card.id));

export function normalizeWildcards(value: unknown): WildCardId[] | null {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const ids = value.map((item) => String(item));
  if (new Set(ids).size !== 2 || ids.some((id) => !WILD_IDS.has(id))) return null;
  return ids as WildCardId[];
}

export function actionsKey(actions: DraftActions): string {
  return JSON.stringify({ ...actions, coachChallenge: false });
}

export async function issueSeed(body: {
  mode?: Mode;
  wildcards?: unknown;
  email?: string;
  recentSeasons?: number[];
  recentCardIds?: string[];
}) {
  const mode: Mode = body.mode === "daily" ? "daily" : "unlimited";
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!validEmail(email)) return { status: 400, body: { error: "Enter a real email to play." } };
  const wildcards = normalizeWildcards(body.wildcards);
  if (!wildcards) return { status: 400, body: { error: "Pick exactly 2 Wild Cards." } };
  const recentSeasons = mode === "daily" ? [] : (body.recentSeasons ?? []).filter((season) => season >= 1966 && season <= 2025).slice(0, 16);
  const recentCardIds = mode === "daily" ? [] : (body.recentCardIds ?? []).map(String).slice(0, 30);
  const seed = mode === "daily" ? `daily:${chicagoDate()}` : randomBytes(16).toString("hex");
  const plan = derivePlan(seed, mode, recentSeasons, recentCardIds);
  const signature = signPayload(signedBody({ seed, mode, wildcards, recentSeasons, recentCardIds }));
  return {
    status: 200,
    body: { seed, signature, plan, weekKey: weekKey(), date: chicagoDate(), email },
  };
}

export async function submitRun(body: {
  seed?: string;
  signature?: string;
  mode?: Mode;
  wildcards?: unknown;
  email?: string;
  displayName?: string;
  recentSeasons?: number[];
  recentCardIds?: string[];
  actions?: DraftActions;
}) {
  const mode: Mode = body.mode === "daily" ? "daily" : "unlimited";
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!validEmail(email)) return { status: 400, body: { error: "Enter a real email to play." } };
  const wildcards = normalizeWildcards(body.wildcards);
  if (!wildcards || !body.seed || !body.signature || !body.actions) {
    return { status: 400, body: { error: "This run is missing a seed or a roster." } };
  }
  const recentSeasons = mode === "daily" ? [] : (body.recentSeasons ?? []).filter((season) => season >= 1966 && season <= 2025).slice(0, 16);
  const recentCardIds = mode === "daily" ? [] : (body.recentCardIds ?? []).map(String).slice(0, 30);
  const expected = signPayload(signedBody({ seed: body.seed, mode, wildcards, recentSeasons, recentCardIds }));
  if (!safeEqual(expected, body.signature)) return { status: 400, body: { error: "This run seed does not check out." } };
  if (mode === "daily" && body.seed !== `daily:${chicagoDate()}`) {
    return { status: 400, body: { error: "That daily seed is not today's Chicago date." } };
  }
  const plan = derivePlan(body.seed, mode, recentSeasons, recentCardIds);
  const graded = evaluate(plan, wildcards, body.actions);
  if (!graded.ok) return { status: 400, body: { error: graded.error } };
  const displayName = publicName(body.displayName);
  const run: StoredRun = {
    id: `${email}|${body.seed}`,
    email,
    displayName,
    weekKey: weekKey(),
    mode,
    points: graded.sim.points,
    wins: graded.sim.wins,
    losses: graded.sim.losses,
    playoffWins: graded.sim.playoffWins,
    perfect: graded.sim.perfect,
    seed: body.seed,
    challenged: Boolean(body.actions.coachChallenge),
    actionsKey: actionsKey(body.actions),
  };
  const existing = await findRun(email, body.seed);
  const upgrade = Boolean(body.actions.coachChallenge) && Boolean(existing && !existing.challenged && existing.actionsKey === run.actionsKey);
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
      result: saved.duplicate
        ? { points: official.points, wins: official.wins, losses: official.losses, playoffWins: official.playoffWins, perfect: official.perfect }
        : graded.sim,
      graded: saved.duplicate ? null : { sim: graded.sim, roster: graded.roster, best: graded.best, bestSim: graded.bestSim, slateId: plan.slateId, bossIds: plan.bossIds },
    },
  };
}

export async function publicBoard(week = "current") {
  const key = week === "current" || !week ? weekKey() : week;
  const rows = await leaderboard(key);
  return { weekKey: key, rows };
}

export async function adminExport(header: string | null, week = "current") {
  const secret = process.env.HOWBOUT20_ADMIN_SECRET;
  if (!secret) return { status: 503, body: { error: "Admin export is off until HOWBOUT20_ADMIN_SECRET is set." } };
  if (!header || !safeEqual(header, secret)) return { status: 401, body: { error: "Admin secret does not match." } };
  const key = week === "current" || !week ? weekKey() : week;
  const rows = await exportWeek(key);
  return { status: 200, body: { weekKey: key, rows } };
}
