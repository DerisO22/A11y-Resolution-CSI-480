import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { Pool } from "pg";

import { env } from "../config/env.js";
import * as schema from "./schema.js";

const PGLITE_PREFIX = "pglite:";
const MIGRATIONS_FOLDER = "./drizzle";

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

interface DatabaseConnection {
    db: Database;
    migrate: () => Promise<void>;
    close: () => Promise<void>;
}

const connect = (): DatabaseConnection => {
    if (env.DATABASE_URL.startsWith(PGLITE_PREFIX)) {
        const dataDir = env.DATABASE_URL.slice(PGLITE_PREFIX.length);
        const client = new PGlite(dataDir === "" ? undefined : dataDir);
        const db = drizzlePglite(client, { schema });

        return {
            db,
            migrate: async () => {
                await migratePglite(db, { migrationsFolder: MIGRATIONS_FOLDER });
            },
            close: async () => {
                await client.close();
            },
        };
    }

    const pool = new Pool({ connectionString: env.DATABASE_URL });
    const db = drizzlePg(pool, { schema });

    return {
        db,
        migrate: async () => {
            await migratePg(db, { migrationsFolder: MIGRATIONS_FOLDER });
        },
        close: async () => {
            await pool.end();
        },
    };
};

const connection = connect();

export const db = connection.db;
export const migrateDatabase = connection.migrate;
export const closeDatabase = connection.close;
