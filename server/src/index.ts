import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { closeDatabase, migrateDatabase } from "./db/client.js";

await migrateDatabase();

const server = createApp().listen(env.PORT, () => {
    console.log(`API listening on http://localhost:${env.PORT}/api`);

    if (!env.INGEST_API_KEY) {
        console.warn("INGEST_API_KEY is not set: the pipeline won't be able to save runs.");
    }
});

const shutdown = () => {
    server.close(async () => {
        await closeDatabase();
        process.exit(0);
    });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
