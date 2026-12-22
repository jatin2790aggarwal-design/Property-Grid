import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { PROPERTIES, type PropertyProject } from './properties';
import {
  FEED_SOURCES,
  INITIAL_BASELINE_RUN,
  type FeedRunRecord,
} from './feed-sources';

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DB_DIR, 'estategrid-feeds.db');
const DB_RELATIVE_LABEL = 'data/estategrid-feeds.db';

// Ensure DB path stays strictly confined inside DB_DIR
if (!DB_FILE.startsWith(DB_DIR + path.sep)) {
  throw new Error('Invalid database path configuration.');
}

const globalForDb = globalThis as typeof globalThis & {
  __estategridDb?: DatabaseSync;
  __estategridDbSeeded?: boolean;
};

export interface FeedDbStats {
  dbPath: string;
  dbSizeBytes: number;
  totalRuns: number;
  totalProjects: number;
  baselineProjectsCount: number;
  liveProjectsCount: number;
  totalSources: number;
  lastRunTimestamp: string | null;
}

function initializeSchema(db: DatabaseSync): void {
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS feed_sources (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      url TEXT NOT NULL,
      hostname TEXT NOT NULL,
      coverage TEXT NOT NULL,
      data_points_json TEXT NOT NULL,
      sync_method TEXT NOT NULL,
      refresh_cadence TEXT NOT NULL,
      notes TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feed_runs (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      source_label TEXT NOT NULL,
      source_urls_json TEXT NOT NULL,
      query TEXT NOT NULL,
      builder TEXT,
      area TEXT,
      model TEXT,
      fetched_count INTEGER NOT NULL DEFAULT 0,
      added_count INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK (status IN ('baseline', 'success', 'error')),
      error_message TEXT,
      duration_ms INTEGER,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_feed_runs_timestamp
      ON feed_runs (timestamp DESC);

    CREATE TABLE IF NOT EXISTS feed_projects (
      id TEXT PRIMARY KEY,
      builder TEXT NOT NULL,
      name TEXT NOT NULL,
      area TEXT NOT NULL,
      zone TEXT NOT NULL,
      status TEXT NOT NULL,
      rera_id TEXT NOT NULL,
      starting_price_inr INTEGER NOT NULL,
      price_per_sqft INTEGER NOT NULL,
      project_type TEXT,
      south_bengaluru INTEGER NOT NULL DEFAULT 0,
      discovered_live INTEGER NOT NULL DEFAULT 0,
      source_label TEXT,
      source_url TEXT,
      gathered_at TEXT,
      feed_run_id TEXT,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (feed_run_id) REFERENCES feed_runs (id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_feed_projects_live
      ON feed_projects (discovered_live, updated_at DESC);

    CREATE INDEX IF NOT EXISTS idx_feed_projects_builder
      ON feed_projects (builder);
  `);
}

function seedBaselineData(db: DatabaseSync): void {
  const nowIso = new Date().toISOString();

  db.exec('BEGIN');
  try {
    const upsertSource = db.prepare(`
      INSERT INTO feed_sources (
        id, name, category, url, hostname, coverage,
        data_points_json, sync_method, refresh_cadence, notes, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        category = excluded.category,
        url = excluded.url,
        hostname = excluded.hostname,
        coverage = excluded.coverage,
        data_points_json = excluded.data_points_json,
        sync_method = excluded.sync_method,
        refresh_cadence = excluded.refresh_cadence,
        notes = excluded.notes,
        updated_at = excluded.updated_at
    `);

    for (const s of FEED_SOURCES) {
      upsertSource.run(
        s.id,
        s.name,
        s.category,
        s.url,
        s.hostname,
        s.coverage,
        JSON.stringify(s.dataPoints),
        s.syncMethod,
        s.refreshCadence,
        s.notes,
        nowIso
      );
    }

    const insertBaselineRun = db.prepare(`
      INSERT INTO feed_runs (
        id, timestamp, source_label, source_urls_json, query, builder, area,
        model, fetched_count, added_count, status, error_message, duration_ms, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        source_label = excluded.source_label,
        source_urls_json = excluded.source_urls_json,
        query = excluded.query,
        builder = excluded.builder,
        area = excluded.area,
        fetched_count = excluded.fetched_count,
        added_count = excluded.added_count
    `);

    insertBaselineRun.run(
      INITIAL_BASELINE_RUN.id,
      INITIAL_BASELINE_RUN.timestamp,
      INITIAL_BASELINE_RUN.sourceLabel,
      JSON.stringify(INITIAL_BASELINE_RUN.sourceUrls),
      INITIAL_BASELINE_RUN.query,
      INITIAL_BASELINE_RUN.builder ?? null,
      INITIAL_BASELINE_RUN.area ?? null,
      'baseline-catalog',
      INITIAL_BASELINE_RUN.fetchedCount,
      INITIAL_BASELINE_RUN.addedCount,
      INITIAL_BASELINE_RUN.status,
      null,
      null,
      INITIAL_BASELINE_RUN.timestamp
    );

    const upsertBaselineProject = db.prepare(`
      INSERT INTO feed_projects (
        id, builder, name, area, zone, status, rera_id,
        starting_price_inr, price_per_sqft, project_type, south_bengaluru,
        discovered_live, source_label, source_url, gathered_at, feed_run_id,
        payload_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING
    `);

    for (const p of PROPERTIES) {
      upsertBaselineProject.run(
        p.id,
        p.builder,
        p.name,
        p.area,
        p.zone,
        p.status,
        p.reraId,
        Math.round(p.startingPriceInr),
        Math.round(p.pricePerSqft),
        p.projectType ?? 'Apartment',
        p.southBengaluru ? 1 : 0,
        0,
        p.sourceLabel ?? 'Catalog Baseline',
        p.sourceUrl ?? null,
        p.gatheredAt ?? INITIAL_BASELINE_RUN.timestamp.slice(0, 10),
        INITIAL_BASELINE_RUN.id,
        JSON.stringify(p),
        INITIAL_BASELINE_RUN.timestamp,
        INITIAL_BASELINE_RUN.timestamp
      );
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function getDb(): DatabaseSync {
  if (!globalForDb.__estategridDb) {
    fs.mkdirSync(DB_DIR, { recursive: true });
    const db = new DatabaseSync(DB_FILE);
    initializeSchema(db);
    globalForDb.__estategridDb = db;
  }
  if (!globalForDb.__estategridDbSeeded) {
    seedBaselineData(globalForDb.__estategridDb);
    globalForDb.__estategridDbSeeded = true;
  }
  return globalForDb.__estategridDb;
}

function rowToFeedRun(row: Record<string, unknown>): FeedRunRecord {
  let sourceUrls: string[] = [];
  if (typeof row.source_urls_json === 'string') {
    try {
      const parsed = JSON.parse(row.source_urls_json);
      if (Array.isArray(parsed)) {
        sourceUrls = parsed.filter((u): u is string => typeof u === 'string');
      }
    } catch {
      sourceUrls = [];
    }
  }
  const statusRaw = row.status;
  const status: FeedRunRecord['status'] =
    statusRaw === 'success' || statusRaw === 'error' ? statusRaw : 'baseline';

  return {
    id: String(row.id),
    timestamp: String(row.timestamp),
    sourceLabel: String(row.source_label),
    sourceUrls,
    query: String(row.query),
    builder: typeof row.builder === 'string' ? row.builder : undefined,
    area: typeof row.area === 'string' ? row.area : undefined,
    fetchedCount: Number(row.fetched_count) || 0,
    addedCount: Number(row.added_count) || 0,
    status,
    errorMessage: typeof row.error_message === 'string' ? row.error_message : undefined,
    durationMs: typeof row.duration_ms === 'number' ? row.duration_ms : undefined,
  };
}

export function listFeedRuns(limit = 60): FeedRunRecord[] {
  const db = getDb();
  const safeLimit = Math.min(200, Math.max(1, Math.floor(limit)));
  const rows = db
    .prepare(
      `SELECT id, timestamp, source_label, source_urls_json, query, builder, area,
              fetched_count, added_count, status, error_message, duration_ms
       FROM feed_runs
       ORDER BY timestamp DESC, created_at DESC
       LIMIT ?`
    )
    .all(safeLimit);
  return rows.map(rowToFeedRun);
}

export function insertFeedRun(
  run: Omit<FeedRunRecord, 'id'> & { id?: string; model?: string }
): FeedRunRecord {
  const db = getDb();
  const id =
    run.id && run.id.trim().length > 0
      ? run.id.trim().slice(0, 100)
      : `feed-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const timestamp = run.timestamp || new Date().toISOString();
  const status: FeedRunRecord['status'] =
    run.status === 'success' || run.status === 'error' ? run.status : 'baseline';

  const record: FeedRunRecord = {
    id,
    timestamp,
    sourceLabel: run.sourceLabel.slice(0, 200),
    sourceUrls: Array.isArray(run.sourceUrls) ? run.sourceUrls.slice(0, 40) : [],
    query: run.query.slice(0, 300),
    builder: run.builder ? run.builder.slice(0, 120) : undefined,
    area: run.area ? run.area.slice(0, 120) : undefined,
    fetchedCount: Math.max(0, Math.floor(Number(run.fetchedCount) || 0)),
    addedCount: Math.max(0, Math.floor(Number(run.addedCount) || 0)),
    status,
    errorMessage: run.errorMessage ? run.errorMessage.slice(0, 600) : undefined,
    durationMs:
      typeof run.durationMs === 'number' && Number.isFinite(run.durationMs)
        ? Math.max(0, Math.round(run.durationMs))
        : undefined,
  };

  db.prepare(
    `INSERT INTO feed_runs (
      id, timestamp, source_label, source_urls_json, query, builder, area,
      model, fetched_count, added_count, status, error_message, duration_ms, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      source_label = excluded.source_label,
      source_urls_json = excluded.source_urls_json,
      query = excluded.query,
      fetched_count = excluded.fetched_count,
      added_count = excluded.added_count,
      status = excluded.status,
      error_message = excluded.error_message,
      duration_ms = excluded.duration_ms`
  ).run(
    record.id,
    record.timestamp,
    record.sourceLabel,
    JSON.stringify(record.sourceUrls),
    record.query,
    record.builder ?? null,
    record.area ?? null,
    run.model ? run.model.slice(0, 80) : null,
    record.fetchedCount,
    record.addedCount,
    record.status,
    record.errorMessage ?? null,
    record.durationMs ?? null,
    new Date().toISOString()
  );

  return record;
}

export function resetFeedRunsToBaseline(): FeedRunRecord[] {
  const db = getDb();
  db.exec('BEGIN');
  try {
    db.prepare(`DELETE FROM feed_runs WHERE id != ?`).run(INITIAL_BASELINE_RUN.id);
    db.prepare(
      `INSERT INTO feed_runs (
        id, timestamp, source_label, source_urls_json, query, builder, area,
        model, fetched_count, added_count, status, error_message, duration_ms, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING`
    ).run(
      INITIAL_BASELINE_RUN.id,
      INITIAL_BASELINE_RUN.timestamp,
      INITIAL_BASELINE_RUN.sourceLabel,
      JSON.stringify(INITIAL_BASELINE_RUN.sourceUrls),
      INITIAL_BASELINE_RUN.query,
      INITIAL_BASELINE_RUN.builder ?? null,
      INITIAL_BASELINE_RUN.area ?? null,
      'baseline-catalog',
      INITIAL_BASELINE_RUN.fetchedCount,
      INITIAL_BASELINE_RUN.addedCount,
      INITIAL_BASELINE_RUN.status,
      null,
      null,
      INITIAL_BASELINE_RUN.timestamp
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return listFeedRuns();
}

export function listLiveProjects(): PropertyProject[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT payload_json
       FROM feed_projects
       WHERE discovered_live = 1
       ORDER BY updated_at DESC`
    )
    .all();

  const projects: PropertyProject[] = [];
  for (const row of rows) {
    if (typeof row.payload_json !== 'string') continue;
    try {
      const parsed = JSON.parse(row.payload_json) as PropertyProject;
      if (parsed && typeof parsed.id === 'string' && typeof parsed.name === 'string') {
        projects.push(parsed);
      }
    } catch {
      // Skip malformed row
    }
  }
  return projects;
}

export function upsertLiveProjects(
  projects: PropertyProject[],
  feedRunId?: string
): number {
  if (!Array.isArray(projects) || projects.length === 0) return 0;
  const db = getDb();
  const nowIso = new Date().toISOString();
  const existingNamesRows = db
    .prepare(`SELECT LOWER(name) AS lname FROM feed_projects`)
    .all();
  const existingNames = new Set(
    existingNamesRows.map((r) => String(r.lname || '').toLowerCase())
  );

  let insertedCount = 0;

  db.exec('BEGIN');
  try {
    const stmt = db.prepare(`
      INSERT INTO feed_projects (
        id, builder, name, area, zone, status, rera_id,
        starting_price_inr, price_per_sqft, project_type, south_bengaluru,
        discovered_live, source_label, source_url, gathered_at, feed_run_id,
        payload_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        builder = excluded.builder,
        name = excluded.name,
        area = excluded.area,
        zone = excluded.zone,
        status = excluded.status,
        rera_id = excluded.rera_id,
        starting_price_inr = excluded.starting_price_inr,
        price_per_sqft = excluded.price_per_sqft,
        project_type = excluded.project_type,
        south_bengaluru = excluded.south_bengaluru,
        source_label = excluded.source_label,
        source_url = excluded.source_url,
        gathered_at = excluded.gathered_at,
        feed_run_id = COALESCE(excluded.feed_run_id, feed_projects.feed_run_id),
        payload_json = excluded.payload_json,
        updated_at = excluded.updated_at
    `);

    for (const p of projects) {
      if (!p || typeof p.id !== 'string' || typeof p.name !== 'string') continue;
      const cleanName = p.name.trim().toLowerCase();
      if (!cleanName) continue;
      const isNew = !existingNames.has(cleanName);
      if (isNew) {
        existingNames.add(cleanName);
        insertedCount += 1;
      }

      const storedProject: PropertyProject = {
        ...p,
        discoveredLive: true,
        gatheredAt: p.gatheredAt || nowIso.slice(0, 10),
      };

      stmt.run(
        storedProject.id.slice(0, 160),
        storedProject.builder.slice(0, 160),
        storedProject.name.slice(0, 200),
        storedProject.area.slice(0, 120),
        storedProject.zone.slice(0, 120),
        storedProject.status.slice(0, 60),
        storedProject.reraId.slice(0, 160),
        Math.max(0, Math.round(Number(storedProject.startingPriceInr) || 0)),
        Math.max(0, Math.round(Number(storedProject.pricePerSqft) || 0)),
        (storedProject.projectType ?? 'Apartment').slice(0, 40),
        storedProject.southBengaluru ? 1 : 0,
        (storedProject.sourceLabel ?? 'Live Web Search').slice(0, 200),
        storedProject.sourceUrl ? storedProject.sourceUrl.slice(0, 500) : null,
        storedProject.gatheredAt ?? nowIso.slice(0, 10),
        feedRunId ?? null,
        JSON.stringify(storedProject),
        nowIso,
        nowIso
      );
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return insertedCount;
}

export function deleteLiveProject(id: string): boolean {
  const db = getDb();
  const res = db
    .prepare(`DELETE FROM feed_projects WHERE id = ? AND discovered_live = 1`)
    .run(id);
  return res.changes > 0;
}

export function clearAllLiveProjects(): number {
  const db = getDb();
  const res = db.prepare(`DELETE FROM feed_projects WHERE discovered_live = 1`).run();
  return res.changes;
}

export function getFeedDbStats(): FeedDbStats {
  const db = getDb();
  const runsRow = db.prepare(`SELECT COUNT(*) AS cnt, MAX(timestamp) AS last_ts FROM feed_runs`).get();
  const projRow = db
    .prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN discovered_live = 1 THEN 1 ELSE 0 END) AS live_cnt,
              SUM(CASE WHEN discovered_live = 0 THEN 1 ELSE 0 END) AS base_cnt
       FROM feed_projects`
    )
    .get();
  const srcRow = db.prepare(`SELECT COUNT(*) AS cnt FROM feed_sources`).get();

  let dbSizeBytes = 0;
  try {
    dbSizeBytes = fs.statSync(DB_FILE).size;
  } catch {
    dbSizeBytes = 0;
  }

  return {
    dbPath: DB_RELATIVE_LABEL,
    dbSizeBytes,
    totalRuns: Number(runsRow?.cnt) || 0,
    totalProjects: Number(projRow?.total) || 0,
    baselineProjectsCount: Number(projRow?.base_cnt) || 0,
    liveProjectsCount: Number(projRow?.live_cnt) || 0,
    totalSources: Number(srcRow?.cnt) || 0,
    lastRunTimestamp:
      typeof runsRow?.last_ts === 'string' ? runsRow.last_ts : null,
  };
}
