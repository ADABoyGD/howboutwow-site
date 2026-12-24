import { submitRun } from "@/lib/howbout20/http";
import type { DraftActions, Mode } from "@/lib/howbout20/engine";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    seed?: string;
    signature?: string;
    mode?: Mode;
    wildcards?: unknown;
    email?: string;
    displayName?: string;
    recentSeasons?: number[];
    recentCardIds?: string[];
    actions?: DraftActions;
  };
  const result = await submitRun(body);
  return Response.json(result.body, { status: result.status });
}
