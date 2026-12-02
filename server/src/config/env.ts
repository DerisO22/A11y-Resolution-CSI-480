import { existsSync } from "node:fs";
import { z } from "zod";

if (existsSync(".env")) {
    process.loadEnvFile(".env");
}

const envSchema = z.object({
    // "pglite:./.pglite" stores Postgres in a local folder (no install needed). "pglite:" alone is in-memory.
    // Any postgres:// URL uses a normal Postgres server.
    DATABASE_URL: z.string().min(1),
    PORT: z.coerce.number().int().positive().default(4000),
    CORS_ORIGIN: z.string().default("http://localhost:5173"),
    // Required for POST/DELETE. Without it, writes are refused.
    INGEST_API_KEY: z.string().optional(),
});

export const env = envSchema.parse(process.env);

export const corsOrigins = env.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin !== "");
