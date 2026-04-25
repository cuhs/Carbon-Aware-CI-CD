import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { getDashboardStats, getGlobalSavings } from "@greenci/mongodb";
import { estimateCarbonSaving, getRankedRegions } from "@greenci/snowflake";
import { handleGitHubWebhook } from "./handlers/pr-webhook.js";
import { handleMcpRequest } from "./mcp/index.js";
import { startCarbonIngestWorker } from "./workers/carbon-ingest.js";

const app = express();
const port = Number(process.env.PORT ?? 3001);

app.use(cors());
app.use(helmet());

app.post("/webhook/github", express.raw({ type: "application/json" }), handleGitHubWebhook);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "greenci-mcp-server" });
});

app.get("/api/regions", async (req, res, next) => {
  try {
    const provider = req.query.provider === "gcp" ? "gcp" : "aws";
    res.json(await getRankedRegions(provider));
  } catch (error) {
    next(error);
  }
});

app.post("/api/estimate", async (req, res, next) => {
  try {
    const { chosenRegion = "us-west-2", defaultRegion = "us-east-1", estimatedComputeMinutes = 5 } = req.body;
    res.json(await estimateCarbonSaving(chosenRegion, defaultRegion, Number(estimatedComputeMinutes)));
  } catch (error) {
    next(error);
  }
});

app.get("/api/stats", async (req, res, next) => {
  try {
    res.json(await getDashboardStats(String(req.query.orgId ?? "org_demo")));
  } catch (error) {
    next(error);
  }
});

app.get("/api/public/total-saved", async (_req, res, next) => {
  try {
    res.json({ totalCarbonSavedKg: await getGlobalSavings() });
  } catch (error) {
    next(error);
  }
});

app.post("/mcp", handleMcpRequest);

app.use((error: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(error);
  res.status(500).json({ error: error.message });
});

app.listen(port, () => {
  console.log(`[GreenCI] MCP server listening on :${port}`);
});

if (process.env.DISABLE_CARBON_WORKER !== "true") {
  startCarbonIngestWorker();
}
