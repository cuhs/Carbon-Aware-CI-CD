import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import { setupSnowflakeSchema } from "./schema.js";

const currentDir = dirname(fileURLToPath(import.meta.url));
const rootEnvPath = resolve(currentDir, "../../../.env");
const packageEnvPath = resolve(currentDir, "../.env");
const configuredEnvPath = process.env.DOTENV_CONFIG_PATH;

if (configuredEnvPath) {
	loadEnv({ path: configuredEnvPath });
} else if (existsSync(rootEnvPath)) {
	loadEnv({ path: rootEnvPath });
} else if (existsSync(packageEnvPath)) {
	loadEnv({ path: packageEnvPath });
} else {
	loadEnv();
}

await setupSnowflakeSchema();
console.log("GreenCI Snowflake schema is ready.");
