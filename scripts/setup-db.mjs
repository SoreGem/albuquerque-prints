// Creates the tables and seeds the starter posters (only when the posters table is empty).
// Usage: npm run db:setup   (reads TURSO_DATABASE_URL / TURSO_AUTH_TOKEN from .env.local or the shell)
import { readFile, mkdir } from "node:fs/promises";
import { createClient } from "@libsql/client";
import { POSTERS } from "../src/data/posters.ts";

const url = process.env.TURSO_DATABASE_URL;
if (!url) {
  console.error("TURSO_DATABASE_URL is not set. Add it to .env.local or export it first.");
  process.exit(1);
}
if (url.startsWith("file:")) await mkdir("data", { recursive: true });

const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
const schema = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
await db.executeMultiple(schema);

// Migrations for databases created before a column existed.
const posterColumns = (await db.execute("PRAGMA table_info(posters)")).rows.map((row) => row.name);
if (!posterColumns.includes("images")) {
  await db.execute("ALTER TABLE posters ADD COLUMN images TEXT NOT NULL DEFAULT '[]'");
  console.log("Added posters.images column.");
}
await db.execute("UPDATE posters SET images = json_array(image_url) WHERE images = '[]'");
console.log("Schema is up to date.");

const { rows } = await db.execute("SELECT COUNT(*) AS count FROM posters");
if (Number(rows[0].count) === 0) {
  const now = new Date().toISOString();
  await db.batch(
    POSTERS.map((poster) => ({
      sql: `INSERT INTO posters (
        id, title, slug, category, element_symbol, atomic_number, chemical_code,
        purity, base_price, description, image_url, images, variants, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      args: [
        poster.id, poster.title, poster.slug, poster.category, poster.elementSymbol,
        poster.atomicNumber, poster.chemicalCode, poster.purity, poster.basePrice,
        poster.description, poster.imageUrl, JSON.stringify([poster.imageUrl]),
        JSON.stringify(poster.variants), now, now,
      ],
    })),
    "write",
  );
  console.log(`Seeded ${POSTERS.length} starter posters.`);
} else {
  console.log("Posters already exist; seed skipped.");
}
db.close();
