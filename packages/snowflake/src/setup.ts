import "dotenv/config";
import { setupSnowflakeSchema } from "./schema.js";

await setupSnowflakeSchema();
console.log("GreenCI Snowflake schema is ready.");
