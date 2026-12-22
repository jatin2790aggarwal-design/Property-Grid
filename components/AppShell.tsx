'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  Map,
  ArrowLeftRight,
  DraftingCompass,
  Landmark,
  Search,
  Bell,
  Bookmark,
  HelpCircle,
  Menu,
  X,
  Trash2,
  Calendar,
  ExternalLink,
  Database,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useEstate } from './EstateContext';
import { INITIAL_NOTIFICATIONS } from '@/lib/properties';
import { formatFeedTimestamp } from '@/lib/feed-sources';
import { LiveDiscoveryDrawer } from './LiveDiscoveryDrawer';

const NAV_ITEMS = [
  { href: '/', label: 'Property Projects', icon: Building2 },
  { href: '/map', label: 'Geo-Map Explorer', icon: Map },
  { href: '/compare', label: 'Compare Properties', icon: ArrowLeftRight },
  { href: '/floor-plans', label: 'Floor Plans', icon: DraftingCompass },
  { href: '/builders', label: 'Builders Directory', icon: Landmark },
];

const PAGE_TITLES: Record<string, string> = {
  '/': 'Property Projects',
  '/map': 'Geo-Map Explorer',
  '/compare': 'Compare Properties',
  '/floor-plans': 'Floor Plans',
  '/builders': 'Builders Directory',
  '/admin': 'Feed Admin',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    globalSearch,
    setGlobalSearch,
    allProjects,
    compareIds,
    savedIds,
    toggleSaved,
    visits,
    removeVisit,
    toastMessage,
    savedDrawerOpen,
    setSavedDrawerOpen,
    lastFeedRun,
  } = useEstate();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notifRead, setNotifRead] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const pageTitle = PAGE_TITLES[pathname] || 'EstateGrid';
  const savedProperties = allProjects.filter((p) => savedIds.includes(p.id));

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setHelpOpen(false);
        setSavedDrawerOpen(false);
        setMobileNavOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [setSavedDrawerOpen]);

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="p-6 flex flex-col gap-1">
        <Link
          href="/"
          onClick={() => setMobileNavOpen(false)}
          className="text-black font-headline font-extrabold text-xl tracking-tight whitespace-nowrap"
        >
          EstateGrid
        </Link>
        <p className="text-[#444748] text-xs font-medium tracking-wide">
          Property Discovery &amp; Inventory
        </p>
      </div>

      <nav className="mt-2 flex-1 px-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          const showCompareCount = item.href === '/compare' && compareIds.length > 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileNavOpen(false)}
              className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-sm text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-black text-white'
                  : 'text-[#444748] hover:bg-[#dce9ff] hover:text-[#0b1c30]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={isActive ? 2.2 : 1.75} />
                <span className="truncate">{item.label}</span>
              </span>
              {showCompareCount && (
                <span
                  className={`text-[11px] font-mono tabular-nums ${
                    isActive ? 'text-white/75' : 'text-[#444748]'
                  }`}
                >
                  {compareIds.length}
                </span>
              )}
            </Link>
          );
        })}
        <div className="pt-4 mt-4 border-t border-[#c4c7c7]/30 space-y-1">
          <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#747878]">
            Administration
          </p>
          <Link
            href="/admin"
            onClick={() => setMobileNavOpen(false)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm font-medium transition-colors whitespace-nowrap ${
              pathname.startsWith('/admin')
                ? 'bg-black text-white'
                : 'text-[#444748] hover:bg-[#dce9ff] hover:text-[#0b1c30]'
            }`}
          >
            <Database
              className="w-[18px] h-[18px] shrink-0"
              strokeWidth={pathname.startsWith('/admin') ? 2.2 : 1.75}
            />
            <span className="truncate">Feed Admin</span>
          </Link>
          <div className="px-3 pt-1.5 text-[11px] leading-snug text-[#747878]">
            <p className="font-semibold text-[#444748] truncate" title={lastFeedRun.sourceLabel}>
              {lastFeedRun.sourceLabel}
            </p>
            <p className="tabular-nums">{formatFeedTimestamp(lastFeedRun.timestamp)}</p>
          </div>
        </div>
      </nav>

      <div className="p-4 border-t border-[#c4c7c7]/30 flex items-center gap-3">
        <img
          src="/images/avatar-alex.jpg"
          alt="Alex Morgan"
          referrerPolicy="no-referrer"
          className="w-9 h-9 rounded-full object-cover bg-[#d3e4fe] shrink-0"
        />
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#0b1c30] truncate">Alex Morgan</p>
          <p className="text-[11px] text-[#444748] truncate">Buyer Account</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f8f9ff] text-[#0b1c30]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 min-h-screen bg-[#eff4ff] border-r border-[#c4c7c7]/30 flex-col shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-black/40 z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 w-64 bg-[#eff4ff] border-r border-[#c4c7c7]/30 z-50 lg:hidden"
            >
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="absolute top-4 right-3 p-1.5 text-[#444748] hover:text-black rounded-sm"
              >
                <X className="w-5 h-5" />
              </button>
              {SidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-[#c4c7c7]/30 flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-30 shrink-0 gap-4">
          <div className="flex items-center gap-3 sm:gap-6 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#444748] hover:text-black rounded-sm"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-headline font-bold text-base sm:text-lg text-black whitespace-nowrap shrink-0">
              {pageTitle}
            </span>
            <div className="relative flex-1 max-w-md hidden sm:block">
              <Search className="w-4 h-4 text-[#444748] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search builders, areas, RERA ID, or BHKs..."
                className="w-full bg-[#eff4ff] border border-transparent focus:border-[#000000]/30 rounded-sm py-2 pl-9 pr-8 text-sm text-[#0b1c30] placeholder:text-[#747878] focus:outline-none transition-colors"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#444748] hover:text-black"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setNotifRead(true);
                }}
                aria-label="Notifications"
                className="p-2 text-[#444748] hover:text-black hover:bg-[#eff4ff] rounded-sm transition-colors relative"
              >
                <Bell className="w-[18px] h-[18px]" />
                {!notifRead && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#ba1a1a] rounded-full border border-white" />
                )}
              </button>
              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-80 bg-white border border-[#c4c7c7]/50 rounded-sm shadow-lg p-4 z-50"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-[#c4c7c7]/30">
                      <h3 className="text-sm font-bold text-[#0b1c30]">Inventory Updates</h3>
                      <span className="text-xs text-[#444748]">3 updates</span>
                    </div>
                    <div className="divide-y divide-[#c4c7c7]/20">
                      {INITIAL_NOTIFICATIONS.map((n) => (
                        <div key={n.id} className="py-3 space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#0b1c30]">{n.title}</p>
                            <span className="text-[11px] text-[#747878] whitespace-nowrap">{n.time}</span>
                          </div>
                          <p className="text-xs text-[#444748] leading-relaxed">{n.body}</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => setSavedDrawerOpen(true)}
              aria-label="Saved properties and site visits"
              className="p-2 text-[#444748] hover:text-black hover:bg-[#eff4ff] rounded-sm transition-colors flex items-center gap-1.5"
            >
              <Bookmark className="w-[18px] h-[18px]" />
              {savedIds.length > 0 && (
                <span className="text-xs font-mono font-semibold text-[#0b1c30] tabular-nums hidden sm:inline">
                  {savedIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              aria-label="Buyer guide and help"
              className="p-2 text-[#444748] hover:text-black hover:bg-[#eff4ff] rounded-sm transition-colors"
            >
              <HelpCircle className="w-[18px] h-[18px]" />
            </button>

            <div className="h-7 w-px bg-[#c4c7c7]/40 hidden sm:block" />
            <img
              src="/images/avatar-alex.jpg"
              alt="User Profile"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-[#c4c7c7]/60 shrink-0 hidden sm:block"
            />
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 min-w-0">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Saved Properties & Scheduled Visits Drawer */}
      <AnimatePresence>
        {savedDrawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSavedDrawerOpen(false)}
              className="fixed inset-0 bg-black/35 z-40"
            />
            <motion.div
              initial={{ x: 400 }}
              animate={{ x: 0 }}
              exit={{ x: 400 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 right-0 w-full max-w-md bg-white border-l border-[#c4c7c7]/40 shadow-xl z-50 flex flex-col"
            >
              <div className="p-6 border-b border-[#c4c7c7]/30 flex items-center justify-between">
                <div>
                  <h2 className="font-headline font-bold text-lg text-[#0b1c30]">Saved &amp; Visits</h2>
                  <p className="text-xs text-[#444748]">
                    {savedProperties.length} saved · {visits.length} scheduled visits
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSavedDrawerOpen(false)}
                  aria-label="Close saved drawer"
                  className="p-2 text-[#444748] hover:text-black rounded-sm hover:bg-[#eff4ff]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                <section className="space-y-3">
                  <h3 className="text-xs font-bold text-[#444748]">Saved Projects</h3>
                  {savedProperties.length === 0 ? (
                    <p className="text-sm text-[#747878] py-4 border border-dashed border-[#c4c7c7]/60 rounded-sm text-center">
                      No saved projects yet. Bookmark any listing to track it here.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {savedProperties.map((p) => (
                        <div
                          key={p.id}
                          className="p-4 border border-[#c4c7c7]/40 rounded-sm flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <p className="text-xs text-[#006d35] font-semibold">{p.builder}</p>
                            <Link
                              href={`/floor-plans?project=${p.id}&sku=${p.defaultSku}`}
                              onClick={() => setSavedDrawerOpen(false)}
                              className="text-sm font-bold text-[#0b1c30] hover:underline block truncate"
                            >
                              {p.name}
                            </Link>
                            <p className="text-xs text-[#444748]">
                              {p.area} · {p.startingPriceLabel} · {p.status}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleSaved(p.id)}
                            aria-label={`Remove ${p.name}`}
                            className="p-1.5 text-[#747878] hover:text-[#ba1a1a] rounded-sm shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="space-y-3 pt-4 border-t border-[#c4c7c7]/30">
                  <h3 className="text-xs font-bold text-[#444748]">Scheduled Site Visits</h3>
                  {visits.length === 0 ? (
                    <p className="text-sm text-[#747878] py-4 border border-dashed border-[#c4c7c7]/60 rounded-sm text-center">
                      Schedule a tour from any floor plan page.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {visits.map((v) => (
                        <div
                          key={v.id}
                          className="p-4 bg-[#eff4ff] border border-[#c4c7c7]/30 rounded-sm flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <p className="text-sm font-bold text-[#0b1c30]">{v.projectName}</p>
                            <p className="text-xs text-[#444748] flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-[#006d35]" />
                              {v.date} · {v.slot}
                            </p>
                            <p className="text-xs text-[#444748]">
                              {v.sku} · {v.visitorName}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeVisit(v.id)}
                            aria-label="Cancel visit"
                            className="text-xs font-semibold text-[#ba1a1a] hover:underline shrink-0"
                          >
                            Cancel
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Help Modal */}
      <AnimatePresence>
        {helpOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHelpOpen(false)}
              className="fixed inset-0 bg-black/40 z-40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
            >
              <div className="bg-white border border-[#c4c7c7]/50 rounded-sm shadow-xl w-full max-w-lg p-6 space-y-5 pointer-events-auto">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-headline font-extrabold text-lg text-[#0b1c30]">
                      EstateGrid Buyer Guide
                    </h2>
                    <p className="text-xs text-[#444748] mt-0.5">
                      Navigate inventory, floor plans, and INR financing estimates.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHelpOpen(false)}
                    aria-label="Close help dialog"
                    className="p-1.5 text-[#444748] hover:text-black rounded-sm"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-3 text-sm text-[#444748] divide-y divide-[#c4c7c7]/25">
                  <div className="pb-3">
                    <p className="font-bold text-[#0b1c30]">1. Discover &amp; Filter Projects</p>
                    <p className="text-xs mt-1 leading-relaxed">
                      Filter residential projects by readiness status, corridor, builder, or BHK configuration across the dashboard table and interactive map.
                    </p>
                  </div>
                  <div className="py-3">
                    <p className="font-bold text-[#0b1c30]">2. Inspect Blueprints &amp; INR Costs</p>
                    <p className="text-xs mt-1 leading-relaxed">
                      Open any floor plan to switch SKUs, zoom the blueprint, highlight room dimensions, and model monthly EMI plus state stamp duty.
                    </p>
                  </div>
                  <div className="pt-3">
                    <p className="font-bold text-[#0b1c30]">3. Compare up to 4 Shortlisted Projects</p>
                    <p className="text-xs mt-1 leading-relaxed">
                      Add projects from the dashboard or map to compare price per sq.ft, possession timelines, RERA IDs, and transit links side by side.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <a
                    href="https://maps.google.com/?q=Bengaluru"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[#006d35] hover:underline flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Bengaluru on Google Maps
                  </a>
                  <button
                    type="button"
                    onClick={() => setHelpOpen(false)}
                    className="bg-black text-white px-4 py-2 text-xs font-bold rounded-sm hover:bg-[#1c1b1b] transition-colors"
                  >
                    Got It
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Live Web Data Gathering Drawer */}
      <LiveDiscoveryDrawer />

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-6 right-6 z-50 bg-black text-white px-4 py-3 rounded-sm shadow-lg text-xs font-medium"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
