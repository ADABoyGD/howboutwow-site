import { adminExport } from "@/lib/howbout20/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const result = await adminExport(request.headers.get("x-howbout20-admin-secret"), url.searchParams.get("week") ?? "current");
  return Response.json(result.body, { status: result.status });
}
