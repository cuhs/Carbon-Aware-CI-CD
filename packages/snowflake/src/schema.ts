import { execute } from "./client.js";
import { REGION_ZONE_ROWS } from "./constants.js";

export const CREATE_SCHEMA_SQL = [
  "CREATE DATABASE IF NOT EXISTS GREENCI",
  "CREATE SCHEMA IF NOT EXISTS GREENCI.PUBLIC",
  `CREATE TABLE IF NOT EXISTS GREENCI.PUBLIC.CARBON_INTENSITY (
    zone_id VARCHAR(50) NOT NULL,
    zone_name VARCHAR(100),
    carbon_intensity_gco2_kwh FLOAT,
    fossil_fuel_percentage FLOAT,
    renewable_percentage FLOAT,
    fetched_at TIMESTAMP_NTZ DEFAULT CURRENT_TIMESTAMP(),
    PRIMARY KEY (zone_id, fetched_at)
  )`,
  `CREATE TABLE IF NOT EXISTS GREENCI.PUBLIC.REGION_ZONE_MAP (
    provider VARCHAR(20),
    region_id VARCHAR(50),
    region_name VARCHAR(100),
    zone_id VARCHAR(50),
    PRIMARY KEY (provider, region_id)
  )`,
];

export async function setupSnowflakeSchema(): Promise<void> {
  for (const sql of CREATE_SCHEMA_SQL) {
    await execute(sql);
  }

  for (const row of REGION_ZONE_ROWS) {
    await execute(
      `MERGE INTO GREENCI.PUBLIC.REGION_ZONE_MAP target
       USING (SELECT ? AS provider, ? AS region_id, ? AS region_name, ? AS zone_id) source
       ON target.provider = source.provider AND target.region_id = source.region_id
       WHEN MATCHED THEN UPDATE SET region_name = source.region_name, zone_id = source.zone_id
       WHEN NOT MATCHED THEN INSERT (provider, region_id, region_name, zone_id)
       VALUES (source.provider, source.region_id, source.region_name, source.zone_id)`,
      [...row],
    );
  }
}
