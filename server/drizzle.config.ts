import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

if (existsSync(".env")) {
    process.loadEnvFile(".env");
}

// Only used by `pnpm db:generate` (after schema changes) and `pnpm db:studio`.
// The server applies migrations from ./drizzle by itself on startup.
export default defineConfig({
    schema: "./src/db/schema.ts",
    out: "./drizzle",
    dialect: "postgresql",
    dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
