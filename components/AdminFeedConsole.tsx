'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  RefreshCw,
  Loader2,
  Download,
  Copy,
  Check,
  ExternalLink,
  AlertCircle,
  Clock,
  Database,
  Globe,
  FileText,
  Trash2,
  Plus,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useEstate } from './EstateContext';
import { getStatusTextClass, type PropertyProject } from '@/lib/properties';
import {
  FEED_SOURCES,
  formatFeedTimestamp,
  formatRelativeTime,
  generateSourcesMarkdown,
  safeHostname,
  type FeedCategory,
} from '@/lib/feed-sources';

const BUILDER_OPTIONS = [
  'All Major Builders',
  'Prestige Group',
  'Sobha Limited',
  'Brigade Group',
  'Godrej Properties',
  'Puravankara Limited',
  'Embassy Group',
  'Assetz Property Group',
  'Sattva Group',
  'Mahindra Lifespaces',
  'Total Environment',
  'Shriram Properties',
  'SNN Estates',
  'Adarsh Developers',
  'Casagrand',
  'Concorde Group',
  'Century Real Estate',
];

const AREA_PRESETS = [
  'JP Nagar',
  'Kanakapura Road',
  'Bannerghatta Road',
  'Banashankari',
  'Begur',
  'Bommanahalli',
  'Singasandra',
  'Harlur',
  'Electronic City',
  'Bommasandra',
  'Attibele',
  'Sarjapur Road',
  'Whitefield',
  'Panathur',
  'Hebbal',
  'Devanahalli',
  'Yelahanka',
  'Hennur Road',
];

interface Citation {
  url: string;
  title?: string;
}

type CategoryFilter = 'All' | FeedCategory;
type DocTab = 'registry' | 'markdown';

export function AdminFeedConsole() {
  const {
    allProjects,
    liveProjects,
    addLiveProjects,
    removeLiveProject,
    clearLiveProjects,
    feedHistory,
    lastFeedRun,
    recordFeedRun,
    applyServerFeedRun,
    clearFeedHistory,
    dbStats,
    showToast,
  } = useEstate();

  const [builder, setBuilder] = useState('All Major Builders');
  const [area, setArea] = useState('Whitefield');
  const [customQuery, setCustomQuery] = useState('');
  const [count, setCount] = useState(5);
  const [autoMerge, setAutoMerge] = useState(true);
  const [useWebSearch, setUseWebSearch] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaExhausted, setQuotaExhausted] = useState(false);
  const [lastAttemptUsedSearch, setLastAttemptUsedSearch] = useState(true);
  const [lastResultsUsedSearch, setLastResultsUsedSearch] = useState(true);
  const [lastPullParams, setLastPullParams] = useState<{
    builder: string;
    area: string;
    query: string;
  } | null>(null);
  const [latestResults, setLatestResults] = useState<PropertyProject[]>([]);
  const [latestCitations, setLatestCitations] = useState<Citation[]>([]);

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [docTab, setDocTab] = useState<DocTab>('registry');
  const [copiedDoc, setCopiedDoc] = useState(false);
  const [provenanceFilter, setProvenanceFilter] = useState<'all' | 'baseline' | 'live'>('all');

  const existingNames = useMemo(
    () => new Set(allProjects.map((p) => p.name.toLowerCase())),
    [allProjects]
  );

  const sourcesMarkdown = useMemo(
    () => generateSourcesMarkdown(allProjects, feedHistory),
    [allProjects, feedHistory]
  );

  const sourceCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of allProjects) {
      const host = p.sourceUrl ? safeHostname(p.sourceUrl) : '';
      if (host) {
        map.set(host, (map.get(host) || 0) + 1);
      }
    }
    return map;
  }, [allProjects]);

  const filteredSources = useMemo(() => {
    if (categoryFilter === 'All') return FEED_SOURCES;
    return FEED_SOURCES.filter((s) => s.category === categoryFilter);
  }, [categoryFilter]);

  const filteredProvenance = useMemo(() => {
    if (provenanceFilter === 'live') return allProjects.filter((p) => p.discoveredLive);
    if (provenanceFilter === 'baseline') return allProjects.filter((p) => !p.discoveredLive);
    return allProjects;
  }, [allProjects, provenanceFilter]);

  const pullFeed = async (override?: {
    builder?: string;
    area?: string;
    query?: string;
    useWebSearch?: boolean;
  }) => {
    const reqBuilder = override?.builder ?? builder;
    const reqArea = override?.area ?? area;
    const reqQuery = override?.query ?? customQuery.trim();
    const reqUseSearch = override?.useWebSearch ?? useWebSearch;
    const queryLabel =
      reqQuery ||
      `${reqBuilder === 'All Major Builders' ? 'All Major Builders' : reqBuilder} · ${reqArea}`;

    setLastPullParams({ builder: reqBuilder, area: reqArea, query: reqQuery });
    setLastAttemptUsedSearch(reqUseSearch);
    setQuotaExhausted(false);
    setLoading(true);
    setError(null);
    const t0 = Date.now();

    try {
      const res = await fetch('/api/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          builder: reqBuilder === 'All Major Builders' ? '' : reqBuilder,
          area: reqArea,
          query: reqQuery || undefined,
          count,
          saveProjects: autoMerge,
          useWebSearch: reqUseSearch,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data?.error || 'Live feed pull failed. Please retry.';
        setError(msg);
        setQuotaExhausted(Boolean(data?.quotaExhausted || res.status === 429));
        if (data?.feedRun) {
          applyServerFeedRun(data.feedRun, data.stats);
        } else {
          recordFeedRun({
            timestamp: new Date().toISOString(),
            sourceLabel: reqUseSearch
              ? 'Google Search Grounding'
              : 'Gemini Model Knowledge (No Web Search)',
            sourceUrls: [],
            query: queryLabel,
            builder: reqBuilder,
            area: reqArea,
            fetchedCount: 0,
            addedCount: 0,
            status: 'error',
            errorMessage: msg,
            durationMs: Date.now() - t0,
          });
        }
        return;
      }

      const fetched: PropertyProject[] = Array.isArray(data.projects) ? data.projects : [];
      const citations: Citation[] = Array.isArray(data.citations) ? data.citations : [];
      setLatestResults(fetched);
      setLatestCitations(citations);
      setLastResultsUsedSearch(data?.usedWebSearch !== false);

      if (autoMerge && fetched.length > 0) {
        addLiveProjects(fetched, { skipPersist: true });
      }

      if (data?.feedRun) {
        applyServerFeedRun(data.feedRun, data.stats);
      } else {
        recordFeedRun({
          timestamp: data.gatheredAt || new Date().toISOString(),
          sourceLabel:
            data.sourcesSummary ||
            (reqUseSearch
              ? 'Google Search Grounding'
              : 'Gemini Model Knowledge (No Web Search)'),
          sourceUrls: citations.map((c) => c.url),
          query: data.query || queryLabel,
          builder: reqBuilder,
          area: reqArea,
          fetchedCount: fetched.length,
          addedCount: autoMerge ? fetched.length : 0,
          status: 'success',
          durationMs: typeof data.durationMs === 'number' ? data.durationMs : Date.now() - t0,
        });
      }

      if (!autoMerge && fetched.length > 0) {
        showToast(`Pulled ${fetched.length} projects for review`);
      }
    } catch {
      const msg = 'Network error reaching the backend feed endpoint.';
      setError(msg);
      recordFeedRun({
        timestamp: new Date().toISOString(),
        sourceLabel: reqUseSearch
          ? 'Google Search Grounding'
          : 'Gemini Model Knowledge (No Web Search)',
        sourceUrls: [],
        query: queryLabel,
        builder: reqBuilder,
        area: reqArea,
        fetchedCount: 0,
        addedCount: 0,
        status: 'error',
        errorMessage: msg,
        durationMs: Date.now() - t0,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([sourcesMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EstateGrid_Data_Feed_Sources_${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Downloaded property feed sources document (.md)');
  };

  const handleDownloadJson = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      lastFeedRun,
      sources: FEED_SOURCES,
      feedHistory,
      projects: allProjects.map((p) => ({
        id: p.id,
        name: p.name,
        builder: p.builder,
        area: p.area,
        reraId: p.reraId,
        status: p.status,
        startingPriceLabel: p.startingPriceLabel,
        pricePerSqft: p.pricePerSqft,
        sourceLabel: p.sourceLabel,
        sourceUrl: p.sourceUrl,
        discoveredLive: Boolean(p.discoveredLive),
        gatheredAt: p.gatheredAt,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EstateGrid_Feed_Audit_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported feed audit snapshot (.json)');
  };

  const handleCopyDoc = async () => {
    try {
      await navigator.clipboard.writeText(sourcesMarkdown);
      setCopiedDoc(true);
      showToast('Copied sources document to clipboard');
      setTimeout(() => setCopiedDoc(false), 2000);
    } catch {
      showToast('Unable to access clipboard in this browser');
    }
  };

  const successfulPulls = feedHistory.filter(
    (r) => r.status === 'success' || r.status === 'baseline'
  ).length;
  const baselineCount = allProjects.length - liveProjects.length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto w-full">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#006d35] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Administration · Feed Tracking &amp; Provenance
          </p>
          <h1 className="font-headline font-extrabold text-2xl sm:text-3xl text-[#0b1c30] tracking-tight mt-0.5">
            Feed Admin &amp; Data Sources
          </h1>
          <p className="text-sm text-[#444748] mt-1 max-w-2xl">
            Pull the latest live builder listings, audit when each feed was taken and which source supplied it, and export the complete property feed sources document.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyDoc}
            className="px-3.5 py-2 text-xs font-bold bg-white border border-[#c4c7c7]/60 text-[#0b1c30] hover:bg-[#eff4ff] rounded-sm transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            {copiedDoc ? <Check className="w-3.5 h-3.5 text-[#006d35]" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedDoc ? 'Copied' : 'Copy Doc'}
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="px-3.5 py-2 text-xs font-bold bg-white border border-[#c4c7c7]/60 text-[#0b1c30] hover:bg-[#eff4ff] rounded-sm transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="px-3.5 py-2 text-xs font-bold bg-black text-white hover:bg-[#1c1b1b] rounded-sm transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Download Sources Doc (.md)
          </button>
        </div>
      </div>

      {/* KPI / Last Feed Status Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-sm border border-[#c4c7c7]/40 shadow-sm space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#444748]">
            <span>Last Feed Taken</span>
            <Clock className="w-4 h-4 text-[#006d35]" />
          </div>
          <p className="font-headline font-extrabold text-lg text-[#0b1c30] tabular-nums leading-snug">
            {formatFeedTimestamp(lastFeedRun.timestamp)}
          </p>
          <p className="text-xs text-[#747878] tabular-nums">
            {formatRelativeTime(lastFeedRun.timestamp)} ·{' '}
            {lastFeedRun.status === 'baseline'
              ? 'Baseline Sync'
              : lastFeedRun.status === 'success'
              ? 'Synced OK'
              : 'Last attempt failed'}
          </p>
        </div>

        <div className="bg-white p-5 rounded-sm border border-[#c4c7c7]/40 shadow-sm space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#444748]">
            <span>Last Data Source</span>
            <Globe className="w-4 h-4 text-[#006d35]" />
          </div>
          <p
            className="font-headline font-extrabold text-base text-[#0b1c30] leading-snug truncate"
            title={lastFeedRun.sourceLabel}
          >
            {lastFeedRun.sourceLabel}
          </p>
          <p className="text-xs text-[#747878] truncate" title={lastFeedRun.query}>
            Scope: {lastFeedRun.query}
          </p>
        </div>

        <div className="bg-white p-5 rounded-sm border border-[#c4c7c7]/40 shadow-sm space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#444748]">
            <span>Tracked Inventory</span>
            <Database className="w-4 h-4 text-[#0b1c30]" />
          </div>
          <p className="font-headline font-extrabold text-2xl text-[#0b1c30] tabular-nums leading-none">
            {allProjects.length}
          </p>
          <p className="text-xs text-[#747878] tabular-nums">
            {baselineCount} baseline · {liveProjects.length} live-pulled
            {dbStats ? ` · SQLite (${Math.max(1, Math.round(dbStats.dbSizeBytes / 1024))} KB)` : ''}
          </p>
        </div>

        <div className="bg-white p-5 rounded-sm border border-[#c4c7c7]/40 shadow-sm space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#444748]">
            <span>Registered Feed Sources</span>
            <FileText className="w-4 h-4 text-[#0b1c30]" />
          </div>
          <p className="font-headline font-extrabold text-2xl text-[#0b1c30] tabular-nums leading-none">
            {FEED_SOURCES.length}
          </p>
          <p className="text-xs text-[#747878] tabular-nums">
            15 builders · 4 portals · 1 RERA · {successfulPulls} successful runs
          </p>
        </div>
      </div>

      {/* Pull Latest Data Feed Console */}
      <section className="bg-white rounded-sm border border-[#c4c7c7]/40 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#c4c7c7]/30 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline font-bold text-lg text-[#0b1c30]">
              Pull Latest Data Feed
            </h2>
            <p className="text-xs text-[#444748] mt-0.5">
              Fetch live residential listings from official builder sites, Karnataka RERA, and major property portals using Google Search grounding.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0b1c30] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={useWebSearch}
                onChange={(e) => setUseWebSearch(e.target.checked)}
                className="accent-[#006d35] w-3.5 h-3.5"
              />
              Use Google Search grounding
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0b1c30] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoMerge}
                onChange={(e) => setAutoMerge(e.target.checked)}
                className="accent-[#006d35] w-3.5 h-3.5"
              />
              Auto-merge new listings into inventory
            </label>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            pullFeed();
          }}
          className="p-5 sm:p-6 bg-[#eff4ff]/45 border-b border-[#c4c7c7]/25 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-3 space-y-1">
              <label className="block text-xs font-bold text-[#0b1c30]" htmlFor="adminBuilder">
                Builder
              </label>
              <select
                id="adminBuilder"
                value={builder}
                onChange={(e) => setBuilder(e.target.value)}
                className="w-full bg-white border border-[#c4c7c7]/60 rounded-sm py-2 px-3 text-xs font-medium focus:outline-none focus:border-black"
              >
                {BUILDER_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2 space-y-1">
              <label className="block text-xs font-bold text-[#0b1c30]" htmlFor="adminArea">
                Corridor / Area
              </label>
              <select
                id="adminArea"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full bg-white border border-[#c4c7c7]/60 rounded-sm py-2 px-3 text-xs font-medium focus:outline-none focus:border-black"
              >
                {AREA_PRESETS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-4 space-y-1">
              <label className="block text-xs font-bold text-[#0b1c30]" htmlFor="adminQuery">
                Optional Custom Search Query
              </label>
              <input
                id="adminQuery"
                type="text"
                value={customQuery}
                onChange={(e) => setCustomQuery(e.target.value)}
                placeholder="e.g. Latest RERA approved 3BHK launches in North Bengaluru"
                className="w-full bg-white border border-[#c4c7c7]/60 rounded-sm py-2 px-3 text-xs focus:outline-none focus:border-black placeholder:text-[#747878]"
              />
            </div>

            <div className="lg:col-span-1 space-y-1">
              <label className="block text-xs font-bold text-[#0b1c30]" htmlFor="adminCount">
                Limit
              </label>
              <select
                id="adminCount"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full bg-white border border-[#c4c7c7]/60 rounded-sm py-2 px-2.5 text-xs font-medium focus:outline-none focus:border-black"
              >
                <option value={3}>3</option>
                <option value={5}>5</option>
                <option value={8}>8</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#006d35] text-white px-4 py-2 text-xs font-bold rounded-sm hover:bg-[#005226] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 whitespace-nowrap h-[34px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Pulling Feed...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    Pull Latest Feed
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#747878] font-medium">Quick Corridor Pull:</span>
            {[
              'JP Nagar',
              'Kanakapura Road',
              'Bannerghatta Road',
              'Begur',
              'Harlur',
              'Whitefield',
              'Sarjapur Road',
              'Hebbal',
            ].map(
              (preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setArea(preset);
                    setBuilder('All Major Builders');
                    setCustomQuery('');
                    pullFeed({ builder: 'All Major Builders', area: preset, query: '' });
                  }}
                  className="px-2.5 py-1 bg-white border border-[#c4c7c7]/60 hover:border-black text-[#0b1c30] rounded-sm font-medium transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  {preset}
                </button>
              )
            )}
          </div>
        </form>

        {/* Latest Pull Error / Output */}
        {(error || latestResults.length > 0) && (
          <div className="p-5 sm:p-6 space-y-4">
            {error && (
              <div className="p-4 bg-[#ffdad6]/50 border border-[#ba1a1a]/30 rounded-sm flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs text-[#93000a]">
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Feed pull failed (logged in audit history)</p>
                    <p className="mt-0.5 leading-relaxed">{error}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => pullFeed(lastPullParams ?? undefined)}
                    className="px-3 py-1.5 bg-white border border-[#ba1a1a]/40 text-[#93000a] hover:bg-[#ffdad6]/60 rounded-sm font-bold flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Retry
                  </button>
                  {lastAttemptUsedSearch && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setUseWebSearch(false);
                        pullFeed({ ...(lastPullParams ?? {}), useWebSearch: false });
                      }}
                      className={`px-3 py-1.5 rounded-sm font-bold whitespace-nowrap disabled:opacity-50 ${
                        quotaExhausted
                          ? 'bg-black text-white hover:bg-[#1c1b1b]'
                          : 'bg-[#0b1c30] text-white hover:bg-black'
                      }`}
                    >
                      Retry without Web Search
                    </button>
                  )}
                </div>
              </div>
            )}

            {latestResults.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#444748]">
                  <span>
                    Latest pull returned <strong className="text-[#0b1c30]">{latestResults.length}</strong> listings from{' '}
                    <strong className="text-[#0b1c30]">{lastFeedRun.sourceLabel}</strong>
                    {!lastResultsUsedSearch && (
                      <span className="text-[#747878]"> · verify RERA IDs &amp; pricing</span>
                    )}
                  </span>
                  {latestCitations.length > 0 && (
                    <div className="flex flex-wrap items-center gap-3">
                      {latestCitations.slice(0, 4).map((c) => (
                        <a
                          key={c.url}
                          href={c.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#006d35] font-semibold hover:underline flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          {safeHostname(c.url)}
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {latestResults.map((item) => {
                    const inInventory = existingNames.has(item.name.toLowerCase());
                    return (
                      <div
                        key={item.id}
                        className="p-4 border border-[#c4c7c7]/40 rounded-sm bg-[#f8f9ff]/60 flex flex-col justify-between gap-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-[#006d35] truncate">
                              {item.builder} · {item.area}
                            </p>
                            <h3 className="text-sm font-bold text-[#0b1c30] truncate">
                              {item.name}
                            </h3>
                            <p className="text-[11px] font-mono text-[#747878] truncate">
                              {item.reraId}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded-sm whitespace-nowrap shrink-0 ${getStatusTextClass(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs pt-2 border-t border-[#c4c7c7]/25">
                          <span className="font-semibold text-[#0b1c30] tabular-nums">
                            {item.startingPriceLabel} · ₹{item.pricePerSqft.toLocaleString('en-IN')}/sq.ft
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            {item.sourceUrl && (
                              <a
                                href={item.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#006d35] hover:underline font-semibold"
                              >
                                Source
                              </a>
                            )}
                            <button
                              type="button"
                              disabled={inInventory}
                              onClick={() => addLiveProjects([item])}
                              className={`px-2.5 py-1 rounded-sm font-bold flex items-center gap-1 text-[11px] ${
                                inInventory
                                  ? 'bg-[#8df9a8]/55 text-[#005226]'
                                  : 'bg-black text-white hover:bg-[#1c1b1b]'
                              }`}
                            >
                              {inInventory ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  Added
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3 h-3" />
                                  Add
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Feed Pull History Audit Log */}
      <section className="bg-white rounded-sm border border-[#c4c7c7]/40 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#c4c7c7]/30 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline font-bold text-lg text-[#0b1c30]">
              Feed Pull History
            </h2>
            <p className="text-xs text-[#444748] mt-0.5">
              Timestamped SQLite log showing when every feed was taken, which source responded, and how many projects were added.
              {dbStats ? ` Stored in ${dbStats.dbPath} (${dbStats.totalRuns} run${dbStats.totalRuns === 1 ? '' : 's'}, ${dbStats.totalProjects} projects).` : ''}
            </p>
          </div>
          {feedHistory.length > 1 && (
            <button
              type="button"
              onClick={clearFeedHistory}
              className="px-3 py-1.5 text-xs font-semibold text-[#747878] hover:text-[#ba1a1a] border border-[#c4c7c7]/50 rounded-sm transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Log
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-[#eff4ff]/60 border-b border-[#c4c7c7]/30 text-[11px] font-bold text-[#444748]">
                <th className="py-3 px-5">Timestamp</th>
                <th className="py-3 px-4">Data Source</th>
                <th className="py-3 px-4">Scope / Query</th>
                <th className="py-3 px-4 text-right">Fetched</th>
                <th className="py-3 px-4 text-right">Added</th>
                <th className="py-3 px-4 text-right">Duration</th>
                <th className="py-3 px-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c4c7c7]/25 text-xs">
              {feedHistory.map((run) => (
                <tr key={run.id} className="hover:bg-[#f8f9ff]">
                  <td className="py-3.5 px-5 font-mono text-[#0b1c30] tabular-nums whitespace-nowrap">
                    <div>{formatFeedTimestamp(run.timestamp)}</div>
                    <div className="text-[11px] font-sans text-[#747878]">
                      {formatRelativeTime(run.timestamp)}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-[#0b1c30]">{run.sourceLabel}</div>
                    {run.sourceUrls.length > 0 && (
                      <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 mt-0.5">
                        {run.sourceUrls.slice(0, 3).map((u) => (
                          <a
                            key={u}
                            href={u}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-[#006d35] hover:underline inline-flex items-center gap-0.5"
                          >
                            {safeHostname(u)}
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        ))}
                        {run.sourceUrls.length > 3 && (
                          <span className="text-[11px] text-[#747878]">
                            +{run.sourceUrls.length - 3} more
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-[#444748] max-w-xs">
                    <div className="truncate" title={run.query}>
                      {run.query}
                    </div>
                    {run.errorMessage && (
                      <div className="text-[11px] text-[#ba1a1a] mt-0.5 line-clamp-2">
                        {run.errorMessage}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#0b1c30]">
                    {run.fetchedCount}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#006d35] font-semibold">
                    {run.addedCount}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#747878] whitespace-nowrap">
                    {typeof run.durationMs === 'number'
                      ? `${(run.durationMs / 1000).toFixed(1)}s`
                      : '—'}
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <span
                      className={`inline-block px-2 py-0.5 text-[11px] font-bold rounded-sm ${
                        run.status === 'success'
                          ? 'bg-[#8df9a8]/65 text-[#005226]'
                          : run.status === 'baseline'
                          ? 'bg-[#e5eeff] text-[#0b1c30]'
                          : 'bg-[#ffdad6] text-[#93000a]'
                      }`}
                    >
                      {run.status === 'success'
                        ? 'Synced'
                        : run.status === 'baseline'
                        ? 'Baseline'
                        : 'Failed'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Property Feed Sources Document */}
      <section className="bg-white rounded-sm border border-[#c4c7c7]/40 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#c4c7c7]/30 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-headline font-bold text-lg text-[#0b1c30]">
              Property Feed Sources Document
            </h2>
            <p className="text-xs text-[#444748] mt-0.5">
              Canonical registry of all regulatory portals, builder sites, market aggregators, and live search pipelines.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center border border-[#c4c7c7]/60 rounded-sm overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => setDocTab('registry')}
                className={`px-3 py-1.5 whitespace-nowrap transition-colors ${
                  docTab === 'registry'
                    ? 'bg-black text-white font-bold'
                    : 'bg-white text-[#444748] hover:bg-[#eff4ff] font-medium'
                }`}
              >
                Structured Registry
              </button>
              <button
                type="button"
                onClick={() => setDocTab('markdown')}
                className={`px-3 py-1.5 whitespace-nowrap transition-colors ${
                  docTab === 'markdown'
                    ? 'bg-black text-white font-bold'
                    : 'bg-white text-[#444748] hover:bg-[#eff4ff] font-medium'
                }`}
              >
                Markdown Doc (.md)
              </button>
            </div>
          </div>
        </div>

        {docTab === 'registry' ? (
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {(
                [
                  'All',
                  'Regulatory Registry',
                  'Official Builder',
                  'Market Portal',
                  'Live Search Engine',
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-sm border transition-colors whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-black text-white border-black font-bold'
                      : 'bg-white text-[#444748] border-[#c4c7c7]/60 hover:bg-[#eff4ff] font-medium'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredSources.map((src) => {
                const countForHost = sourceCounts.get(safeHostname(src.url)) || 0;
                return (
                  <div
                    key={src.id}
                    className="p-4 border border-[#c4c7c7]/40 rounded-sm bg-[#f8f9ff]/40 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#006d35]">
                          {src.category}
                        </span>
                        <span className="text-[11px] font-mono text-[#747878] tabular-nums">
                          {countForHost > 0 ? `${countForHost} linked` : src.refreshCadence}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#0b1c30]">{src.name}</h3>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-[#006d35] hover:underline inline-flex items-center gap-1 break-all"
                      >
                        {safeHostname(src.url)}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                      <p className="text-xs text-[#444748] leading-relaxed pt-1">
                        {src.notes}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-[#c4c7c7]/25 space-y-1 text-[11px] text-[#444748]">
                      <div>
                        <span className="font-semibold text-[#0b1c30]">Coverage:</span> {src.coverage}
                      </div>
                      <div>
                        <span className="font-semibold text-[#0b1c30]">Method:</span> {src.syncMethod}
                      </div>
                      <div>
                        <span className="font-semibold text-[#0b1c30]">Fields:</span>{' '}
                        {src.dataPoints.join(' · ')}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#444748]">
              <span>
                Live-generated Markdown preview (<code className="font-mono text-[#0b1c30]">docs/DATA_FEED_SOURCES.md</code> schema + current pull history &amp; {allProjects.length} projects)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyDoc}
                  className="px-2.5 py-1 border border-[#c4c7c7]/60 rounded-sm font-semibold hover:bg-[#eff4ff] flex items-center gap-1"
                >
                  {copiedDoc ? <Check className="w-3 h-3 text-[#006d35]" /> : <Copy className="w-3 h-3" />}
                  Copy
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="px-2.5 py-1 bg-black text-white rounded-sm font-semibold hover:bg-[#1c1b1b] flex items-center gap-1"
                >
                  <Download className="w-3 h-3" />
                  Download .md
                </button>
              </div>
            </div>
            <pre className="p-4 bg-[#0b1c30] text-[#dce9ff] rounded-sm text-xs font-mono leading-relaxed overflow-x-auto max-h-[460px] overflow-y-auto custom-scrollbar whitespace-pre">
              {sourcesMarkdown}
            </pre>
          </div>
        )}
      </section>

      {/* Per-Project Provenance Audit Table */}
      <section className="bg-white rounded-sm border border-[#c4c7c7]/40 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#c4c7c7]/30 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-headline font-bold text-lg text-[#0b1c30]">
              Per-Project Source Provenance
            </h2>
            <p className="text-xs text-[#444748] mt-0.5">
              Every project currently loaded in EstateGrid mapped to its originating feed source, K-RERA ID, and date gathered.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center border border-[#c4c7c7]/60 rounded-sm overflow-hidden text-xs">
              {(
                [
                  { id: 'all', label: `All (${allProjects.length})` },
                  { id: 'baseline', label: `Baseline (${baselineCount})` },
                  { id: 'live', label: `Live Pulled (${liveProjects.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setProvenanceFilter(tab.id)}
                  className={`px-3 py-1.5 whitespace-nowrap transition-colors ${
                    provenanceFilter === tab.id
                      ? 'bg-black text-white font-bold'
                      : 'bg-white text-[#444748] hover:bg-[#eff4ff] font-medium'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {liveProjects.length > 0 && (
              <button
                type="button"
                onClick={clearLiveProjects}
                className="px-3 py-1.5 text-xs font-semibold text-[#ba1a1a] border border-[#ba1a1a]/30 hover:bg-[#ffdad6]/40 rounded-sm whitespace-nowrap"
              >
                Clear Live ({liveProjects.length})
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-[#eff4ff]/60 border-b border-[#c4c7c7]/30 text-[11px] font-bold text-[#444748]">
                <th className="py-3 px-5">Project</th>
                <th className="py-3 px-4">Builder</th>
                <th className="py-3 px-4">K-RERA Registration</th>
                <th className="py-3 px-4">Feed Source</th>
                <th className="py-3 px-4">Gathered</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c4c7c7]/25 text-xs">
              {filteredProvenance.map((p) => (
                <tr key={p.id} className="hover:bg-[#f8f9ff]">
                  <td className="py-3 px-5">
                    <Link
                      href={`/floor-plans?project=${p.id}&sku=${p.defaultSku}`}
                      className="font-bold text-[#0b1c30] hover:underline"
                    >
                      {p.name}
                    </Link>
                    <div className="text-[11px] text-[#747878]">{p.area}</div>
                  </td>
                  <td className="py-3 px-4 text-[#444748]">{p.builder}</td>
                  <td className="py-3 px-4 font-mono text-[11px] text-[#0b1c30] break-all">
                    {p.reraId}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-[#0b1c30]">
                        {p.sourceLabel || 'Catalog Baseline'}
                      </span>
                      {p.discoveredLive && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 bg-[#8df9a8]/55 text-[#005226] rounded-sm">
                          Live
                        </span>
                      )}
                    </div>
                    {p.sourceUrl && (
                      <a
                        href={p.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-[#006d35] hover:underline inline-flex items-center gap-1"
                      >
                        {safeHostname(p.sourceUrl)}
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-[#444748] whitespace-nowrap tabular-nums">
                    {p.gatheredAt || '—'}
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap">
                    {p.discoveredLive ? (
                      <button
                        type="button"
                        onClick={() => removeLiveProject(p.id)}
                        className="text-[#747878] hover:text-[#ba1a1a] inline-flex items-center gap-1 text-xs font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#747878]">Core</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
