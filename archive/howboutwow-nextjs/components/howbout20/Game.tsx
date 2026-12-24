"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CARDS,
  SEASONS,
  SLOTS,
  WILD_CARDS,
  cardById,
  fits,
  type Card,
  type SlotId,
  type WildCardId,
} from "@/lib/howbout20/data";
import {
  SLATES,
  type DraftActions,
  type DraftPick,
  type Mode,
  type RunPlan,
  type SimResult,
  dailyNumber,
} from "@/lib/howbout20/engine";

type Profile = { email: string; displayName: string };
type Phase = "gate" | "lobby" | "loadout" | "draft" | "result" | "board" | "rules";
type Graded = {
  sim: SimResult;
  roster: Record<SlotId, Card>;
  best: Record<SlotId, Card> | null;
  bestSim: SimResult | null;
  slateId: string;
  bossIds: string[];
};

const PROFILE_KEY = "howbout20-profile";
const RECENT_KEY = "howbout20-recent";
const STREAK_KEY = "howbout20-streak";

export default function Game() {
  const [phase, setPhase] = useState<Phase>("gate");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [mode, setMode] = useState<Mode>("unlimited");
  const [wildcards, setWildcards] = useState<WildCardId[]>([]);
  const [plan, setPlan] = useState<RunPlan | null>(null);
  const [signature, setSignature] = useState("");
  const [recent, setRecent] = useState<{ seasons: number[]; cards: string[] }>({ seasons: [], cards: [] });
  const [spinIndex, setSpinIndex] = useState(0);
  const [picks, setPicks] = useState<DraftPick[]>([]);
  const [audibleSpin, setAudibleSpin] = useState<number | undefined>();
  const [setSeason, setSetSeason] = useState<{ spinIndex: number; season: number } | undefined>();
  const [ringSpin, setRingSpin] = useState<number | undefined>();
  const [positionCall, setPositionCall] = useState<DraftActions["positionCall"]>();
  const [alphaPlayerId, setAlphaPlayerId] = useState<string | undefined>();
  const [jerry, setJerry] = useState<DraftActions["jerry"]>();
  const [doubleLeft, setDoubleLeft] = useState(0);
  const [seasonChoice, setSeasonChoice] = useState(1995);
  const [callSlot, setCallSlot] = useState<SlotId | "">("");
  const [showAlpha, setShowAlpha] = useState(false);
  const [showJerry, setShowJerry] = useState(false);
  const [spinning, setSpinning] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [graded, setGraded] = useState<Graded | null>(null);
  const [savedNote, setSavedNote] = useState("");
  const [board, setBoard] = useState<{ displayName: string; points: number; perfects: number; runs: number }[]>([]);
  const [week, setWeek] = useState("");
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    const stored = localStorage.getItem(PROFILE_KEY);
    const recentStored = localStorage.getItem(RECENT_KEY);
    const streakStored = localStorage.getItem(STREAK_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Profile;
      setProfile(parsed);
      setEmail(parsed.email);
      setDisplayName(parsed.displayName);
      setPhase("lobby");
    }
    if (recentStored) setRecent(JSON.parse(recentStored));
    if (streakStored) setStreak(Number(JSON.parse(streakStored).count) || 0);
  }, []);

  const owned = new Set(wildcards);
  const openSlots = SLOTS.map((slot) => slot.id).filter((id) => !picks.some((pick) => pick.slot === id));
  const usedPlayers = new Set(picks.map((pick) => cardById(pick.cardId)?.playerId).filter(Boolean) as string[]);

  const currentPool = useMemo(() => {
    if (!plan) return [] as Card[];
    const spin = plan.spins[spinIndex];
    if (!spin) return [];
    let ids = spin.cardIds;
    if (audibleSpin === spinIndex) ids = spin.respin.cardIds;
    else if (ringSpin === spinIndex) ids = CARDS.filter((item) => item.buckets.includes("roh")).map((item) => item.id);
    else if (setSeason?.spinIndex === spinIndex) ids = CARDS.filter((item) => item.season === setSeason.season).map((item) => item.id);
    else if (positionCall?.spinIndex === spinIndex) ids = plan.positionCall[positionCall.slot] ?? [];
    return ids.map((id) => cardById(id)).filter((item): item is Card => Boolean(item));
  }, [plan, spinIndex, audibleSpin, ringSpin, setSeason, positionCall]);

  function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    const next = { email: email.trim().toLowerCase(), displayName: displayName.trim() };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email)) {
      setError("Enter a real email address.");
      return;
    }
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    setProfile(next);
    setError("");
    setPhase("lobby");
  }

  function toggleWild(id: WildCardId) {
    setWildcards((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 2) return current;
      return [...current, id];
    });
  }

  async function startRun(nextMode: Mode) {
    if (!profile || wildcards.length !== 2) return;
    setBusy(true);
    setError("");
    setMode(nextMode);
    const response = await fetch("/api/howbout20-0/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: nextMode, wildcards, email: profile.email, recentSeasons: recent.seasons, recentCardIds: recent.cards }),
    });
    const body = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(body.error ?? "The run could not start.");
      return;
    }
    setPlan(body.plan);
    setSignature(body.signature);
    setSpinIndex(0);
    setPicks([]);
    setAudibleSpin(undefined);
    setSetSeason(undefined);
    setRingSpin(undefined);
    setPositionCall(undefined);
    setAlphaPlayerId(undefined);
    setJerry(undefined);
    setDoubleLeft(0);
    setShowAlpha(false);
    setShowJerry(false);
    setSpinning(true);
    setGraded(null);
    setPhase("draft");
  }

  function reelChanged(index: number) {
    return audibleSpin === index || ringSpin === index || setSeason?.spinIndex === index || positionCall?.spinIndex === index;
  }

  function take(card: Card, slot: SlotId) {
    if (!plan || usedPlayers.has(card.playerId) || !fits(card, slot) || !openSlots.includes(slot)) return;
    const nextPicks = [...picks, { spinIndex, cardId: card.id, slot }];
    setPicks(nextPicks);
    const staying = doubleLeft > 0 && owned.has("double-dip");
    if (staying) setDoubleLeft(0);
    if (nextPicks.length >= 8) {
      if (owned.has("jerry") && !jerry) setShowJerry(true);
      else if (owned.has("alpha") && !alphaPlayerId) setShowAlpha(true);
      else void finish(nextPicks);
      return;
    }
    if (!staying) {
      setSpinIndex((value) => Math.min(plan.spins.length - 1, value + 1));
      setSpinning(true);
      setCallSlot("");
    }
  }

  function passReel() {
    if (!plan) return;
    if (spinIndex >= plan.spins.length - 1) return;
    setSpinIndex((value) => value + 1);
    setSpinning(true);
  }

  async function finish(finalPicks = picks, extra: Partial<DraftActions> = {}) {
    if (!plan || !profile) return;
    setBusy(true);
    setError("");
    const actions: DraftActions = {
      picks: finalPicks,
      audibleSpinIndex: audibleSpin,
      setSeason,
      ringSpinIndex: ringSpin,
      positionCall,
      alphaPlayerId: extra.alphaPlayerId ?? alphaPlayerId,
      jerry: extra.jerry ?? jerry,
      coachChallenge: extra.coachChallenge,
    };
    const response = await fetch("/api/howbout20-0/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        seed: plan.seed,
        signature,
        mode,
        wildcards,
        email: profile.email,
        displayName: profile.displayName,
        recentSeasons: recent.seasons,
        recentCardIds: recent.cards,
        actions,
      }),
    });
    const body = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(body.error ?? "The server rejected the roster.");
      return;
    }
    if (body.graded) setGraded(body.graded);
    setSavedNote(body.duplicate ? "This seed was already on the board. The first result stands." : body.warning ? `Verified, but the leaderboard did not record this run. ${body.warning}` : "Recorded on the weekly board.");
    const seasons = plan.spins.map((spin) => spin.season).filter((season): season is number => Boolean(season));
    const cards = finalPicks.map((pick) => pick.cardId);
    const nextRecent = { seasons: [...seasons, ...recent.seasons].slice(0, 16), cards: [...cards, ...recent.cards].slice(0, 30) };
    localStorage.setItem(RECENT_KEY, JSON.stringify(nextRecent));
    setRecent(nextRecent);
    if (mode === "daily" && !body.duplicate) {
      const today = body.weekKey ? new Date().toISOString().slice(0, 10) : "";
      const stored = JSON.parse(localStorage.getItem(STREAK_KEY) || "{}") as { date?: string; count?: number };
      const date = (body.graded?.slateId && localStorage.getItem("howbout20-daily-date")) || today;
      const count = stored.date && daysBetween(stored.date, date) === 1 ? (stored.count ?? 0) + 1 : 1;
      const dailyDate = chicagoToday();
      localStorage.setItem(STREAK_KEY, JSON.stringify({ date: dailyDate, count: stored.date === dailyDate ? stored.count : count }));
      localStorage.setItem("howbout20-daily-date", dailyDate);
      setStreak(stored.date === dailyDate ? stored.count ?? count : count);
    }
    setPhase("result");
  }

  async function loadBoard() {
    const response = await fetch("/api/howbout20-0/leaderboard");
    const body = await response.json();
    setBoard(body.rows ?? []);
    setWeek(body.weekKey ?? "");
    setPhase("board");
  }

  async function share() {
    if (!graded) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#0e1a2c";
    ctx.fillRect(0, 0, 1080, 1350);
    ctx.fillStyle = "#003594";
    ctx.fillRect(0, 0, 1080, 220);
    ctx.fillStyle = "#d4b46a";
    ctx.font = "600 28px Oswald, sans-serif";
    ctx.fillText("HOWBOUT20-0", 64, 70);
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 92px Oswald, sans-serif";
    ctx.fillText(`${graded.sim.wins}-${graded.sim.losses}`, 64, 170);
    ctx.font = "600 36px Oswald, sans-serif";
    ctx.fillText(graded.sim.tier, 430, 160);
    ctx.font = "28px Source Sans 3, sans-serif";
    SLOTS.forEach((slot, index) => {
      const item = graded.roster[slot.id];
      ctx.fillStyle = "#c5ced6";
      ctx.fillText(slot.label, 64, 300 + index * 92);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(`${item.season} ${item.name}`, 280, 300 + index * 92);
    });
    ctx.fillStyle = "#c5ced6";
    ctx.font = "24px Source Sans 3, sans-serif";
    ctx.fillText(graded.sim.note.slice(0, 90), 64, 1120);
    ctx.fillText(`Weak link: ${graded.sim.weakestName}`, 64, 1170);
    ctx.fillText("howboutwow.com", 64, 1280);
    const text = shareText(graded);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return;
    const file = new File([blob], "howbout20-0.png", { type: "image/png" });
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text, title: "howbout20-0" });
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "howbout20-0.png";
    link.click();
    await navigator.clipboard?.writeText(text);
  }

  const slate = SLATES.find((item) => item.id === plan?.slateId);

  return (
    <main className="game">
      <div className="game-top">
        <div>
          <p className="kicker">Cowboys only</p>
          <h1>HOWBOUT20-0</h1>
        </div>
        <div className="chip-row">
          <button className="ghost" type="button" onClick={() => setPhase(profile ? "lobby" : "gate")}>Play</button>
          <button className="ghost" type="button" onClick={() => void loadBoard()}>Board</button>
          <button className="ghost" type="button" onClick={() => setPhase("rules")}>Rules</button>
        </div>
      </div>
      {error ? <p className="error">{error}</p> : null}

      {phase === "gate" ? (
        <form className="stack panel" onSubmit={saveProfile}>
          <h2>Email gate</h2>
          <p className="meta">An email keeps your weekly points honest. A display name or X handle is what the public board shows.</p>
          <label className="field">Email<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required autoComplete="email" /></label>
          <label className="field">Display name or X handle<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={24} placeholder="@handle" /></label>
          <button className="primary" type="submit">Save and play</button>
        </form>
      ) : null}

      {phase === "lobby" && profile ? (
        <section className="stack">
          <p className="meta">Playing as {profile.displayName || profile.email}. Daily streak: {streak}.</p>
          <div className="mode-row">
            <button className="choice" type="button" onClick={() => { setMode("unlimited"); setPhase("loadout"); }}>Unlimited</button>
            <button className="choice" type="button" onClick={() => { setMode("daily"); setPhase("loadout"); }}>Daily challenge</button>
          </div>
          <button className="ghost" type="button" onClick={() => { localStorage.removeItem(PROFILE_KEY); setProfile(null); setPhase("gate"); }}>Use a different email</button>
        </section>
      ) : null}

      {phase === "loadout" ? (
        <section className="stack">
          <h2>Pick 2 Wild Cards</h2>
          <p className="meta">{mode === "daily" ? `Shared daily ${dailyNumber(chicagoToday())}, America/Chicago.` : "Fresh spins. No play cap."}</p>
          <div className="wild-grid">
            {WILD_CARDS.map((card) => (
              <button key={card.id} className={wildcards.includes(card.id) ? "choice selected" : "choice"} type="button" onClick={() => toggleWild(card.id)}>
                <strong>{card.name}</strong>
                <div className="meta">{card.detail}</div>
              </button>
            ))}
          </div>
          <button className="primary" type="button" disabled={wildcards.length !== 2 || busy} onClick={() => void startRun(mode)}>
            {busy ? "Shuffling the reel" : "Start the draft"}
          </button>
        </section>
      ) : null}

      {phase === "draft" && plan ? (
        <section className="board">
          <div className="stack">
            <button className={spinning ? "banner spin" : "banner"} type="button" onClick={() => setSpinning(false)}>
              <div className="tier">Spin {spinIndex + 1} of {plan.spins.length} · {slate?.name}</div>
              <h2>{poolLabel(plan, spinIndex, { audibleSpin, ringSpin, setSeason, positionCall })}</h2>
              <p className="meta">{slate?.blurb} Tap to skip the reel.</p>
            </button>
            <div className="player-list">
              {currentPool.filter((item) => !usedPlayers.has(item.playerId) && item.slots.some((slot) => openSlots.includes(slot))).map((item) => (
                <div key={item.id} className="player">
                  <strong>{item.season} {item.name}</strong>
                  <span className="tier">{item.tier} · {item.rating}</span>
                  <span className="meta">{item.statLine}</span>
                  <div className="chip-row">
                    {SLOTS.filter((slot) => openSlots.includes(slot.id) && fits(item, slot.id)).map((slot) => (
                      <button key={slot.id} className="chip" type="button" onClick={() => take(item, slot.id)}>{slot.label}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="dock chip-row">
              {owned.has("audible") ? <button className="chip" type="button" disabled={audibleSpin !== undefined || reelChanged(spinIndex)} onClick={() => { setAudibleSpin(spinIndex); setSpinning(true); }}>Audible</button> : null}
              {owned.has("ring") ? <button className="chip" type="button" disabled={ringSpin !== undefined || reelChanged(spinIndex)} onClick={() => setRingSpin(spinIndex)}>Ring of Honor</button> : null}
              {owned.has("set-season") ? (
                <>
                  <select className="year-select" value={seasonChoice} onChange={(event) => setSeasonChoice(Number(event.target.value))}>
                    {SEASONS.map((season) => <option key={season} value={season}>{season}</option>)}
                  </select>
                  <button className="chip" type="button" disabled={Boolean(setSeason) || reelChanged(spinIndex)} onClick={() => setSetSeason({ spinIndex, season: seasonChoice })}>Set the Season</button>
                </>
              ) : null}
              {owned.has("position-call") && !positionCall ? (
                <>
                  <select className="year-select" value={callSlot} onChange={(event) => setCallSlot(event.target.value as SlotId)}>
                    <option value="">Call a slot</option>
                    {SLOTS.filter((slot) => openSlots.includes(slot.id)).map((slot) => <option key={slot.id} value={slot.id}>{slot.label}</option>)}
                  </select>
                  <button className="chip" type="button" disabled={!callSlot || reelChanged(spinIndex)} onClick={() => callSlot && setPositionCall({ spinIndex, slot: callSlot, cardId: plan.positionCall[callSlot][0] })}>Position Call</button>
                </>
              ) : null}
              {owned.has("double-dip") ? <button className="chip" type="button" disabled={doubleLeft > 0 || picks.filter((pick) => pick.spinIndex === spinIndex).length > 0} onClick={() => setDoubleLeft(1)}>Double Dip</button> : null}
              {owned.has("alpha") && picks.length > 0 && !alphaPlayerId ? <button className="chip" type="button" onClick={() => setShowAlpha(true)}>Alpha Season</button> : null}
              <button className="ghost" type="button" onClick={passReel}>Pass this reel</button>
            </div>
            {showAlpha ? (
              <div className="panel stack">
                <h3>Alpha Season</h3>
                {picks.map((pick) => {
                  const item = cardById(pick.cardId);
                  const peak = item ? cardById(item.peakId) : undefined;
                  if (!item || !peak) return null;
                  return <button key={pick.cardId} className="choice" type="button" onClick={() => { setAlphaPlayerId(item.playerId); setShowAlpha(false); if (picks.length >= 8) void finish(picks, { alphaPlayerId: item.playerId }); }}>{item.name} to {peak.season} {peak.name} ({peak.rating})</button>;
                })}
              </div>
            ) : null}
            {showJerry && plan ? (
              <div className="panel stack">
                <h3>Jerry Pick</h3>
                {SLOTS.filter((slot) => picks.some((pick) => pick.slot === slot.id)).map((slot) => (
                  <div key={slot.id}>
                    <strong>{slot.label}</strong>
                    <div className="chip-row">
                      {(plan.jerry[slot.id] ?? []).map((id) => {
                        const item = cardById(id);
                        if (!item) return null;
                        return <button key={id} className="chip" type="button" onClick={() => { setJerry({ slot: slot.id, cardId: id }); setShowJerry(false); if (owned.has("alpha") && !alphaPlayerId) setShowAlpha(true); else void finish(picks, { jerry: { slot: slot.id, cardId: id } }); }}>{item.season} {item.name}</button>;
                      })}
                    </div>
                  </div>
                ))}
                <button className="ghost" type="button" onClick={() => { setShowJerry(false); if (owned.has("alpha") && !alphaPlayerId) setShowAlpha(true); else void finish(picks); }}>Skip Jerry Pick</button>
              </div>
            ) : null}
          </div>
          <div className="slot-grid">
            {SLOTS.map((slot) => {
              const pick = picks.find((item) => item.slot === slot.id);
              const item = pick ? cardById(pick.cardId) : undefined;
              return (
                <div key={slot.id} className={openSlots.includes(slot.id) ? "slot ready" : "slot"}>
                  <span className="tier">{slot.label}</span>
                  <strong>{item ? `${item.season} ${item.name}` : "Open"}</strong>
                  <span className="meta">{item ? item.statLine : slot.hint}</span>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {phase === "result" && graded ? (
        <section className="stack">
          <p className="record">{graded.sim.wins}-{graded.sim.losses}</p>
          <h2>{graded.sim.tier}</h2>
          <p className="note">{graded.sim.note}</p>
          {graded.sim.nearMiss ? <p>{graded.sim.nearMiss}</p> : null}
          <p>Playoff path: {graded.sim.bosses.length ? `${graded.sim.bosses.map((boss) => `${boss.win ? "Beat" : "Lost to"} the ${boss.name}${boss.rematch ? " (rematch)" : ""}`).join(". ")}.` : "Missed the gauntlet."}</p>
          <p>Weakest link: {graded.sim.weakestName} at {graded.sim.weakestSlot}.</p>
          <p>Points: {graded.sim.points}. {graded.sim.synergyNames.length ? `Chemistry: ${graded.sim.synergyNames.join(", ")}.` : "No chemistry bonus."}</p>
          {graded.bestSim ? <p>Best possible from these spins: {graded.bestSim.wins}-{graded.bestSim.losses}, {graded.bestSim.tier}.{bestGap(graded)}</p> : null}
          <p className={savedNote.startsWith("Verified") ? "error" : "ok"}>{savedNote}</p>
          <div className="chip-row">
            <button className="primary" type="button" onClick={() => void share()}>Share result</button>
            {owned.has("challenge") && graded.sim.bosses.some((boss) => !boss.win && !boss.rematch) ? (
              <button className="chip" type="button" disabled={busy} onClick={() => void finish(picks, { coachChallenge: true, jerry, alphaPlayerId })}>Coach&apos;s Challenge</button>
            ) : null}
            <button className="ghost" type="button" onClick={() => setPhase("loadout")}>Run it back</button>
          </div>
          <div className="slot-grid">
            {SLOTS.map((slot) => {
              const item = graded.roster[slot.id];
              const best = graded.best?.[slot.id];
              return <div key={slot.id} className="slot"><span className="tier">{slot.label}</span><strong>{item.season} {item.name}</strong><span className="meta">{item.statLine}{best && best.id !== item.id ? ` Best: ${best.season} ${best.name}` : ""}</span></div>;
            })}
          </div>
        </section>
      ) : null}

      {phase === "board" ? (
        <section className="stack">
          <h2>Weekly board</h2>
          <p className="meta">Week of {week}, Monday to Sunday, America/Chicago. Names and handles only.</p>
          <table>
            <thead><tr><th>Name</th><th>20-0</th><th>Points</th><th>Runs</th></tr></thead>
            <tbody>
              {board.length ? board.map((row) => (
                <tr key={row.displayName + row.points}><td>{row.displayName}</td><td>{row.perfects}</td><td>{row.points}</td><td>{row.runs}</td></tr>
              )) : <tr><td colSpan={4}>No verified runs yet this week.</td></tr>}
            </tbody>
          </table>
        </section>
      ) : null}

      {phase === "rules" ? (
        <section className="rules stack panel">
          <h2>Rules</h2>
          <p>Eight slots: QB, RB, WR, WR/TE, OL Anchor, Front 7, Secondary, Head Coach. Six season spins and two Cowboys bucket spins. One pick per spin unless you brought Double Dip.</p>
          <p>Before the run, pick 2 Wild Cards. Each can be used once. 20-0 means 17-0 and three playoff wins against a heartbreak boss. 10 wins gets you into the gauntlet.</p>
          <p>Unlimited runs are free. The daily uses one shared seed for the America/Chicago date. Points and 20-0 wins are checked on the server. The public board never shows emails.</p>
          <p>Unofficial fan game. Not affiliated with the Dallas Cowboys or the NFL.</p>
        </section>
      ) : null}
    </main>
  );
}

function poolLabel(plan: RunPlan, index: number, state: { audibleSpin?: number; ringSpin?: number; setSeason?: { spinIndex: number; season: number }; positionCall?: DraftActions["positionCall"] }) {
  const spin = plan.spins[index];
  if (state.positionCall?.spinIndex === index) return `Position Call: ${state.positionCall.slot}`;
  if (state.ringSpin === index) return "Ring of Honor";
  if (state.setSeason?.spinIndex === index) return `Set the Season: ${state.setSeason.season}`;
  if (state.audibleSpin === index) return `Audible: ${spin.respin.label}`;
  return spin.label;
}

function bestGap(graded: Graded) {
  if (!graded.best) return "";
  const diffs = SLOTS.filter((slot) => graded.best?.[slot.id]?.id !== graded.roster[slot.id].id).map((slot) => slot.label);
  return diffs.length ? ` Different slots: ${diffs.join(", ")}.` : " You matched the best board.";
}

function shareText(graded: Graded) {
  const boss = graded.sim.bosses[graded.sim.bosses.length - 1];
  const ending = graded.sim.perfect ? "I went 20-0." : boss && !boss.win ? `I went ${graded.sim.wins}-${graded.sim.losses} and lost the ${boss.round} to the ${boss.name}.` : `I went ${graded.sim.wins}-${graded.sim.losses}.`;
  return `${ending} Can you go 20-0? howboutwow.com`;
}

function chicagoToday() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

function daysBetween(from: string, to: string) {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
}
