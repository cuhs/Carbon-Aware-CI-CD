import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = process.env.MCP_SERVER_URL ?? "http://localhost:3001";
  const response = await fetch(`${baseUrl}/api/regions`, { cache: "no-store" });
  if (!response.ok) {
    return NextResponse.json([], { status: 502 });
  }
  return NextResponse.json(await response.json());
}
