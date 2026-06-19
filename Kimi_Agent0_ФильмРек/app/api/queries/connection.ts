/*import { drizzle } from "drizzle-orm/mysql2";
import { env } from "../lib/env";
import * as schema from "@db/schema";
import * as relations from "@db/relations";

const fullSchema = { ...schema, ...relations };

let instance: ReturnType<typeof drizzle<typeof fullSchema>>;

export function getDb() {
  if (!instance) {
    instance = drizzle(env.databaseUrl, {
      mode: "planetscale",
      schema: fullSchema,
    });
  }
  return instance;
}*/
/*
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../../db/schema";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle(pool, { schema });
export const getDb = () => db;
*/

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../../db/schema";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// --- ДОБАВЛЕННЫЙ КОД ---
// Перехватываем каждое новое подключение к базе и указываем нужную схему
pool.on('connect', (client) => {
  client.query('SET search_path TO moviemind, public;');
});
// -----------------------

export const db = drizzle(pool, { schema });
export const getDb = () => db;
