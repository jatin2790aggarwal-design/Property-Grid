'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { PROPERTIES, type PropertyProject, type SkuType } from '@/lib/properties';
import { INITIAL_BASELINE_RUN, type FeedRunRecord } from '@/lib/feed-sources';

export interface SiteVisit {
  id: string;
  projectId: string;
  projectName: string;
  sku: SkuType;
  date: string;
  slot: string;
  visitorName: string;
  phone: string;
}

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

interface EstateContextValue {
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  allProjects: PropertyProject[];
  liveProjects: PropertyProject[];
  addLiveProjects: (items: PropertyProject[], options?: { skipPersist?: boolean }) => number;
  removeLiveProject: (id: string) => void;
  clearLiveProjects: () => void;
  compareIds: string[];
  toggleCompare: (id: string) => void;
  addToCompare: (id: string) => void;
  removeFromCompare: (id: string) => void;
  savedIds: string[];
  toggleSaved: (id: string) => void;
  visits: SiteVisit[];
  addVisit: (visit: Omit<SiteVisit, 'id'>) => void;
  removeVisit: (id: string) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  savedDrawerOpen: boolean;
  setSavedDrawerOpen: (open: boolean) => void;
  discoveryOpen: boolean;
  setDiscoveryOpen: (open: boolean) => void;
  feedHistory: FeedRunRecord[];
  lastFeedRun: FeedRunRecord;
  recordFeedRun: (run: Omit<FeedRunRecord, 'id'>) => void;
  applyServerFeedRun: (run: FeedRunRecord, stats?: FeedDbStats) => void;
  clearFeedHistory: () => void;
  dbStats: FeedDbStats | null;
}

const DEFAULT_COMPARE = ['prestige-park-grove', 'sobha-neopolis', 'brigade-valencia'];
const DEFAULT_SAVED = ['prestige-park-grove', 'sobha-royal-crest'];

const EstateContext = createContext<EstateContextValue | undefined>(undefined);

export function EstateProvider({ children }: { children: React.ReactNode }) {
  const [globalSearch, setGlobalSearch] = useState('');
  const [liveProjects, setLiveProjects] = useState<PropertyProject[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>(DEFAULT_COMPARE);
  const [savedIds, setSavedIds] = useState<string[]>(DEFAULT_SAVED);
  const [visits, setVisits] = useState<SiteVisit[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [discoveryOpen, setDiscoveryOpen] = useState(false);
  const [feedHistory, setFeedHistory] = useState<FeedRunRecord[]>([INITIAL_BASELINE_RUN]);
  const [dbStats, setDbStats] = useState<FeedDbStats | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const c = localStorage.getItem('estategrid_compare');
        const s = localStorage.getItem('estategrid_saved');
        const v = localStorage.getItem('estategrid_visits');
        const l = localStorage.getItem('estategrid_live_projects');
        const fh = localStorage.getItem('estategrid_feed_history');
        if (c) {
          const parsed = JSON.parse(c);
          if (Array.isArray(parsed) && parsed.length > 0) setCompareIds(parsed);
        }
        if (s) {
          const parsed = JSON.parse(s);
          if (Array.isArray(parsed)) setSavedIds(parsed);
        }
        if (v) {
          const parsed = JSON.parse(v);
          if (Array.isArray(parsed)) setVisits(parsed);
        }
        if (l) {
          const parsed = JSON.parse(l);
          if (Array.isArray(parsed)) setLiveProjects(parsed);
        }
        if (fh) {
          const parsed = JSON.parse(fh);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const refreshed = parsed.map((item: FeedRunRecord) =>
              item && item.id === INITIAL_BASELINE_RUN.id && item.status === 'baseline'
                ? INITIAL_BASELINE_RUN
                : item
            );
            setFeedHistory(refreshed);
          }
        }
      } catch {
        // Ignore storage access errors
      } finally {
        setHydrated(true);
      }
    });

    // Hydrate feeds & live projects from SQLite database
    fetch('/api/feeds')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.feedRuns) && data.feedRuns.length > 0) {
          setFeedHistory(data.feedRuns);
        }
        if (Array.isArray(data.liveProjects)) {
          setLiveProjects(data.liveProjects);
        }
        if (data.stats) {
          setDbStats(data.stats);
        }
      })
      .catch(() => {
        // Keep localStorage state if backend is momentarily unreachable
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem('estategrid_compare', JSON.stringify(compareIds));
      localStorage.setItem('estategrid_saved', JSON.stringify(savedIds));
      localStorage.setItem('estategrid_visits', JSON.stringify(visits));
      localStorage.setItem('estategrid_live_projects', JSON.stringify(liveProjects));
      localStorage.setItem('estategrid_feed_history', JSON.stringify(feedHistory));
    } catch {
      // Ignore storage quota errors
    }
  }, [compareIds, savedIds, visits, liveProjects, feedHistory, hydrated]);

  const allProjects = useMemo(() => {
    const baseNames = new Set(PROPERTIES.map((p) => p.name.toLowerCase()));
    const dedupedLive = liveProjects.filter(
      (lp) => !baseNames.has(lp.name.toLowerCase())
    );
    return [...dedupedLive, ...PROPERTIES];
  }, [liveProjects]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const addLiveProjects = useCallback(
    (items: PropertyProject[], options?: { skipPersist?: boolean }) => {
      const existingIds = new Set([
        ...PROPERTIES.map((p) => p.id),
        ...liveProjects.map((p) => p.id),
      ]);
      const existingNames = new Set([
        ...PROPERTIES.map((p) => p.name.toLowerCase()),
        ...liveProjects.map((p) => p.name.toLowerCase()),
      ]);
      const fresh = items.filter((item) => {
        const isDup =
          existingIds.has(item.id) || existingNames.has(item.name.toLowerCase());
        if (!isDup) {
          existingIds.add(item.id);
          existingNames.add(item.name.toLowerCase());
        }
        return !isDup;
      });

      if (fresh.length > 0) {
        setLiveProjects((prev) => {
          const prevIds = new Set(prev.map((p) => p.id));
          const prevNames = new Set(prev.map((p) => p.name.toLowerCase()));
          const unique = fresh.filter(
            (item) => !prevIds.has(item.id) && !prevNames.has(item.name.toLowerCase())
          );
          return unique.length > 0 ? [...unique, ...prev] : prev;
        });
        if (!options?.skipPersist) {
          fetch('/api/feeds', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'upsert_projects', projects: fresh }),
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
              if (data?.stats) setDbStats(data.stats);
            })
            .catch(() => {
              // Local state already updated
            });
        }
        showToast(
          `Added ${fresh.length} live-sourced project${fresh.length === 1 ? '' : 's'} to inventory`
        );
      } else {
        showToast('Those projects are already in your inventory');
      }
      return fresh.length;
    },
    [liveProjects, showToast]
  );

  const removeLiveProject = useCallback(
    (id: string) => {
      setLiveProjects((prev) => prev.filter((p) => p.id !== id));
      setCompareIds((prev) => prev.filter((c) => c !== id));
      setSavedIds((prev) => prev.filter((s) => s !== id));
      fetch(`/api/feeds?scope=project&id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.stats) setDbStats(data.stats);
        })
        .catch(() => {
          // Local state already updated
        });
      showToast('Removed live project');
    },
    [showToast]
  );

  const clearLiveProjects = useCallback(() => {
    setLiveProjects([]);
    fetch('/api/feeds?scope=live', { method: 'DELETE' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.stats) setDbStats(data.stats);
      })
      .catch(() => {
        // Local state already updated
      });
    showToast('Cleared live-sourced projects');
  }, [showToast]);

  const applyServerFeedRun = useCallback((run: FeedRunRecord, stats?: FeedDbStats) => {
    setFeedHistory((prev) => {
      const rest = prev.filter((item) => item.id !== run.id);
      return [run, ...rest].slice(0, 60);
    });
    if (stats) {
      setDbStats(stats);
    }
  }, []);

  const recordFeedRun = useCallback((run: Omit<FeedRunRecord, 'id'>) => {
    const entry: FeedRunRecord = {
      ...run,
      id: `feed-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };
    setFeedHistory((prev) => [entry, ...prev].slice(0, 60));
    fetch('/api/feeds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'record_run', run: entry }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.stats) setDbStats(data.stats);
      })
      .catch(() => {
        // Local state already updated
      });
  }, []);

  const clearFeedHistory = useCallback(() => {
    setFeedHistory([INITIAL_BASELINE_RUN]);
    fetch('/api/feeds?scope=history', { method: 'DELETE' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.feedRuns) && data.feedRuns.length > 0) {
          setFeedHistory(data.feedRuns);
        }
        if (data?.stats) setDbStats(data.stats);
      })
      .catch(() => {
        // Local state already updated
      });
    showToast('Feed history reset to baseline record');
  }, [showToast]);

  const lastFeedRun = feedHistory[0] ?? INITIAL_BASELINE_RUN;

  const addToCompare = useCallback(
    (id: string) => {
      setCompareIds((prev) => {
        if (prev.includes(id)) return prev;
        if (prev.length >= 4) {
          showToast('Comparison supports up to 4 projects. Remove one first.');
          return prev;
        }
        const prop = allProjects.find((p) => p.id === id);
        if (prop) showToast(`Added ${prop.name} to comparison`);
        return [...prev, id];
      });
    },
    [allProjects, showToast]
  );

  const removeFromCompare = useCallback(
    (id: string) => {
      setCompareIds((prev) => {
        const prop = allProjects.find((p) => p.id === id);
        if (prop) showToast(`Removed ${prop.name} from comparison`);
        return prev.filter((item) => item !== id);
      });
    },
    [allProjects, showToast]
  );

  const toggleCompare = useCallback(
    (id: string) => {
      setCompareIds((prev) => {
        if (prev.includes(id)) {
          const prop = allProjects.find((p) => p.id === id);
          if (prop) showToast(`Removed ${prop.name} from comparison`);
          return prev.filter((item) => item !== id);
        }
        if (prev.length >= 4) {
          showToast('Comparison supports up to 4 projects. Remove one first.');
          return prev;
        }
        const prop = allProjects.find((p) => p.id === id);
        if (prop) showToast(`Added ${prop.name} to comparison`);
        return [...prev, id];
      });
    },
    [allProjects, showToast]
  );

  const toggleSaved = useCallback(
    (id: string) => {
      setSavedIds((prev) => {
        const prop = allProjects.find((p) => p.id === id);
        if (prev.includes(id)) {
          if (prop) showToast(`Removed ${prop.name} from saved list`);
          return prev.filter((item) => item !== id);
        }
        if (prop) showToast(`Saved ${prop.name}`);
        return [...prev, id];
      });
    },
    [allProjects, showToast]
  );

  const addVisit = useCallback(
    (visit: Omit<SiteVisit, 'id'>) => {
      const entry: SiteVisit = { ...visit, id: `visit-${Date.now()}` };
      setVisits((prev) => [entry, ...prev]);
      showToast(`Site visit scheduled for ${visit.projectName}`);
    },
    [showToast]
  );

  const removeVisit = useCallback(
    (id: string) => {
      setVisits((prev) => prev.filter((v) => v.id !== id));
      showToast('Site visit cancelled');
    },
    [showToast]
  );

  return (
    <EstateContext.Provider
      value={{
        globalSearch,
        setGlobalSearch,
        allProjects,
        liveProjects,
        addLiveProjects,
        removeLiveProject,
        clearLiveProjects,
        compareIds,
        toggleCompare,
        addToCompare,
        removeFromCompare,
        savedIds,
        toggleSaved,
        visits,
        addVisit,
        removeVisit,
        toastMessage,
        showToast,
        savedDrawerOpen,
        setSavedDrawerOpen,
        discoveryOpen,
        setDiscoveryOpen,
        feedHistory,
        lastFeedRun,
        recordFeedRun,
        applyServerFeedRun,
        clearFeedHistory,
        dbStats,
      }}
    >
      {children}
    </EstateContext.Provider>
  );
}

export function useEstate() {
  const ctx = useContext(EstateContext);
  if (!ctx) throw new Error('useEstate must be used inside EstateProvider');
  return ctx;
}
