import { afterEach, describe, expect, it } from "vitest";
import { CARDS, SLOTS, cardById, fits, type SlotId, type WildCardId } from "@/lib/howbout20/data";
import {
  type DraftActions,
  type Roster,
  type RunPlan,
  chicagoDate,
  derivePlan,
  evaluate,
  resolveRoster,
  scoreRun,
  simulate,
  synergy,
  teamReport,
  weekKey,
} from "@/lib/howbout20/engine";
import { adminExport, issueSeed, publicBoard, submitRun } from "@/lib/howbout20/http";
import { resetStore } from "@/lib/howbout20/storage";

afterEach(() => {
  resetStore();
  delete process.env.HOWBOUT20_ADMIN_SECRET;
});

function card(id: string) {
  const found = cardById(id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
}

function rosterFrom(ids: Partial<Record<SlotId, string>>): Roster {
  const used = new Set<string>();
  const roster = {} as Roster;
  for (const slot of SLOTS) {
    const chosen = ids[slot.id]
      ? card(ids[slot.id] as string)
      : CARDS.find((item) => fits(item, slot.id) && item.rating >= 75 && !used.has(item.playerId));
    if (!chosen || used.has(chosen.playerId)) throw new Error(`no unique card for ${slot.id}`);
    used.add(chosen.playerId);
    roster[slot.id] = chosen;
  }
  return roster;
}

function greedy(plan: RunPlan, wildcards: WildCardId[] = ["audible", "alpha"]): DraftActions | null {
  const open = new Set(SLOTS.map((slot) => slot.id));
  const used = new Set<string>();
  const picks: DraftActions["picks"] = [];
  for (const spin of plan.spins) {
    if (!open.size) break;
    let best: { id: string; slot: SlotId; rating: number; playerId: string } | null = null;
    for (const id of spin.cardIds) {
      const item = cardById(id);
      if (!item || used.has(item.playerId)) continue;
      const slot = SLOTS.find((entry) => open.has(entry.id) && fits(item, entry.id));
      if (!slot) continue;
      if (!best || item.rating > best.rating) best = { id: item.id, slot: slot.id, rating: item.rating, playerId: item.playerId };
    }
    if (!best) continue;
    picks.push({ spinIndex: spin.index, cardId: best.id, slot: best.slot });
    open.delete(best.slot);
    used.add(best.playerId);
  }
  if (picks.length !== 8) return null;
  const actions: DraftActions = { picks };
  const resolved = resolveRoster(plan, wildcards, actions);
  return resolved.ok ? actions : null;
}

describe("verified cards", () => {
  it("keeps the locked trap and legend lines", () => {
    expect(CARDS.length).toBeGreaterThanOrEqual(600);
    expect(card("1989-michael-irvin").stats).toMatchObject({ rec: 26, recYds: 378, games: 6 });
    expect(card("1989-michael-irvin").tier).toBe("Whammy");
    expect(card("1989-herschel-walker").stats).toMatchObject({ games: 5, rushAtt: 81, rushYds: 246 });
    expect(card("2000-troy-aikman").stats).toMatchObject({ games: 11, passYds: 1632, passTd: 7, passInt: 14 });
    expect(card("2000-troy-aikman").tier).toBe("Whammy");
    expect(card("2001-ryan-leaf").stats).toMatchObject({ games: 4, passYds: 494, passTd: 1, passInt: 3 });
    expect(card("2003-quincy-carter").tier).toMatch(/Whammy|Role/);
    expect(card("1995-emmitt-smith").stats).toMatchObject({ rushYds: 1773, rushTd: 25 });
    expect(card("1995-emmitt-smith").tier).toBe("Legend");
    expect(card("1995-michael-irvin").peakId).toBe("1995-michael-irvin");
    expect(card("1989-michael-irvin").peakId).toBe("1995-michael-irvin");
    expect(card("2008-demarcus-ware").tier).toBe("Legend");
    expect(new Set(CARDS.map((item) => item.season)).size).toBe(60);
  });
});

describe("synergies", () => {
  it("awards the Triplets and Doomsday, then caps the stack", () => {
    const roster = rosterFrom({
      QB: CARDS.find((item) => item.playerId === "troy-aikman" && item.season >= 1992 && item.season <= 1995 && fits(item, "QB"))?.id,
      RB: CARDS.find((item) => item.playerId === "emmitt-smith" && item.season >= 1992 && item.season <= 1995)?.id,
      WR: "1995-michael-irvin",
      F7: CARDS.find((item) => fits(item, "F7") && item.season >= 1971 && item.season <= 1977)?.id,
      SEC: CARDS.find((item) => fits(item, "SEC") && item.season >= 1971 && item.season <= 1977)?.id,
    });
    const names = synergy(roster).map((bit) => bit.name);
    expect(names).toContain("The Triplets");
    expect(names).toContain("Doomsday");
    expect(teamReport(roster).synergy).toBeLessThanOrEqual(6);
    expect(teamReport(roster).synergy).toBe(6);
  });

  it("does not give the Triplets for seasons outside the window", () => {
    const early = CARDS.find((item) => item.playerId === "emmitt-smith" && item.season < 1990);
    const aikman = CARDS.find((item) => item.playerId === "troy-aikman" && item.season >= 1992 && item.season <= 1995 && fits(item, "QB"));
    if (!early || !aikman) return;
    const roster = rosterFrom({ QB: aikman.id, RB: early.id, WR: "1995-michael-irvin" });
    expect(synergy(roster).some((bit) => bit.name === "The Triplets")).toBe(false);
  });
});

describe("wild cards and verification", () => {
  function playablePlan() {
    for (let index = 1; index < 30; index += 1) {
      const plan = derivePlan(`seed-${index}`, "unlimited");
      const actions = greedy(plan);
      if (actions) return { plan, actions };
    }
    throw new Error("no legal greedy roster");
  }

  it("rejects a pick that was not in the spin", () => {
    const { plan, actions } = playablePlan();
    const tampered = { picks: actions.picks.map((pick, index) => (index === 0 ? { ...pick, cardId: "1995-emmitt-smith" } : pick)) };
    const result = resolveRoster(plan, ["audible", "alpha"], tampered);
    expect(result.ok).toBe(false);
  });

  it("applies each Wild Card only when it was selected", () => {
    const { plan, actions } = playablePlan();
    const first = actions.picks[0];
    const usedPlayers = new Set(actions.picks.filter((pick) => pick.spinIndex !== first.spinIndex).map((pick) => card(pick.cardId).playerId));

    const respin = plan.spins[first.spinIndex].respin.cardIds
      .map((id) => card(id))
      .find((item) => !plan.spins[first.spinIndex].cardIds.includes(item.id) && fits(item, first.slot) && !usedPlayers.has(item.playerId));
    expect(respin).toBeTruthy();
    const audiblePicks = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: respin!.id } : pick));
    expect(resolveRoster(plan, ["audible", "alpha"], { picks: audiblePicks, audibleSpinIndex: first.spinIndex }).ok).toBe(true);
    expect(resolveRoster(plan, ["audible", "alpha"], { picks: audiblePicks, audibleSpinIndex: first.spinIndex, ringSpinIndex: first.spinIndex }).ok).toBe(false);

    const seasonCard = CARDS.find((item) => item.season === 1995 && fits(item, first.slot) && !usedPlayers.has(item.playerId));
    expect(seasonCard).toBeTruthy();
    const seasonPicks = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: seasonCard!.id } : pick));
    expect(resolveRoster(plan, ["set-season", "alpha"], { picks: seasonPicks, setSeason: { spinIndex: first.spinIndex, season: 1995 } }).ok).toBe(true);
    expect(resolveRoster(plan, ["audible", "alpha"], { picks: seasonPicks, setSeason: { spinIndex: first.spinIndex, season: 1995 } }).ok).toBe(false);

    const ringCard = CARDS.find((item) => item.buckets.includes("roh") && fits(item, first.slot) && !usedPlayers.has(item.playerId));
    expect(ringCard).toBeTruthy();
    const ringPicks = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: ringCard!.id } : pick));
    expect(resolveRoster(plan, ["ring", "alpha"], { picks: ringPicks, ringSpinIndex: first.spinIndex }).ok).toBe(true);
    const plain = CARDS.find((item) => !item.buckets.includes("roh") && fits(item, first.slot));
    const badRing = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: plain!.id } : pick));
    expect(resolveRoster(plan, ["ring", "alpha"], { picks: badRing, ringSpinIndex: first.spinIndex }).ok).toBe(false);

    const called = plan.positionCall[first.slot].find((id) => !usedPlayers.has(card(id).playerId)) ?? plan.positionCall[first.slot][0];
    const callPicks = actions.picks.map((pick) => (pick.spinIndex === first.spinIndex ? { ...pick, cardId: called } : pick));
    expect(resolveRoster(plan, ["position-call", "alpha"], { picks: callPicks, positionCall: { spinIndex: first.spinIndex, slot: first.slot, cardId: called } }).ok).toBe(true);

    const alpha = resolveRoster(plan, ["alpha", "audible"], { picks: actions.picks, alphaPlayerId: card(first.cardId).playerId });
    expect(alpha.ok).toBe(true);
    if (alpha.ok) expect(alpha.roster[first.slot].id).toBe(card(first.cardId).peakId);

    const jerryId = plan.jerry[first.slot]?.find((id) => !usedPlayers.has(card(id).playerId));
    expect(jerryId).toBeTruthy();
    const jerry = resolveRoster(plan, ["jerry", "audible"], { picks: actions.picks, jerry: { slot: first.slot, cardId: jerryId! } });
    expect(jerry.ok).toBe(true);
    if (jerry.ok) expect(jerry.roster[first.slot].id).toBe(jerryId);

    const spin = plan.spins.find((item) => {
      const pool = item.cardIds.map((id) => card(id));
      return pool.some((itemCard) => fits(itemCard, "WR")) && pool.some((itemCard) => fits(itemCard, "RB") && itemCard.playerId !== pool.find((candidate) => fits(candidate, "WR"))?.playerId);
    });
    expect(spin).toBeTruthy();
    const dipA = spin!.cardIds.map((id) => card(id)).find((item) => fits(item, "WR"))!;
    const dipB = spin!.cardIds.map((id) => card(id)).find((item) => fits(item, "RB") && item.playerId !== dipA.playerId)!;
    const open = new Set<SlotId>(SLOTS.map((slot) => slot.id).filter((id) => id !== "WR" && id !== "RB"));
    const dipPicks: DraftActions["picks"] = [
      { spinIndex: spin!.index, cardId: dipA.id, slot: "WR" },
      { spinIndex: spin!.index, cardId: dipB.id, slot: "RB" },
    ];
    const dipUsed = new Set([dipA.playerId, dipB.playerId]);
    for (const other of plan.spins) {
      if (!open.size) break;
      if (other.index === spin!.index) continue;
      const choice = other.cardIds.map((id) => card(id)).find((item) => !dipUsed.has(item.playerId) && SLOTS.some((slot) => open.has(slot.id) && fits(item, slot.id)));
      if (!choice) continue;
      const slot = SLOTS.find((entry) => open.has(entry.id) && fits(choice, entry.id))!;
      dipPicks.push({ spinIndex: other.index, cardId: choice.id, slot: slot.id });
      open.delete(slot.id);
      dipUsed.add(choice.playerId);
    }
    expect(dipPicks).toHaveLength(8);
    expect(resolveRoster(plan, ["double-dip", "alpha"], { picks: dipPicks }).ok).toBe(true);
    expect(resolveRoster(plan, ["audible", "alpha"], { picks: dipPicks }).ok).toBe(false);

    expect(resolveRoster(plan, ["audible", "alpha"], { picks: actions.picks, coachChallenge: true }).ok).toBe(false);
    expect(resolveRoster(plan, ["challenge", "alpha"], { picks: actions.picks, coachChallenge: true }).ok).toBe(true);
  });

  it("repeats the same record for the same roster and seed", () => {
    const { plan, actions } = playablePlan();
    const first = evaluate(plan, ["audible", "alpha"], actions);
    const second = evaluate(plan, ["audible", "alpha"], actions);
    expect(first.ok && second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(second.sim.wins).toBe(first.sim.wins);
      expect(second.sim.playoffWins).toBe(first.sim.playoffWins);
      expect(second.sim.points).toBe(scoreRun(first.sim.wins, first.sim.playoffWins, first.sim.perfect));
      expect(first.best).toBeTruthy();
    }
  });
});

describe("server leaderboard", () => {
  it("records a verified run, hides emails, and gates the admin export", async () => {
    let issued = await issueSeed({ mode: "unlimited", email: "fan@howboutwow.com", wildcards: ["audible", "alpha"] });
    let plan = issued.body.plan as RunPlan;
    let actions = issued.status === 200 ? greedy(plan) : null;
    for (let attempt = 0; attempt < 8 && !actions; attempt += 1) {
      issued = await issueSeed({ mode: "unlimited", email: "fan@howboutwow.com", wildcards: ["audible", "alpha"] });
      plan = issued.body.plan as RunPlan;
      actions = issued.status === 200 ? greedy(plan) : null;
    }
    expect(issued.status).toBe(200);
    expect(actions).toBeTruthy();
    const signature = issued.body.signature as string;
    const seed = issued.body.seed as string;
    const submitted = await submitRun({
      seed,
      signature,
      mode: "unlimited",
      wildcards: ["audible", "alpha"],
      email: "fan@howboutwow.com",
      displayName: "@FanHandle",
      actions: actions!,
    });
    expect(submitted.status).toBe(200);
    if ("error" in submitted.body) throw new Error(String(submitted.body.error));
    expect(submitted.body.saved).toBe(true);
    expect(submitted.body.duplicate).toBe(false);
    const board = await publicBoard("current");
    expect(JSON.stringify(board)).not.toContain("fan@howboutwow.com");
    expect(board.rows[0]?.displayName).toBe("@FanHandle");
    expect(board.rows[0]?.points).toBeGreaterThan(0);

    const locked = await adminExport(null, "current");
    expect(locked.status).toBe(503);
    process.env.HOWBOUT20_ADMIN_SECRET = "merch-week";
    const denied = await adminExport("nope", "current");
    expect(denied.status).toBe(401);
    const exported = await adminExport("merch-week", "current");
    expect(exported.status).toBe(200);
    expect(JSON.stringify(exported.body)).toContain("fan@howboutwow.com");

    const again = await submitRun({
      seed,
      signature,
      mode: "unlimited",
      wildcards: ["audible", "alpha"],
      email: "fan@howboutwow.com",
      displayName: "@FanHandle",
      actions: actions!,
    });
    expect(again.body && "duplicate" in again.body && again.body.duplicate).toBe(true);
  });
});

describe("chicago week", () => {
  it("buckets Monday through Sunday in America/Chicago", () => {
    expect(weekKey(new Date("2026-12-13T18:00:00Z"))).toBe("2026-12-07");
    expect(weekKey(new Date("2026-12-14T05:30:00Z"))).toBe("2026-12-07");
    expect(weekKey(new Date("2026-12-14T06:30:00Z"))).toBe("2026-12-14");
    expect(chicagoDate(new Date("2026-12-13T18:00:00Z"))).toBe("2026-12-13");
  });
});

describe("simulation shape", () => {
  it("keeps random-greedy results in a chaseable band", () => {
    const wins: number[] = [];
    let perfects = 0;
    for (let index = 0; index < 80; index += 1) {
      const plan = derivePlan(`band-${index}`, "unlimited");
      const actions = greedy(plan, ["audible", "challenge"]);
      if (!actions) continue;
      const graded = resolveRoster(plan, ["audible", "challenge"], actions);
      if (!graded.ok) continue;
      const sim = simulate(plan.seed, graded.roster, plan.slateId, plan.bossIds, false);
      wins.push(sim.wins);
      if (sim.perfect) perfects += 1;
    }
    wins.sort((a, b) => a - b);
    const median = wins[Math.floor(wins.length / 2)] ?? 0;
    expect(wins.length).toBeGreaterThan(50);
    expect(median).toBeGreaterThanOrEqual(6);
    expect(median).toBeLessThanOrEqual(15);
    expect(perfects / wins.length).toBeLessThan(0.2);
  });
});
