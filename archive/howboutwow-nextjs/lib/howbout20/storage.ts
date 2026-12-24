export type StoredRun = {
  id: string;
  email: string;
  displayName: string;
  weekKey: string;
  mode: string;
  points: number;
  wins: number;
  losses: number;
  playoffWins: number;
  perfect: boolean;
  seed: string;
  challenged: boolean;
  actionsKey: string;
};

export type BoardRow = {
  displayName: string;
  points: number;
  perfects: number;
  runs: number;
};

export type ExportRow = BoardRow & { email: string };

type Memory = { rows: StoredRun[] };

const globalMemory = globalThis as typeof globalThis & { __howbout20?: Memory };

function memory(): Memory {
  if (!globalMemory.__howbout20) globalMemory.__howbout20 = { rows: [] };
  return globalMemory.__howbout20;
}

export function resetStore(): void {
  globalMemory.__howbout20 = { rows: [] };
}

export function storeMode(): "memory" | "postgres" | "supabase" {
  if (process.env.DATABASE_URL) return "postgres";
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return "supabase";
  return "memory";
}

const SCHEMA = `
create table if not exists howbout20_players (
  email text primary key,
  display_name text,
  updated_at timestamptz not null default now()
);
create table if not exists howbout20_runs (
  id text primary key,
  email text not null,
  display_name text not null,
  week_key text not null,
  mode text not null,
  points integer not null,
  wins integer not null,
  losses integer not null,
  playoff_wins integer not null,
  is_perfect boolean not null,
  seed text not null,
  challenged boolean not null default false,
  actions_key text not null,
  created_at timestamptz not null default now(),
  unique (email, seed)
);
`;

function aggregate(rows: StoredRun[], includeEmail: boolean): (BoardRow | ExportRow)[] {
  const groups = new Map<string, ExportRow>();
  for (const row of rows) {
    const current = groups.get(row.email) ?? {
      email: row.email,
      displayName: row.displayName,
      points: 0,
      perfects: 0,
      runs: 0,
    };
    current.displayName = row.displayName || current.displayName;
    current.points += row.points;
    current.runs += 1;
    if (row.perfect) current.perfects += 1;
    groups.set(row.email, current);
  }
  const ranked = [...groups.values()].sort((a, b) => b.perfects - a.perfects || b.points - a.points || a.displayName.localeCompare(b.displayName));
  if (includeEmail) return ranked;
  return ranked.map(({ displayName, points, perfects, runs }) => ({ displayName, points, perfects, runs }));
}

export async function findRun(email: string, seed: string): Promise<StoredRun | null> {
  if (storeMode() === "memory") return memory().rows.find((row) => row.email === email && row.seed === seed) ?? null;
  if (storeMode() === "postgres") {
    const pool = await pg();
    const result = await pool.query("select * from howbout20_runs where email = $1 and seed = $2", [email, seed]);
    return result.rows[0] ? fromPg(result.rows[0]) : null;
  }
  const rows = await supabaseGet(`howbout20_runs?email=eq.${encodeURIComponent(email)}&seed=eq.${encodeURIComponent(seed)}&select=*`);
  return rows[0] ? fromSupabase(rows[0]) : null;
}

export async function saveRun(run: StoredRun, upgrade: boolean): Promise<{ row: StoredRun; duplicate: boolean; saved: boolean; warning?: string }> {
  try {
    if (storeMode() === "memory") {
      const rows = memory().rows;
      const index = rows.findIndex((item) => item.email === run.email && item.seed === run.seed);
      if (index >= 0) {
        if (upgrade && !rows[index].challenged && run.challenged && rows[index].actionsKey === run.actionsKey) {
          rows[index] = run;
          return { row: run, duplicate: false, saved: true };
        }
        return { row: rows[index], duplicate: true, saved: true };
      }
      rows.push(run);
      return { row: run, duplicate: false, saved: true };
    }
    if (storeMode() === "postgres") {
      const pool = await pg();
      const existing = await findRun(run.email, run.seed);
      await pool.query(
        `insert into howbout20_players (email, display_name) values ($1, $2)
         on conflict (email) do update set display_name = excluded.display_name, updated_at = now()`,
        [run.email, run.displayName],
      );
      if (!existing) {
        await pool.query(
          `insert into howbout20_runs
           (id, email, display_name, week_key, mode, points, wins, losses, playoff_wins, is_perfect, seed, challenged, actions_key)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
          [run.id, run.email, run.displayName, run.weekKey, run.mode, run.points, run.wins, run.losses, run.playoffWins, run.perfect, run.seed, run.challenged, run.actionsKey],
        );
        return { row: run, duplicate: false, saved: true };
      }
      if (upgrade && !existing.challenged && run.challenged && existing.actionsKey === run.actionsKey) {
        await pool.query(
          `update howbout20_runs set points=$1, wins=$2, losses=$3, playoff_wins=$4, is_perfect=$5, challenged=true, display_name=$6 where id=$7`,
          [run.points, run.wins, run.losses, run.playoffWins, run.perfect, run.displayName, existing.id],
        );
        return { row: { ...run, id: existing.id }, duplicate: false, saved: true };
      }
      return { row: existing, duplicate: true, saved: true };
    }
    const existing = await findRun(run.email, run.seed);
    if (!existing) {
      await supabaseInsert("howbout20_players", { email: run.email, display_name: run.displayName });
      await supabaseInsert("howbout20_runs", toSupabase(run));
      return { row: run, duplicate: false, saved: true };
    }
    if (upgrade && !existing.challenged && run.challenged && existing.actionsKey === run.actionsKey) {
      await supabasePatch(existing.id, toSupabase(run));
      return { row: run, duplicate: false, saved: true };
    }
    return { row: existing, duplicate: true, saved: true };
  } catch (error) {
    const warning = error instanceof Error ? error.message : "Leaderboard storage failed.";
    return { row: run, duplicate: false, saved: false, warning };
  }
}

export async function leaderboard(weekKey: string): Promise<BoardRow[]> {
  const rows = await runsForWeek(weekKey);
  return aggregate(rows, false) as BoardRow[];
}

export async function exportWeek(weekKey: string): Promise<ExportRow[]> {
  const rows = await runsForWeek(weekKey);
  return aggregate(rows, true) as ExportRow[];
}

async function runsForWeek(weekKey: string): Promise<StoredRun[]> {
  if (storeMode() === "memory") return memory().rows.filter((row) => row.weekKey === weekKey);
  if (storeMode() === "postgres") {
    const pool = await pg();
    const result = await pool.query("select * from howbout20_runs where week_key = $1", [weekKey]);
    return result.rows.map(fromPg);
  }
  const rows = await supabaseGet(`howbout20_runs?week_key=eq.${encodeURIComponent(weekKey)}&select=*`);
  return rows.map(fromSupabase);
}

type PgPool = { query: (text: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

let poolPromise: Promise<PgPool> | null = null;

async function pg(): Promise<PgPool> {
  if (!poolPromise) {
    poolPromise = (async () => {
      const { Pool } = await import("pg");
      const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
      await pool.query(SCHEMA);
      return pool;
    })();
  }
  return poolPromise;
}

function fromPg(row: Record<string, unknown>): StoredRun {
  return {
    id: String(row.id),
    email: String(row.email),
    displayName: String(row.display_name ?? "Anonymous"),
    weekKey: String(row.week_key),
    mode: String(row.mode),
    points: Number(row.points),
    wins: Number(row.wins),
    losses: Number(row.losses),
    playoffWins: Number(row.playoff_wins),
    perfect: Boolean(row.is_perfect),
    seed: String(row.seed),
    challenged: Boolean(row.challenged),
    actionsKey: String(row.actions_key),
  };
}

function fromSupabase(row: Record<string, unknown>): StoredRun {
  return fromPg(row);
}

function toSupabase(run: StoredRun): Record<string, unknown> {
  return {
    id: run.id,
    email: run.email,
    display_name: run.displayName,
    week_key: run.weekKey,
    mode: run.mode,
    points: run.points,
    wins: run.wins,
    losses: run.losses,
    playoff_wins: run.playoffWins,
    is_perfect: run.perfect,
    seed: run.seed,
    challenged: run.challenged,
    actions_key: run.actionsKey,
  };
}

async function supabaseGet(path: string): Promise<Record<string, unknown>[]> {
  const response = await fetch(`${process.env.SUPABASE_URL}/rest/v1/${path}`, { headers: supabaseHeaders() });
  if (!response.ok) throw new Error(`Supabase read failed (${response.status}).`);
  return (await response.json()) as Record<string, unknown>[];
}

async function supabaseInsert(table: string, body: Record<string, unknown>): Promise<void> {
  const response = await fetch(`${process.env.SUPABASE_URL}/rest/v1/${table}`, {
    method: "POST",
    headers: { ...supabaseHeaders(), Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Supabase write failed (${response.status}).`);
}

async function supabasePatch(id: string, body: Record<string, unknown>): Promise<void> {
  const response = await fetch(`${process.env.SUPABASE_URL}/rest/v1/howbout20_runs?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { ...supabaseHeaders(), Prefer: "return=minimal" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Supabase update failed (${response.status}).`);
}

function supabaseHeaders(): Record<string, string> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
}
