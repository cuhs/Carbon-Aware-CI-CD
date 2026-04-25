import { NextRequest, NextResponse } from "next/server";
import { getBuildEvents } from "@greenci/mongodb";
import { getOrgContext } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { orgId } = await getOrgContext();
  const search = request.nextUrl.searchParams;
  const page = Number(search.get("page") ?? 1);
  const limit = Number(search.get("limit") ?? 20);
  const repo = search.get("repo") ?? undefined;
  const from = search.get("from");
  const to = search.get("to");
  return NextResponse.json(
    await getBuildEvents({
      orgId,
      page,
      limit,
      repo,
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
    }),
  );
}
