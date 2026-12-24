import type { Mode } from "@/lib/howbout20/engine";
import { issueSeed } from "@/lib/howbout20/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json()) as { mode?: Mode; wildcards?: unknown; email?: string; recentSeasons?: number[]; recentCardIds?: string[] };
  const result = await issueSeed(body);
  return Response.json(result.body, { status: result.status });
}
