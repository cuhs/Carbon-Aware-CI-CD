import { NextResponse } from "next/server";
import { getGlobalSavings } from "@greenci/mongodb";

export const dynamic = "force-dynamic";

export async function GET() {
  const totalCarbonSavedKg = await getGlobalSavings().catch(() => 0);
  return NextResponse.json({ totalCarbonSavedKg });
}
