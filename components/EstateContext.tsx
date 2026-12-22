'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { PROPERTIES, type SkuType } from '@/lib/properties';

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

interface EstateContextValue {
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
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
}

const DEFAULT_COMPARE = ['prestige-park-grove', 'sobha-neopolis', 'brigade-valencia'];
const DEFAULT_SAVED = ['prestige-park-grove', 'sobha-royal-crest'];

const EstateContext = createContext<EstateContextValue | undefined>(undefined);

export function EstateProvider({ children }: { children: React.ReactNode }) {
  const [globalSearch, setGlobalSearch] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>(DEFAULT_COMPARE);
  const [savedIds, setSavedIds] = useState<string[]>(DEFAULT_SAVED);
  const [visits, setVisits] = useState<SiteVisit[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const c = localStorage.getItem('estategrid_compare');
        const s = localStorage.getItem('estategrid_saved');
        const v = localStorage.getItem('estategrid_visits');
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
      } catch {
        // Ignore storage access errors
      } finally {
        setHydrated(true);
      }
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
    } catch {
      // Ignore storage quota errors
    }
  }, [compareIds, savedIds, visits, hydrated]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const addToCompare = useCallback(
    (id: string) => {
      setCompareIds((prev) => {
        if (prev.includes(id)) return prev;
        if (prev.length >= 4) {
          showToast('Comparison supports up to 4 projects. Remove one first.');
          return prev;
        }
        const prop = PROPERTIES.find((p) => p.id === id);
        if (prop) showToast(`Added ${prop.name} to comparison`);
        return [...prev, id];
      });
    },
    [showToast]
  );

  const removeFromCompare = useCallback(
    (id: string) => {
      setCompareIds((prev) => {
        const prop = PROPERTIES.find((p) => p.id === id);
        if (prop) showToast(`Removed ${prop.name} from comparison`);
        return prev.filter((item) => item !== id);
      });
    },
    [showToast]
  );

  const toggleCompare = useCallback(
    (id: string) => {
      setCompareIds((prev) => {
        if (prev.includes(id)) {
          const prop = PROPERTIES.find((p) => p.id === id);
          if (prop) showToast(`Removed ${prop.name} from comparison`);
          return prev.filter((item) => item !== id);
        }
        if (prev.length >= 4) {
          showToast('Comparison supports up to 4 projects. Remove one first.');
          return prev;
        }
        const prop = PROPERTIES.find((p) => p.id === id);
        if (prop) showToast(`Added ${prop.name} to comparison`);
        return [...prev, id];
      });
    },
    [showToast]
  );

  const toggleSaved = useCallback(
    (id: string) => {
      setSavedIds((prev) => {
        const prop = PROPERTIES.find((p) => p.id === id);
        if (prev.includes(id)) {
          if (prop) showToast(`Removed ${prop.name} from saved list`);
          return prev.filter((item) => item !== id);
        }
        if (prop) showToast(`Saved ${prop.name}`);
        return [...prev, id];
      });
    },
    [showToast]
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
