import app from "./app";
import { env } from "./config/env";
import { pool } from "./config/db";

async function start(): Promise<void> {
  await pool.query("SELECT 1");
  console.log("Database connected");

  app.listen(env.port, () => {
    console.log(`EventHive API is running on port ${env.port}`);
  });
}

start().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown error";
  console.error("Failed to start server:", message);
  process.exit(1);
});