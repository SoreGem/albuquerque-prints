// Creates the tables and seeds the starter posters (only when the posters table is empty).
// Usage: npm run db:setup   (reads TURSO_DATABASE_URL / TURSO_AUTH_TOKEN from .env.local or the shell)
import { readFile, mkdir } from "node:fs/promises";
import { createClient } from "@libsql/client";
import { GLASS_COVER_ADDON, POSTERS, POSTER_COVERS as COVERS } from "../src/data/posters.ts";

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

// Coupons and cash on delivery added discount / coupon / payment-plan columns to orders.
const orderColumns = (await db.execute("PRAGMA table_info(orders)")).rows.map((row) => row.name);
const newOrderColumns = [
  ["discount", "INTEGER NOT NULL DEFAULT 0 CHECK (discount >= 0)"],
  ["coupon_code", "TEXT"],
  ["payment_plan", "TEXT NOT NULL DEFAULT 'prepaid' CHECK (payment_plan IN ('prepaid', 'cod'))"],
  ["online_amount", "INTEGER"],
  ["request_key", "TEXT"],
];
for (const [name, definition] of newOrderColumns) {
  if (orderColumns.includes(name)) continue;
  await db.execute(`ALTER TABLE orders ADD COLUMN ${name} ${definition}`);
  console.log(`Added orders.${name} column.`);
}
// Created here, not in schema.sql, because older databases only get the column above.
await db.execute(
  "CREATE UNIQUE INDEX IF NOT EXISTS orders_request_key_idx ON orders(request_key) WHERE request_key IS NOT NULL",
);

// Confirmation emails record their delivery status so failures can be retried.
const emailColumns = (await db.execute("PRAGMA table_info(order_emails)")).rows.map((row) => row.name);
const newEmailColumns = [
  ["status", "TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sending', 'sent', 'failed'))"],
  ["attempts", "INTEGER NOT NULL DEFAULT 1"],
  ["last_error", "TEXT"],
  ["updated_at", "TEXT"],
];
for (const [name, definition] of newEmailColumns) {
  if (emailColumns.includes(name)) continue;
  await db.execute(`ALTER TABLE order_emails ADD COLUMN ${name} ${definition}`);
  console.log(`Added order_emails.${name} column.`);
}

// Frame styles (Unframed / Matte Black / ...) were replaced by a front-cover choice
// (Fiber / Glass). Per size, Fiber takes the old framed price (or unframed + 250)
// and Glass costs GLASS_COVER_ADDON more; base_price becomes the cheapest variant.
const sizeOrder = ["A4", "A3", "A2"];
const posterVariants = await db.execute("SELECT id, variants FROM posters");
for (const row of posterVariants.rows) {
  const variants = JSON.parse(String(row.variants));
  if (variants.every((variant) => COVERS.includes(variant.frame))) continue;
  const fiberPrice = new Map();
  for (const variant of variants) {
    if (variant.frame !== "Unframed" && !fiberPrice.has(variant.size)) fiberPrice.set(variant.size, variant.price);
  }
  for (const variant of variants) {
    if (!fiberPrice.has(variant.size)) fiberPrice.set(variant.size, variant.price + 250);
  }
  const converted = sizeOrder
    .filter((size) => fiberPrice.has(size))
    .flatMap((size) => [
      { size, frame: "Fiber", price: fiberPrice.get(size) },
      { size, frame: "Glass", price: fiberPrice.get(size) + GLASS_COVER_ADDON },
    ]);
  await db.execute({
    sql: "UPDATE posters SET variants = ?, base_price = ?, updated_at = ? WHERE id = ?",
    args: [
      JSON.stringify(converted),
      Math.min(...converted.map((variant) => variant.price)),
      new Date().toISOString(),
      row.id,
    ],
  });
  console.log(`Converted poster ${row.id} to glass/fiber covers.`);
}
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
