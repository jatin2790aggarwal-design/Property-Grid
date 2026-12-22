import { NextRequest, NextResponse } from 'next/server';
import {
  clearAllLiveProjects,
  deleteLiveProject,
  getFeedDbStats,
  insertFeedRun,
  listFeedRuns,
  listLiveProjects,
  resetFeedRunsToBaseline,
  upsertLiveProjects,
} from '@/lib/db';
import type { PropertyProject } from '@/lib/properties';

export const runtime = 'nodejs';

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function GET() {
  try {
    const feedRuns = listFeedRuns(60);
    const liveProjects = listLiveProjects();
    const stats = getFeedDbStats();
    return NextResponse.json({ feedRuns, liveProjects, stats });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to load feed database.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const action = typeof body.action === 'string' ? body.action : '';

    if (action === 'record_run') {
      const r = body.run;
      if (!r || typeof r !== 'object') {
        return NextResponse.json(
          { error: 'Invalid feed run payload.' },
          { status: 400 }
        );
      }

      const status =
        r.status === 'success' || r.status === 'error' ? r.status : 'baseline';
      const sourceUrls = Array.isArray(r.sourceUrls)
        ? r.sourceUrls.filter(
            (u: unknown): u is string => typeof u === 'string' && isValidHttpUrl(u)
          )
        : [];

      const saved = insertFeedRun({
        id: typeof r.id === 'string' ? r.id : undefined,
        timestamp:
          typeof r.timestamp === 'string' ? r.timestamp : new Date().toISOString(),
        sourceLabel:
          typeof r.sourceLabel === 'string' && r.sourceLabel.trim()
            ? r.sourceLabel.trim()
            : 'Google Search Grounding',
        sourceUrls,
        query:
          typeof r.query === 'string' && r.query.trim()
            ? r.query.trim()
            : 'Live Feed Pull',
        builder: typeof r.builder === 'string' ? r.builder : undefined,
        area: typeof r.area === 'string' ? r.area : undefined,
        fetchedCount: Number(r.fetchedCount) || 0,
        addedCount: Number(r.addedCount) || 0,
        status,
        errorMessage:
          typeof r.errorMessage === 'string' ? r.errorMessage : undefined,
        durationMs:
          typeof r.durationMs === 'number' ? r.durationMs : undefined,
      });

      return NextResponse.json({
        feedRun: saved,
        feedRuns: listFeedRuns(60),
        stats: getFeedDbStats(),
      });
    }

    if (action === 'upsert_projects') {
      const projects = Array.isArray(body.projects)
        ? (body.projects as PropertyProject[]).filter(
            (p) => p && typeof p.id === 'string' && typeof p.name === 'string'
          )
        : [];
      const sanitized = projects.slice(0, 25).map((p) => ({
        ...p,
        sourceUrl:
          typeof p.sourceUrl === 'string' && isValidHttpUrl(p.sourceUrl)
            ? p.sourceUrl
            : undefined,
      }));
      const feedRunId =
        typeof body.feedRunId === 'string' ? body.feedRunId.slice(0, 100) : undefined;
      const insertedCount = upsertLiveProjects(sanitized, feedRunId);

      return NextResponse.json({
        insertedCount,
        liveProjects: listLiveProjects(),
        stats: getFeedDbStats(),
      });
    }

    return NextResponse.json(
      { error: 'Unsupported action. Use "record_run" or "upsert_projects".' },
      { status: 400 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to write to feed database.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const scope = req.nextUrl.searchParams.get('scope') || '';
    const id = req.nextUrl.searchParams.get('id') || '';

    if (scope === 'history') {
      const feedRuns = resetFeedRunsToBaseline();
      return NextResponse.json({ feedRuns, stats: getFeedDbStats() });
    }

    if (scope === 'live') {
      const removed = clearAllLiveProjects();
      return NextResponse.json({
        removed,
        liveProjects: listLiveProjects(),
        stats: getFeedDbStats(),
      });
    }

    if (scope === 'project' && id) {
      const deleted = deleteLiveProject(id.slice(0, 160));
      return NextResponse.json({
        deleted,
        liveProjects: listLiveProjects(),
        stats: getFeedDbStats(),
      });
    }

    return NextResponse.json(
      { error: 'Invalid delete scope. Use history, live, or project with id.' },
      { status: 400 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to update feed database.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
