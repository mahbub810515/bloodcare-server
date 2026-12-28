import app from "./app.js";
import { env } from "./config/env.js";
import { closeDB, connectDB, ensureIndexes } from "./config/database.js";

async function startServer() {
  const db = await connectDB();
  await ensureIndexes();
  console.log(`Connected to MongoDB database: ${db.databaseName}`);

  const server = app.listen(env.PORT, () => {
    console.log(`Server started successfully at port: ${env.PORT}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`${signal} received, shutting down gracefully`);
    server.close(async () => {
      await closeDB();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

startServer().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
