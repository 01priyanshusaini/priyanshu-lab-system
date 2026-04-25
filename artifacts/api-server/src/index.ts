import app from "./app";
import { logger } from "./lib/logger";
import { ensureAdminUser } from "./lib/auth";
import { ensureSettings } from "./routes/settings";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function startServer() {
  try {
    await ensureAdminUser();
    await ensureSettings();
  } catch (err) {
    logger.error({ err }, "Failed to bootstrap defaults");
  }

  app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }

    logger.info({ port }, "Server listening");
  });
}

startServer();
