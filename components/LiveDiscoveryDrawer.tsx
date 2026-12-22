'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Globe,
  Loader2,
  Plus,
  Check,
  ExternalLink,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useEstate } from './EstateContext';
import { getStatusTextClass, type PropertyProject } from '@/lib/properties';
import { formatFeedTimestamp } from '@/lib/feed-sources';
import Link from 'next/link';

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

function safeHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function LiveDiscoveryDrawer() {
  const {
    discoveryOpen,
    setDiscoveryOpen,
    allProjects,
    addLiveProjects,
    liveProjects,
    clearLiveProjects,
    lastFeedRun,
    recordFeedRun,
    applyServerFeedRun,
  } = useEstate();

  const [builder, setBuilder] = useState('All Major Builders');
  const [area, setArea] = useState('Whitefield');
  const [customQuery, setCustomQuery] = useState('');
  const [count, setCount] = useState(5);
  const [useWebSearch, setUseWebSearch] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaExhausted, setQuotaExhausted] = useState(false);
  const [lastAttemptUsedSearch, setLastAttemptUsedSearch] = useState(true);
  const [lastResultsUsedSearch, setLastResultsUsedSearch] = useState(true);
  const [results, setResults] = useState<PropertyProject[]>([]);
  const [citations, setCitations] = useState<Citation[]>([]);
  const [lastQuery, setLastQuery] = useState<string | null>(null);
  const [lastTime, setLastTime] = useState<string | null>(null);

  useEffect(() => {
    if (!discoveryOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setDiscoveryOpen(false);
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [discoveryOpen, setDiscoveryOpen]);

  const existingNames = new Set(allProjects.map((p) => p.name.toLowerCase()));

  const runDiscovery = async (e?: React.FormEvent, overrideUseSearch?: boolean) => {
    if (e) e.preventDefault();
    const reqUseSearch = overrideUseSearch ?? useWebSearch;
    setLastAttemptUsedSearch(reqUseSearch);
    setQuotaExhausted(false);
    setLoading(true);
    setError(null);
    const t0 = Date.now();
    const queryLabel =
      customQuery.trim() ||
      `${builder === 'All Major Builders' ? 'All Major Builders' : builder} · ${area}`;

    try {
      const res = await fetch('/api/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          builder: builder === 'All Major Builders' ? '' : builder,
          area,
          query: customQuery.trim() || undefined,
          count,
          saveProjects: false,
          useWebSearch: reqUseSearch,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data?.error || 'Live search failed. Please retry.';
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
            builder,
            area,
            fetchedCount: 0,
            addedCount: 0,
            status: 'error',
            errorMessage: msg,
            durationMs: Date.now() - t0,
          });
        }
        return;
      }

      const fetchedProjects: PropertyProject[] = Array.isArray(data.projects) ? data.projects : [];
      const fetchedCitations: Citation[] = Array.isArray(data.citations) ? data.citations : [];
      setResults(fetchedProjects);
      setCitations(fetchedCitations);
      setLastResultsUsedSearch(data?.usedWebSearch !== false);
      setLastQuery(data.query || '');
      setLastTime(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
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
          sourceUrls: fetchedCitations.map((c) => c.url),
          query: data.query || queryLabel,
          builder,
          area,
          fetchedCount: fetchedProjects.length,
          addedCount: 0,
          status: 'success',
          durationMs: typeof data.durationMs === 'number' ? data.durationMs : Date.now() - t0,
        });
      }
    } catch {
      const msg = 'Network error reaching the backend discovery endpoint.';
      setError(msg);
      recordFeedRun({
        timestamp: new Date().toISOString(),
        sourceLabel: reqUseSearch
          ? 'Google Search Grounding'
          : 'Gemini Model Knowledge (No Web Search)',
        sourceUrls: [],
        query: queryLabel,
        builder,
        area,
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

  const addableResults = results.filter(
    (r) => !existingNames.has(r.name.toLowerCase())
  );

  return (
    <AnimatePresence>
      {discoveryOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDiscoveryOpen(false)}
            className="fixed inset-0 bg-black/40 z-40"
          />
          <motion.div
            initial={{ x: 560 }}
            animate={{ x: 0 }}
            exit={{ x: 560 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-y-0 right-0 w-full max-w-xl bg-white border-l border-[#c4c7c7]/40 shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="p-6 border-b border-[#c4c7c7]/30 flex items-start justify-between gap-4 shrink-0">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#006d35]">
                  <Globe className="w-3.5 h-3.5" />
                  <span>Real-Time Web &amp; RERA Sourcing</span>
                </div>
                <h2 className="font-headline font-extrabold text-lg text-[#0b1c30] mt-0.5">
                  Gather Live Builder Inventory
                </h2>
                <p className="text-xs text-[#444748] mt-0.5">
                  Query official builder sites, Karnataka RERA, and property portals in real time via Google Search grounding.
                </p>
                <p className="text-[11px] text-[#747878] mt-1.5">
                  Last feed: <strong className="text-[#0b1c30]">{formatFeedTimestamp(lastFeedRun.timestamp)}</strong> · {lastFeedRun.sourceLabel}{' '}
                  <Link
                    href="/admin"
                    onClick={() => setDiscoveryOpen(false)}
                    className="text-[#006d35] font-semibold hover:underline ml-1"
                  >
                    Open Feed Admin
                  </Link>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDiscoveryOpen(false)}
                aria-label="Close live data gatherer"
                className="p-1.5 text-[#444748] hover:text-black hover:bg-[#eff4ff] rounded-sm shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form
              onSubmit={runDiscovery}
              className="p-6 border-b border-[#c4c7c7]/25 bg-[#eff4ff]/50 space-y-4 shrink-0"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#0b1c30]" htmlFor="discBuilder">
                    Builder
                  </label>
                  <select
                    id="discBuilder"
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

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#0b1c30]" htmlFor="discArea">
                    Corridor / Area
                  </label>
                  <select
                    id="discArea"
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
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-9 space-y-1">
                  <label className="block text-xs font-bold text-[#0b1c30]" htmlFor="discQuery">
                    Optional Custom Search Query
                  </label>
                  <input
                    id="discQuery"
                    type="text"
                    value={customQuery}
                    onChange={(e) => setCustomQuery(e.target.value)}
                    placeholder="e.g. Ready to move 3BHK near Hebbal or Assetz new launches"
                    className="w-full bg-white border border-[#c4c7c7]/60 rounded-sm py-2 px-3 text-xs focus:outline-none focus:border-black placeholder:text-[#747878]"
                  />
                </div>
                <div className="sm:col-span-3 space-y-1">
                  <label className="block text-xs font-bold text-[#0b1c30]" htmlFor="discCount">
                    Results
                  </label>
                  <select
                    id="discCount"
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                    className="w-full bg-white border border-[#c4c7c7]/60 rounded-sm py-2 px-3 text-xs font-medium focus:outline-none focus:border-black"
                  >
                    <option value={3}>3</option>
                    <option value={5}>5</option>
                    <option value={8}>8</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#0b1c30] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={useWebSearch}
                    onChange={(e) => setUseWebSearch(e.target.checked)}
                    className="accent-[#006d35] w-3.5 h-3.5"
                  />
                  Use Google Search grounding
                  {!useWebSearch && (
                    <span className="font-normal text-[#747878]">(model knowledge only)</span>
                  )}
                </label>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={loading}
                    className="bg-black text-white px-4 py-2.5 text-xs font-bold rounded-sm hover:bg-[#1c1b1b] disabled:opacity-60 transition-colors flex items-center gap-2 whitespace-nowrap"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        {useWebSearch ? 'Searching Live Sites...' : 'Gathering Listings...'}
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-3.5 h-3.5" />
                        {useWebSearch ? 'Gather Live Data' : 'Gather Without Search'}
                      </>
                    )}
                  </button>

                  {liveProjects.length > 0 && (
                    <button
                      type="button"
                      onClick={clearLiveProjects}
                      className="text-xs font-semibold text-[#747878] hover:text-[#ba1a1a] transition-colors"
                    >
                      Clear {liveProjects.length} added live project{liveProjects.length === 1 ? '' : 's'}
                    </button>
                  )}
                </div>
              </div>
            </form>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
              {error && (
                <div className="p-4 bg-[#ffdad6]/50 border border-[#ba1a1a]/30 rounded-sm space-y-3 text-xs text-[#93000a]">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Could not gather live data</p>
                      <p className="mt-0.5 leading-relaxed">{error}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pl-6">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => runDiscovery(undefined, lastAttemptUsedSearch)}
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
                          runDiscovery(undefined, false);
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

              {!loading && results.length === 0 && !error && (
                <div className="py-10 text-center space-y-2 border border-dashed border-[#c4c7c7]/60 rounded-sm px-6">
                  <Globe className="w-7 h-7 text-[#747878] mx-auto" />
                  <p className="text-sm font-bold text-[#0b1c30]">
                    Ready to source live listings
                  </p>
                  <p className="text-xs text-[#444748] leading-relaxed">
                    Your SQLite-backed catalog currently includes {allProjects.length} verified Bengaluru projects across 15 reputed builders. Run a search above to pull additional live projects with grounded web citations.
                  </p>
                </div>
              )}

              {results.length > 0 && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-[#444748]">
                      Found <strong className="text-[#0b1c30]">{results.length}</strong>{' '}
                      {lastResultsUsedSearch ? 'live results' : 'model-knowledge listings'}
                      {lastTime ? ` · ${lastTime}` : ''}
                      {lastQuery ? ` · "${lastQuery}"` : ''}
                      {!lastResultsUsedSearch && (
                        <span className="block text-[11px] text-[#747878] mt-0.5">
                          No live web search used — please verify RERA IDs &amp; pricing.
                        </span>
                      )}
                    </div>
                    {addableResults.length > 0 && (
                      <button
                        type="button"
                        onClick={() => addLiveProjects(addableResults)}
                        className="bg-[#006d35] text-white px-3 py-1.5 text-xs font-bold rounded-sm hover:bg-[#005226] transition-colors flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add All ({addableResults.length})
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {results.map((item) => {
                      const alreadyAdded = existingNames.has(item.name.toLowerCase());
                      return (
                        <div
                          key={item.id}
                          className="p-4 border border-[#c4c7c7]/45 rounded-sm bg-white space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#006d35]">
                                {item.builder} · {item.area}
                              </p>
                              <h3 className="text-sm font-bold text-[#0b1c30] truncate">
                                {item.name}
                              </h3>
                              <p className="text-[11px] font-mono text-[#747878] mt-0.5 truncate">
                                RERA: {item.reraId}
                              </p>
                            </div>
                            <span
                              className={`px-2 py-0.5 text-[11px] font-bold rounded-sm whitespace-nowrap shrink-0 ${getStatusTextClass(
                                item.status
                              )}`}
                            >
                              {item.status}
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-2 text-xs py-2 border-y border-[#c4c7c7]/20">
                            <div>
                              <span className="text-[10px] text-[#747878] block">Price Range</span>
                              <span className="font-semibold text-[#0b1c30] tabular-nums">
                                {item.priceRangeLabel}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] text-[#747878] block">Rate / Sq.Ft</span>
                              <span className="font-mono font-semibold text-[#0b1c30] tabular-nums">
                                ₹{item.pricePerSqft.toLocaleString('en-IN')}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] text-[#747878] block">Possession</span>
                              <span className="font-semibold text-[#0b1c30]">
                                {item.completion}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="text-[#444748]">
                              {item.skus.join(' · ')}
                              {item.landArea ? ` · ${item.landArea}` : ''}
                            </span>

                            <div className="flex items-center gap-2 shrink-0">
                              {item.sourceUrl && (
                                <a
                                  href={item.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#006d35] font-semibold hover:underline flex items-center gap-1"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  Source
                                </a>
                              )}
                              <button
                                type="button"
                                disabled={alreadyAdded}
                                onClick={() => addLiveProjects([item])}
                                className={`px-3 py-1.5 rounded-sm font-bold flex items-center gap-1 transition-colors ${
                                  alreadyAdded
                                    ? 'bg-[#8df9a8]/50 text-[#005226]'
                                    : 'bg-black text-white hover:bg-[#1c1b1b]'
                                }`}
                              >
                                {alreadyAdded ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    In Inventory
                                  </>
                                ) : (
                                  <>
                                    <Plus className="w-3.5 h-3.5" />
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

              {/* Grounded Source Links */}
              {citations.length > 0 && (
                <div className="pt-4 border-t border-[#c4c7c7]/30 space-y-2">
                  <p className="text-xs font-bold text-[#444748]">
                    Grounded Web Sources ({citations.length})
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                    {citations.slice(0, 8).map((c) => (
                      <a
                        key={c.url}
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#006d35] hover:underline flex items-center gap-1 max-w-full truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {c.title || safeHostname(c.url)}
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
