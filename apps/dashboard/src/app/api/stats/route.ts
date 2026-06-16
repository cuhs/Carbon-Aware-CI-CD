import { NextResponse } from "next/server";
import { getDashboardStats } from "@greenci/mongodb";
import { getOrgContext } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const { orgId } = await getOrgContext();
  return NextResponse.json(await getDashboardStats(orgId));
}
