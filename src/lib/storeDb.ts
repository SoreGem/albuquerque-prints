import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLOutputValue } from "node:sqlite";
import { POSTERS } from "@/data/posters";
import type { Poster, PosterVariant } from "@/data";
import type { OrderItem, OrderStatus, StoreOrder } from "@/types";

export interface PosterRecord {
  id: string;
  title: string;
  slug: string;
  category: Poster["category"];
  element_symbol: string;
  atomic_number: number;
  chemical_code: string;
  purity: string;
  base_price: number;
  description: string;
  image_url: string;
  variants: PosterVariant[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

const globalForDatabase = globalThis as typeof globalThis & {
  __albuquerqueDatabase?: DatabaseSync;
};

function getDatabasePath() {
  return path.join(process.cwd(), "data", "store.sqlite");
}

function mapPoster(row: Record<string, SQLOutputValue>): PosterRecord {
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    category: String(row.category) as Poster["category"],
    element_symbol: String(row.element_symbol),
    atomic_number: Number(row.atomic_number),
    chemical_code: String(row.chemical_code),
    purity: String(row.purity),
    base_price: Number(row.base_price),
    description: String(row.description),
    image_url: String(row.image_url),
    variants: JSON.parse(String(row.variants)) as PosterVariant[],
    is_active: Number(row.is_active) === 1,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function mapOrder(row: Record<string, SQLOutputValue>): StoreOrder {
  return {
    id: String(row.id),
    tracking_code: String(row.tracking_code),
    status: String(row.status) as OrderStatus,
    customer: JSON.parse(String(row.customer)) as StoreOrder["customer"],
    items: JSON.parse(String(row.items)) as OrderItem[],
    subtotal: Number(row.subtotal),
    courier_name: row.courier_name ? String(row.courier_name) : null,
    tracking_url: row.tracking_url ? String(row.tracking_url) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export function getDatabase(): DatabaseSync {
  if (globalForDatabase.__albuquerqueDatabase) {
    return globalForDatabase.__albuquerqueDatabase;
  }

  const databasePath = getDatabasePath();
  mkdirSync(path.dirname(databasePath), { recursive: true });
  const database = new DatabaseSync(databasePath);
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS posters (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      element_symbol TEXT NOT NULL,
      atomic_number INTEGER NOT NULL,
      chemical_code TEXT NOT NULL,
      purity TEXT NOT NULL,
      base_price INTEGER NOT NULL CHECK (base_price >= 0),
      description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      variants TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      tracking_code TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL CHECK (status IN ('received', 'processing', 'shipped', 'delivered')),
      customer TEXT NOT NULL,
      items TEXT NOT NULL,
      subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
      courier_name TEXT,
      tracking_url TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders(created_at DESC);
    CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);
  `);

  const posterCount = Number(
    database.prepare("SELECT COUNT(*) AS count FROM posters").get()?.count ?? 0,
  );
  if (posterCount === 0) {
    const now = new Date().toISOString();
    const insert = database.prepare(`
      INSERT INTO posters (
        id, title, slug, category, element_symbol, atomic_number, chemical_code,
        purity, base_price, description, image_url, variants, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);
    database.exec("BEGIN");
    try {
      for (const poster of POSTERS) {
        insert.run(
          poster.id,
          poster.title,
          poster.slug,
          poster.category,
          poster.elementSymbol,
          poster.atomicNumber,
          poster.chemicalCode,
          poster.purity,
          poster.basePrice,
          poster.description,
          poster.imageUrl,
          JSON.stringify(poster.variants),
          now,
          now,
        );
      }
      database.exec("COMMIT");
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
  }

  globalForDatabase.__albuquerqueDatabase = database;
  return database;
}

export function listPosters(activeOnly = false): PosterRecord[] {
  const db = getDatabase();
  const rows = activeOnly
    ? db.prepare("SELECT * FROM posters WHERE is_active = 1 ORDER BY created_at DESC").all()
    : db.prepare("SELECT * FROM posters ORDER BY created_at DESC").all();
  return rows.map(mapPoster);
}

export function getPosterBySlug(slug: string): PosterRecord | null {
  const row = getDatabase()
    .prepare("SELECT * FROM posters WHERE slug = ? AND is_active = 1")
    .get(slug);
  return row ? mapPoster(row) : null;
}

export function getPosterById(id: string): PosterRecord | null {
  const row = getDatabase()
    .prepare("SELECT * FROM posters WHERE id = ?")
    .get(id);
  return row ? mapPoster(row) : null;
}

export function createPoster(poster: Omit<PosterRecord, "created_at" | "updated_at">) {
  const now = new Date().toISOString();
  getDatabase().prepare(`
    INSERT INTO posters (
      id, title, slug, category, element_symbol, atomic_number, chemical_code,
      purity, base_price, description, image_url, variants, is_active, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    poster.id,
    poster.title,
    poster.slug,
    poster.category,
    poster.element_symbol,
    poster.atomic_number,
    poster.chemical_code,
    poster.purity,
    poster.base_price,
    poster.description,
    poster.image_url,
    JSON.stringify(poster.variants),
    poster.is_active ? 1 : 0,
    now,
    now,
  );
  return getPosterById(poster.id);
}

export function updatePoster(id: string, poster: Omit<PosterRecord, "created_at" | "updated_at">) {
  getDatabase().prepare(`
    UPDATE posters SET title = ?, slug = ?, category = ?, element_symbol = ?,
      atomic_number = ?, chemical_code = ?, purity = ?, base_price = ?,
      description = ?, image_url = ?, variants = ?, is_active = ?, updated_at = ?
    WHERE id = ?
  `).run(
    poster.title,
    poster.slug,
    poster.category,
    poster.element_symbol,
    poster.atomic_number,
    poster.chemical_code,
    poster.purity,
    poster.base_price,
    poster.description,
    poster.image_url,
    JSON.stringify(poster.variants),
    poster.is_active ? 1 : 0,
    new Date().toISOString(),
    id,
  );
  const row = getDatabase().prepare("SELECT * FROM posters WHERE id = ?").get(id);
  return row ? mapPoster(row) : null;
}

export function deactivatePoster(id: string) {
  return setPosterActive(id, false);
}

export function setPosterActive(id: string, isActive: boolean) {
  return getDatabase()
    .prepare("UPDATE posters SET is_active = ?, updated_at = ? WHERE id = ?")
    .run(isActive ? 1 : 0, new Date().toISOString(), id).changes > 0;
}

export function getPosterForOrder(id: string) {
  const row = getDatabase()
    .prepare("SELECT * FROM posters WHERE id = ? AND is_active = 1")
    .get(id);
  return row ? mapPoster(row) : null;
}

export function listOrders(): StoreOrder[] {
  return getDatabase()
    .prepare("SELECT * FROM orders ORDER BY created_at DESC")
    .all()
    .map(mapOrder);
}

export function createOrder(
  trackingCode: string,
  customer: StoreOrder["customer"],
  items: OrderItem[],
  subtotal: number,
): StoreOrder {
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  getDatabase().prepare(`
    INSERT INTO orders (
      id, tracking_code, status, customer, items, subtotal,
      courier_name, tracking_url, created_at, updated_at
    ) VALUES (?, ?, 'received', ?, ?, ?, NULL, NULL, ?, ?)
  `).run(id, trackingCode, JSON.stringify(customer), JSON.stringify(items), subtotal, now, now);
  const row = getDatabase().prepare("SELECT * FROM orders WHERE id = ?").get(id);
  if (!row) throw new Error("Order creation did not return the saved order.");
  return mapOrder(row);
}

export function updateOrder(
  trackingCode: string,
  status: OrderStatus,
  courierName: string | null,
  trackingUrl: string | null,
): StoreOrder | null {
  getDatabase().prepare(`
    UPDATE orders SET status = ?, courier_name = ?, tracking_url = ?, updated_at = ?
    WHERE tracking_code = ?
  `).run(status, courierName, trackingUrl, new Date().toISOString(), trackingCode);
  const row = getDatabase()
    .prepare("SELECT * FROM orders WHERE tracking_code = ?")
    .get(trackingCode);
  return row ? mapOrder(row) : null;
}

export function getOrderForTracking(trackingCode: string) {
  const row = getDatabase().prepare(`
    SELECT tracking_code, status, items, subtotal, courier_name, tracking_url, created_at, updated_at
    FROM orders WHERE tracking_code = ?
  `).get(trackingCode);
  if (!row) return null;
  return {
    tracking_code: String(row.tracking_code),
    status: String(row.status) as OrderStatus,
    items: JSON.parse(String(row.items)) as OrderItem[],
    subtotal: Number(row.subtotal),
    courier_name: row.courier_name ? String(row.courier_name) : null,
    tracking_url: row.tracking_url ? String(row.tracking_url) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}
