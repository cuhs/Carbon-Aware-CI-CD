import snowflake from "snowflake-sdk";

type QueryBindings = snowflake.Binds;

let connection: snowflake.Connection | null = null;
let warnedAboutMock = false;

export function hasSnowflakeConfig(): boolean {
  return Boolean(
    process.env.SNOWFLAKE_ACCOUNT &&
      process.env.SNOWFLAKE_USERNAME &&
      process.env.SNOWFLAKE_PASSWORD,
  );
}

export async function getConnection(): Promise<snowflake.Connection> {
  if (!hasSnowflakeConfig()) {
    throw new Error("Snowflake credentials are not configured");
  }

  if (connection) {
    return connection;
  }

  const nextConnection = snowflake.createConnection({
    account: process.env.SNOWFLAKE_ACCOUNT,
    username: process.env.SNOWFLAKE_USERNAME,
    password: process.env.SNOWFLAKE_PASSWORD,
    database: process.env.SNOWFLAKE_DATABASE ?? "GREENCI",
    schema: process.env.SNOWFLAKE_SCHEMA ?? "PUBLIC",
    warehouse: process.env.SNOWFLAKE_WAREHOUSE ?? "COMPUTE_WH",
    role: process.env.SNOWFLAKE_ROLE,
  });

  await new Promise<void>((resolve, reject) => {
    nextConnection.connect((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });

  connection = nextConnection;
  return nextConnection;
}

export async function execute<T = Record<string, unknown>>(
  sqlText: string,
  binds: QueryBindings = [],
): Promise<T[]> {
  const conn = await getConnection();
  return new Promise<T[]>((resolve, reject) => {
    conn.execute({
      sqlText,
      binds,
      complete(error, _statement, rows) {
        if (error) {
          reject(error);
          return;
        }
        resolve((rows ?? []) as T[]);
      },
    });
  });
}

export function logMockFallback(reason: string): void {
  if (!warnedAboutMock) {
    console.warn(`[GreenCI] Using mock carbon data: ${reason}`);
    warnedAboutMock = true;
  }
}
