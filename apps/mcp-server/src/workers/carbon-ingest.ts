import {
  execute,
  getMockCarbonData,
  hasSnowflakeConfig,
  setupSnowflakeSchema,
  ZONE_IDS,
  ZONE_NAMES,
} from "@greenci/snowflake";

interface ElectricityMapsResponse {
  zone: string;
  carbonIntensity: number;
  fossilFuelPercentage?: number;
  renewablePercentage?: number;
}

async function fetchZoneCarbon(zoneId: string): Promise<ElectricityMapsResponse> {
  const apiKey = process.env.ELECTRICITY_MAPS_API_KEY;
  if (!apiKey) {
    const carbonIntensity = getMockCarbonData(zoneId);
    return {
      zone: zoneId,
      carbonIntensity,
      fossilFuelPercentage: undefined,
      renewablePercentage: undefined,
    };
  }

  try {
    const response = await fetch(
      `https://api.electricitymap.org/v3/carbon-intensity/latest?zone=${encodeURIComponent(zoneId)}`,
      { headers: { "auth-token": apiKey } },
    );
    if (!response.ok) {
      throw new Error(`Electricity Maps returned ${response.status}`);
    }
    const data = (await response.json()) as ElectricityMapsResponse;
    return {
      zone: zoneId,
      carbonIntensity: data.carbonIntensity,
      fossilFuelPercentage: data.fossilFuelPercentage,
      renewablePercentage: data.renewablePercentage,
    };
  } catch (error) {
    console.warn(
      `[GreenCI] Falling back to mock data for ${zoneId}: ${
        error instanceof Error ? error.message : "unknown error"
      }`,
    );
    return {
      zone: zoneId,
      carbonIntensity: getMockCarbonData(zoneId),
      fossilFuelPercentage: undefined,
      renewablePercentage: undefined,
    };
  }
}

export async function ingestCarbonDataOnce(): Promise<void> {
  if (!hasSnowflakeConfig()) {
    console.warn("[GreenCI] Skipping Snowflake ingestion; credentials are not configured.");
    return;
  }

  await setupSnowflakeSchema();
  const rows = await Promise.all(ZONE_IDS.map((zoneId) => fetchZoneCarbon(zoneId)));
  for (const row of rows) {
    await execute(
      `INSERT INTO GREENCI.PUBLIC.CARBON_INTENSITY
       (zone_id, zone_name, carbon_intensity_gco2_kwh, fossil_fuel_percentage, renewable_percentage)
       VALUES (?, ?, ?, ?, ?)`,
      [
        row.zone,
        ZONE_NAMES[row.zone] ?? row.zone,
        row.carbonIntensity,
        row.fossilFuelPercentage ?? null,
        row.renewablePercentage ?? null,
      ],
    );
  }
  console.log(`[GreenCI] Ingested ${rows.length} carbon intensity rows.`);
}

export function startCarbonIngestWorker(): NodeJS.Timeout {
  void ingestCarbonDataOnce();
  return setInterval(() => {
    void ingestCarbonDataOnce();
  }, 5 * 60 * 1000);
}
