import type { CarbonSaving, RankedRegion } from "@greenci/types";
import { execute, hasSnowflakeConfig, logMockFallback } from "./client.js";
import { getMockCarbonData, REGION_ZONE_ROWS, ZONE_NAMES } from "./constants.js";

interface RankedRegionRow {
  PROVIDER: string;
  REGION_ID: string;
  REGION_NAME: string;
  ZONE_ID: string;
  CARBON_INTENSITY: number;
  FOSSIL_FUEL_PERCENTAGE: number | null;
  RENEWABLE_PERCENTAGE: number | null;
}

function mockRankedRegions(provider: "aws" | "gcp" = "aws"): RankedRegion[] {
  return REGION_ZONE_ROWS.filter((row) => row[0] === provider)
    .map(([regionProvider, regionId, regionName, zoneId]) => ({
      provider: regionProvider,
      regionId,
      regionName,
      zoneId,
      carbonIntensity: getMockCarbonData(zoneId),
      fossilFuelPercentage: null,
      renewablePercentage: null,
      rank: 0,
    }))
    .sort((a, b) => a.carbonIntensity - b.carbonIntensity)
    .map((region, index) => ({ ...region, rank: index + 1 }));
}

function normalizeRow(row: RankedRegionRow, index: number): RankedRegion {
  return {
    provider: row.PROVIDER as "aws" | "gcp",
    regionId: row.REGION_ID,
    regionName: row.REGION_NAME,
    zoneId: row.ZONE_ID,
    carbonIntensity: Number(row.CARBON_INTENSITY),
    fossilFuelPercentage:
      row.FOSSIL_FUEL_PERCENTAGE === null ? null : Number(row.FOSSIL_FUEL_PERCENTAGE),
    renewablePercentage:
      row.RENEWABLE_PERCENTAGE === null ? null : Number(row.RENEWABLE_PERCENTAGE),
    rank: index + 1,
  };
}

export async function getRankedRegions(provider: "aws" | "gcp" = "aws"): Promise<RankedRegion[]> {
  if (!hasSnowflakeConfig()) {
    logMockFallback("Snowflake credentials are not configured");
    return mockRankedRegions(provider);
  }

  try {
    const rows = await execute<RankedRegionRow>(
      `WITH latest AS (
         SELECT zone_id, zone_name, carbon_intensity_gco2_kwh, fossil_fuel_percentage, renewable_percentage,
                ROW_NUMBER() OVER (PARTITION BY zone_id ORDER BY fetched_at DESC) AS rn
         FROM GREENCI.PUBLIC.CARBON_INTENSITY
       )
       SELECT map.provider, map.region_id, map.region_name, map.zone_id,
              latest.carbon_intensity_gco2_kwh AS carbon_intensity,
              latest.fossil_fuel_percentage,
              latest.renewable_percentage
       FROM GREENCI.PUBLIC.REGION_ZONE_MAP map
       JOIN latest ON latest.zone_id = map.zone_id AND latest.rn = 1
       WHERE map.provider = ?
       ORDER BY latest.carbon_intensity_gco2_kwh ASC`,
      [provider],
    );

    if (rows.length === 0) {
      logMockFallback("Snowflake returned no current carbon rows");
      return mockRankedRegions(provider);
    }

    return rows.map(normalizeRow);
  } catch (error) {
    logMockFallback(error instanceof Error ? error.message : "Snowflake query failed");
    return mockRankedRegions(provider);
  }
}

export async function getRegionCarbon(provider: string, regionId: string): Promise<number> {
  const ranked = await getRankedRegions(provider === "gcp" ? "gcp" : "aws");
  const region = ranked.find((candidate) => candidate.regionId === regionId);
  if (!region) {
    throw new Error(`Unknown region ${provider}/${regionId}`);
  }
  return region.carbonIntensity;
}

export async function estimateCarbonSaving(
  chosenRegion: string,
  defaultRegion: string,
  estimatedComputeMinutes: number,
  provider: "aws" | "gcp" = "aws",
): Promise<CarbonSaving> {
  const chosenIntensity = await getRegionCarbon(provider, chosenRegion);
  const defaultIntensity = await getRegionCarbon(provider, defaultRegion);
  const rawSaved = (defaultIntensity - chosenIntensity) * estimatedComputeMinutes * 0.1;
  const carbonSavedKg = Math.max(0, rawSaved / 1000);
  const milesSavedEquiv = carbonSavedKg / 0.404;

  return {
    chosenRegion,
    defaultRegion,
    chosenIntensity,
    defaultIntensity,
    estimatedComputeMinutes,
    carbonSavedKg: Number(carbonSavedKg.toFixed(3)),
    milesSavedEquiv: Number(milesSavedEquiv.toFixed(1)),
  };
}

export function getZoneName(zoneId: string): string {
  return ZONE_NAMES[zoneId] ?? zoneId;
}
