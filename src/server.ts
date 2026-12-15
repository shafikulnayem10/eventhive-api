import app from "./app";
import { env } from "./config/env";

app.listen(env.port, () => {
  console.log(`EventHive API is running on port ${env.port}`);
});
