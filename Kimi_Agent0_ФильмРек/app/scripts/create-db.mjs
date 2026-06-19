import "dotenv/config";
import pg from "pg";

const { Client } = pg;

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const targetUrl = new URL(databaseUrl);
const databaseName = targetUrl.pathname.replace(/^\//, "");
if (!databaseName) {
  throw new Error("DATABASE_URL must include a database name");
}

const adminUrl = new URL(databaseUrl);
adminUrl.pathname = "/postgres";

const client = new Client({ connectionString: adminUrl.toString() });

try {
  await client.connect();
  const existing = await client.query(
    "select 1 from pg_database where datname = $1",
    [databaseName],
  );

  if (existing.rowCount && existing.rowCount > 0) {
    console.log(`Database "${databaseName}" already exists.`);
  } else {
    await client.query(`create database "${databaseName}"`);
    console.log(`Database "${databaseName}" created.`);
  }
} finally {
  await client.end();
}
