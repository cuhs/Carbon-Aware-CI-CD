import type { Request, Response } from "express";
import { getOrgStats } from "@greenci/mongodb";
import { estimateCarbonSaving, getRankedRegions } from "@greenci/snowflake";
import { formatRoutingComment, routeBuild } from "../services/router.js";

interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

function success(id: JsonRpcRequest["id"], result: unknown) {
  return { jsonrpc: "2.0", id, result };
}

function failure(id: JsonRpcRequest["id"], code: number, message: string) {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

const tools = [
  {
    name: "get_carbon_rankings",
    description: "Returns current carbon intensity rankings for all cloud regions",
    inputSchema: {
      type: "object",
      properties: { provider: { enum: ["aws", "gcp"] } },
      required: ["provider"],
    },
  },
  {
    name: "route_build",
    description: "Given a PR URL and estimated compute minutes, returns the optimal region",
    inputSchema: {
      type: "object",
      properties: {
        prUrl: { type: "string" },
        estimatedMinutes: { type: "number" },
        provider: { enum: ["aws", "gcp"] },
      },
      required: ["prUrl", "estimatedMinutes", "provider"],
    },
  },
  {
    name: "get_org_stats",
    description: "Returns cumulative carbon savings for an org",
    inputSchema: {
      type: "object",
      properties: { orgId: { type: "string" } },
      required: ["orgId"],
    },
  },
];

async function callTool(name: string, args: Record<string, unknown>) {
  if (name === "get_carbon_rankings") {
    return getRankedRegions(args.provider === "gcp" ? "gcp" : "aws");
  }
  if (name === "route_build") {
    const provider = args.provider === "gcp" ? "gcp" : "aws";
    const estimatedMinutes =
      typeof args.estimatedMinutes === "number" ? args.estimatedMinutes : 5;
    const { rankings, chosen, defaultRegion, saving } = await routeBuild(provider, estimatedMinutes);
    const defaultCarbon = rankings.find((region) => region.regionId === defaultRegion)?.carbonIntensity ?? saving.defaultIntensity;
    return {
      chosenRegion: chosen.regionId,
      carbonSavedKg: saving.carbonSavedKg,
      milesSavedEquiv: saving.milesSavedEquiv,
      comment: formatRoutingComment({
        chosenRegion: chosen.regionId,
        chosenCarbon: chosen.carbonIntensity,
        defaultRegion,
        defaultCarbon,
        carbonSavedKg: saving.carbonSavedKg,
        milesSavedEquiv: saving.milesSavedEquiv,
        rankings,
      }),
    };
  }
  if (name === "get_org_stats") {
    return getOrgStats(String(args.orgId ?? "org_demo"));
  }
  throw new Error(`Unknown tool: ${name}`);
}

export async function handleMcpRequest(req: Request, res: Response): Promise<void> {
  const rpc = req.body as JsonRpcRequest;
  try {
    if (rpc.method === "initialize") {
      res.json(
        success(rpc.id, {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "greenci", version: "0.1.0" },
        }),
      );
      return;
    }
    if (rpc.method === "tools/list") {
      res.json(success(rpc.id, { tools }));
      return;
    }
    if (rpc.method === "tools/call") {
      const params = rpc.params ?? {};
      const name = String(params.name ?? "");
      const args = (params.arguments ?? {}) as Record<string, unknown>;
      const result = await callTool(name, args);
      res.json(success(rpc.id, { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] }));
      return;
    }
    res.json(failure(rpc.id, -32601, "Method not found"));
  } catch (error) {
    res.json(failure(rpc.id, -32000, error instanceof Error ? error.message : "Unknown error"));
  }
}
