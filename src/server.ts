import app from "./app";
import { env } from "./config/env";
import { pool } from "./config/db";

app.listen(env.port, () => {
  console.log(`EventHive API is running on port ${env.port}`);
});

pool
  .query("SELECT 1")
  .then(() => {
    console.log("Database connected");
  })
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Database connection failed:", message);
  });

export default app;