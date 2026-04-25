import { estimateCarbonSaving, getRankedRegions } from "@greenci/snowflake";
import type { RankedRegion } from "@greenci/types";

export function chooseBestRegion(regions: RankedRegion[], preferUS = true): RankedRegion {
  const candidates = preferUS ? regions.filter((region) => region.regionId.startsWith("us-")) : regions;
  const chosen = candidates[0] ?? regions[0];
  if (!chosen) {
    throw new Error("No carbon rankings available");
  }
  return chosen;
}

export async function routeBuild(provider: "aws" | "gcp", estimatedMinutes: number) {
  const rankings = await getRankedRegions(provider);
  const chosen = chooseBestRegion(rankings, true);
  if (!chosen) {
    throw new Error("No carbon rankings available");
  }
  const defaultRegion = provider === "gcp" ? "us-east1" : "us-east-1";
  const saving = await estimateCarbonSaving(chosen.regionId, defaultRegion, estimatedMinutes, provider);
  return { rankings, chosen, defaultRegion, saving };
}

export function formatRoutingComment({
  chosenRegion,
  chosenCarbon,
  defaultRegion,
  defaultCarbon,
  carbonSavedKg,
  milesSavedEquiv,
  rankings,
}: {
  chosenRegion: string;
  chosenCarbon: number;
  defaultRegion: string;
  defaultCarbon: number;
  carbonSavedKg: number;
  milesSavedEquiv: number;
  rankings: RankedRegion[];
}): string {
  const rows = rankings
    .map(
      (region) =>
        `| ${region.rank} | ${region.regionId} | ${region.carbonIntensity} | ${region.zoneId} |`,
    )
    .join("\n");

  return `## 🌿 GreenCI Carbon Router

| | Region | Carbon Intensity |
|---|---|---|
| ✅ **Routed to** | ${chosenRegion} | **${chosenCarbon} gCO₂/kWh** |
| ❌ Default would be | ${defaultRegion} | ${defaultCarbon} gCO₂/kWh |

**Estimated saving for this build: ${carbonSavedKg.toFixed(2)} kg CO₂** — equivalent to driving ~${milesSavedEquiv.toFixed(1)} miles.

<details>
<summary>Full region rankings right now</summary>

| Rank | Region | Carbon (gCO₂/kWh) | Grid |
|---|---|---|---|
${rows}

</details>

---
*Powered by [GreenCI](https://greenci.dev) × Electricity Maps × Snowflake*`;
}
