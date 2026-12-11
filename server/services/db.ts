import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dataDir = path.resolve(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const dbPath = path.join(dataDir, 'safka.db');
  const db = new DatabaseSync(dbPath);

  const schemaPath = path.resolve(process.cwd(), 'database', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);

  dbInstance = db;
  return db;
}

export function getCachedProduct(
  productId: string,
  options: { allowExpired?: boolean } = {}
): unknown | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT product_data, expires_at FROM products_cache WHERE product_id = ?`
    )
    .get(productId) as { product_data: string; expires_at: string } | undefined;

  if (row) {
    const notExpired = new Date(row.expires_at).getTime() > Date.now();
    if (options.allowExpired || notExpired) {
      try {
        return JSON.parse(row.product_data);
      } catch {
        // fall through to catalog_products
      }
    }
  }

  if (options.allowExpired) {
    const catalogRow = db
      .prepare(`SELECT product_data FROM catalog_products WHERE product_id = ?`)
      .get(productId) as { product_data: string } | undefined;
    if (catalogRow) {
      try {
        return JSON.parse(catalogRow.product_data);
      } catch {
        return null;
      }
    }
  }

  return null;
}

export function setCachedProduct(productId: string, data: unknown, ttlMs = 5 * 60 * 1000): void {
  const db = getDb();
  const now = new Date();
  const expires = new Date(now.getTime() + ttlMs);
  db.prepare(
    `INSERT INTO products_cache (product_id, product_data, fetched_at, expires_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(product_id) DO UPDATE SET
       product_data = excluded.product_data,
       fetched_at = excluded.fetched_at,
       expires_at = excluded.expires_at`
  ).run(productId, JSON.stringify(data), now.toISOString(), expires.toISOString());
}

export function getCachedGovernorates(
  ttlMs = 15 * 60 * 1000,
  options: { allowExpired?: boolean } = {}
): Array<{
  _id: string;
  governorate: string;
  price: number;
  is_active: boolean;
  governorateName: string;
  governorateNameAr: string;
  cities: Array<{ id: string; name: string; nameAr: string }>;
}> | null {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT governorate_id, governorate_name, governorate_name_en, price, cities, is_active, fetched_at
       FROM shipping_governorates`
    )
    .all() as Array<{
    governorate_id: string;
    governorate_name: string;
    governorate_name_en: string | null;
    price: number;
    cities: string;
    is_active: number;
    fetched_at: string;
  }>;

  if (!rows.length) return null;
  if (!options.allowExpired) {
    const oldest = Math.min(...rows.map((r) => new Date(r.fetched_at).getTime()));
    if (Date.now() - oldest > ttlMs) return null;
  }

  return rows.map((r) => ({
    _id: r.governorate_id,
    governorate: r.governorate_name_en || r.governorate_name,
    price: r.price,
    is_active: r.is_active === 1,
    governorateName: r.governorate_name_en || r.governorate_name,
    governorateNameAr: r.governorate_name,
    cities: JSON.parse(r.cities),
  }));
}

export function setCachedGovernorates(
  governorates: Array<{
    _id: string;
    governorate: string;
    price: number;
    is_active: boolean;
    governorateName: string;
    governorateNameAr: string;
    cities: Array<{ id: string; name: string; nameAr: string }>;
  }>
): void {
  const db = getDb();
  const now = new Date().toISOString();
  const stmt = db.prepare(
    `INSERT INTO shipping_governorates (governorate_id, governorate_name, governorate_name_en, price, cities, is_active, fetched_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(governorate_id) DO UPDATE SET
       governorate_name = excluded.governorate_name,
       governorate_name_en = excluded.governorate_name_en,
       price = excluded.price,
       cities = excluded.cities,
       is_active = excluded.is_active,
       fetched_at = excluded.fetched_at`
  );

  for (const g of governorates) {
    stmt.run(
      g._id,
      g.governorateNameAr || g.governorateName || g.governorate,
      g.governorateName || g.governorate,
      g.price,
      JSON.stringify(g.cities || []),
      g.is_active ? 1 : 0,
      now
    );
  }
}

export function getCachedFullCatalog<T>(
  options: { allowExpired?: boolean } = {}
): {
  items: T[];
  syncedAt: string;
  totalUpstreamItems: number;
} | null {
  const db = getDb();
  const meta = db
    .prepare(
      `SELECT total_upstream_items, synced_count, synced_at, expires_at
       FROM catalog_sync_meta
       WHERE sync_key = 'full_catalog_v3'`
    )
    .get() as
    | {
        total_upstream_items: number;
        synced_count: number;
        synced_at: string;
        expires_at: string;
      }
    | undefined;

  if (!options.allowExpired) {
    if (!meta) return null;
    if (new Date(meta.expires_at).getTime() <= Date.now()) {
      return null;
    }
  }

  const rows = db
    .prepare(`SELECT product_data FROM catalog_products ORDER BY sort_order ASC`)
    .all() as Array<{ product_data: string }>;

  if (rows.length === 0) return null;

  const items: T[] = [];
  for (const row of rows) {
    try {
      items.push(JSON.parse(row.product_data) as T);
    } catch {
      // skip malformed row
    }
  }

  if (items.length === 0) return null;

  return {
    items,
    syncedAt: meta?.synced_at || new Date().toISOString(),
    totalUpstreamItems: meta?.total_upstream_items || items.length,
  };
}

export function replaceCachedFullCatalog<T extends { _id: string }>(
  items: T[],
  totalUpstreamItems: number,
  ttlMs = 10 * 60 * 1000
): void {
  const db = getDb();
  const now = new Date();
  const nowIso = now.toISOString();
  const expiresIso = new Date(now.getTime() + ttlMs).toISOString();
  const itemExpiresIso = new Date(now.getTime() + 5 * 60 * 1000).toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`DELETE FROM catalog_products`).run();

    const insertCatalog = db.prepare(
      `INSERT INTO catalog_products (product_id, sort_order, product_data, synced_at)
       VALUES (?, ?, ?, ?)`
    );
    const upsertProduct = db.prepare(
      `INSERT INTO products_cache (product_id, product_data, fetched_at, expires_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(product_id) DO UPDATE SET
         product_data = excluded.product_data,
         fetched_at = excluded.fetched_at,
         expires_at = excluded.expires_at`
    );

    items.forEach((item, index) => {
      if (!item._id) return;
      const serialized = JSON.stringify(item);
      insertCatalog.run(item._id, index, serialized, nowIso);
      upsertProduct.run(item._id, serialized, nowIso, itemExpiresIso);
    });

    db.prepare(
      `INSERT INTO catalog_sync_meta (sync_key, total_upstream_items, synced_count, synced_at, expires_at)
       VALUES ('full_catalog_v3', ?, ?, ?, ?)
       ON CONFLICT(sync_key) DO UPDATE SET
         total_upstream_items = excluded.total_upstream_items,
         synced_count = excluded.synced_count,
         synced_at = excluded.synced_at,
         expires_at = excluded.expires_at`
    ).run(totalUpstreamItems, items.length, nowIso, expiresIso);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function clearCatalogCache(): void {
  const db = getDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`DELETE FROM catalog_products`).run();
    db.prepare(`DELETE FROM catalog_sync_meta WHERE sync_key = 'full_catalog_v3'`).run();
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

