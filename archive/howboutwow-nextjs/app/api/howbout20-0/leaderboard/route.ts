import { publicBoard } from "@/lib/howbout20/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const week = new URL(request.url).searchParams.get("week") ?? "current";
  return Response.json(await publicBoard(week));
}
