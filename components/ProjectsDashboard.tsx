'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Map as MapIcon,
  MapPin,
  Plus,
  Minus,
  TrendingUp,
  BadgeCheck,
  Filter,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  ArrowLeftRight,
  Check,
  ExternalLink,
  Globe,
  X,
} from 'lucide-react';
import {
  AREAS,
  getBuilderBadgeClass,
  getStatusDotClass,
  type PropertyProject,
} from '@/lib/properties';
import { useEstate } from './EstateContext';
import { formatFeedTimestamp } from '@/lib/feed-sources';

type StatusTab = 'All' | 'South Bengaluru' | 'Ready to Move' | 'Under Construction';

const PAGE_SIZE = 4;

const BAR_DATA_UNITS = [38, 46, 54, 72, 62, 82, 96];
const BAR_DATA_READY = [54, 62, 44, 72, 64, 82, 94];

export function ProjectsDashboard() {
  const {
    allProjects,
    liveProjects,
    globalSearch,
    compareIds,
    toggleCompare,
    savedIds,
    toggleSaved,
    setDiscoveryOpen,
    lastFeedRun,
  } = useEstate();

  const [statusTab, setStatusTab] = useState<StatusTab>('All');
  const [selectedArea, setSelectedArea] = useState<string>('All');
  const [areaMenuOpen, setAreaMenuOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [activePinId, setActivePinId] = useState<string | null>(null);
  const pinPopupRef = useRef<HTMLDivElement>(null);
  const areaMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      if (
        activePinId &&
        pinPopupRef.current &&
        !pinPopupRef.current.contains(target) &&
        !target.closest('[data-map-pin="true"]')
      ) {
        setActivePinId(null);
      }

      if (
        areaMenuOpen &&
        areaMenuRef.current &&
        !areaMenuRef.current.contains(target)
      ) {
        setAreaMenuOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setActivePinId(null);
        setAreaMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activePinId, areaMenuOpen]);

  const availableAreas = useMemo(() => {
    const dynamic = Array.from(new Set(allProjects.map((p) => p.area)));
    const merged = Array.from(new Set([...AREAS.slice(1), ...dynamic]));
    return ['All', ...merged];
  }, [allProjects]);

  const metrics = useMemo(() => {
    const totalUnits = allProjects.reduce((sum, p) => sum + p.unitsLeft, 0);
    const readyUnits = allProjects
      .filter((p) => p.status === 'Ready to Move' || p.status === 'Nearing Possession')
      .reduce((sum, p) => sum + p.unitsLeft, 0);
    const avgPsf = Math.round(
      allProjects.reduce((sum, p) => sum + p.pricePerSqft, 0) / Math.max(1, allProjects.length)
    );
    const uniqueAreas = new Set(allProjects.map((p) => p.area)).size;
    return {
      totalUnits,
      readyUnits,
      readyPct: Math.round((readyUnits / Math.max(1, totalUnits)) * 100),
      avgPsf,
      uniqueAreas,
      readyProjects: allProjects.filter(
        (p) => p.status === 'Ready to Move' || p.status === 'Nearing Possession'
      ).length,
      buildingProjects: allProjects.filter(
        (p) => p.status === 'Under Construction' || p.status === 'New Launch'
      ).length,
    };
  }, [allProjects]);

  const filteredProjects = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return allProjects.filter((p) => {
      const matchStatus =
        statusTab === 'All' ||
        (statusTab === 'South Bengaluru'
          ? Boolean(p.southBengaluru) ||
            /south|jp nagar|kanakapura|banashankari|bannerghatta|begur|bommanahalli|singasandra|harlur|electronic|bommasandra|attibele/i.test(
              `${p.zone} ${p.area}`
            )
          : statusTab === 'Ready to Move'
          ? p.status === 'Ready to Move' || p.status === 'Nearing Possession'
          : p.status === 'Under Construction' || p.status === 'New Launch');
      const matchArea = selectedArea === 'All' || p.area === selectedArea;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.builder.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q) ||
        p.reraId.toLowerCase().includes(q) ||
        p.skus.some((s) => s.toLowerCase().includes(q));
      return matchStatus && matchArea && matchSearch;
    });
  }, [allProjects, globalSearch, statusTab, selectedArea]);

  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedProjects = filteredProjects.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const mapPins = allProjects.filter((p) => p.featuredInMap);
  const activePin: PropertyProject | null = activePinId
    ? allProjects.find((p) => p.id === activePinId) || null
    : null;

  const handleStatusChange = (tab: StatusTab) => {
    setStatusTab(tab);
    setPage(1);
  };

  const handleAreaChange = (area: string) => {
    setSelectedArea(area);
    setAreaMenuOpen(false);
    setPage(1);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto w-full">
      {/* Top Half: Map & Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 8 Cols: Interactive Map */}
        <div className="lg:col-span-8 bg-white rounded-sm overflow-hidden relative border border-[#c4c7c7]/35 shadow-sm min-h-[380px] lg:min-h-[470px]">
          <div className="absolute inset-0 bg-[#d3e4fe] overflow-hidden">
            <img
              src="/images/bengaluru-map.jpg"
              alt="Bengaluru area map showing builder property locations"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover grayscale-[55%] opacity-85 transition-transform duration-300 ease-out"
              style={{ transform: `scale(${zoom})` }}
            />

            {/* Cluster Chips */}
            <Link
              href="/map?builder=Prestige+Group"
              style={{ left: '24%', top: '34%' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 bg-black/15 rounded-full flex items-center justify-center hover:scale-105 transition-transform z-10"
              title="14 projects in North-West corridor"
            >
              <span className="bg-black text-white text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full tabular-nums">
                14
              </span>
            </Link>

            <Link
              href="/map?builder=Sobha+Limited"
              style={{ left: '64%', top: '44%' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-9 h-9 bg-[#006d35]/20 rounded-full flex items-center justify-center hover:scale-105 transition-transform z-10"
              title="08 projects in East corridor"
            >
              <span className="bg-[#006d35] text-white text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded-full tabular-nums">
                08
              </span>
            </Link>

            {/* Interactive Property Pins */}
            {mapPins.map((pin) => {
              const isSelected = activePin?.id === pin.id;
              const isReady =
                pin.status === 'Ready to Move' || pin.status === 'Nearing Possession';
              return (
                <button
                  key={pin.id}
                  type="button"
                  data-map-pin="true"
                  onClick={() =>
                    setActivePinId((prev) => (prev === pin.id ? null : pin.id))
                  }
                  style={{ left: `${pin.mapX}%`, top: `${pin.mapY}%` }}
                  aria-label={`Select ${pin.name} in ${pin.area}`}
                  className={`absolute -translate-x-1/2 -translate-y-full z-20 transition-transform duration-150 ${
                    isSelected ? 'scale-115 z-30' : 'hover:scale-110'
                  }`}
                >
                  <div
                    className={`p-1.5 rounded-full border-2 border-white shadow-md ${
                      isSelected
                        ? 'bg-black text-white'
                        : isReady
                        ? 'bg-[#006d35] text-white'
                        : 'bg-[#1c1b1b] text-white'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Map Legend Overlay */}
          <div className="absolute top-4 left-4 z-20 bg-white/95 backdrop-blur-sm px-4 py-3 border border-[#c4c7c7]/40 shadow-sm rounded-sm">
            <h2 className="text-xs font-bold text-[#0b1c30] tracking-tight mb-2">
              Area &amp; Builder Map
            </h2>
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-[#444748]">
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-[#006d35]" />
                Ready / Nearing ({metrics.readyProjects})
              </span>
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-[#d97706]" />
                Building / Launch ({metrics.buildingProjects})
              </span>
            </div>
          </div>

          {/* Top-Right Google Maps Link */}
          <Link
            href="/map"
            className="hidden sm:flex absolute top-4 right-4 z-20 items-center gap-2 bg-white/95 backdrop-blur-sm px-3 py-2 border border-[#c4c7c7]/40 shadow-sm rounded-sm text-xs font-semibold text-[#0b1c30] hover:bg-[#eff4ff] transition-colors whitespace-nowrap"
          >
            <MapIcon className="w-3.5 h-3.5 text-black" />
            Explore Full Map
          </Link>

          {/* Bottom-Left Active Pin Info Card (shown only after clicking a pin) */}
          {activePin && (
            <div
              ref={pinPopupRef}
              className="absolute bottom-4 left-4 z-20 bg-white/95 backdrop-blur-sm border border-[#c4c7c7]/50 shadow-md rounded-sm p-3.5 w-[270px] sm:w-72 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#006d35] truncate">
                    {activePin.builder}
                  </p>
                  <p className="text-sm font-bold text-[#0b1c30] truncate">
                    {activePin.name}
                  </p>
                  <p className="text-xs text-[#444748] truncate">
                    {activePin.area} · {activePin.skus.slice(0, 3).join(', ')}
                  </p>
                </div>
                <div className="flex items-start gap-1.5 shrink-0">
                  <span className="text-xs font-mono font-semibold text-[#0b1c30] tabular-nums whitespace-nowrap pt-0.5">
                    {activePin.startingPriceLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActivePinId(null)}
                    aria-label="Close site details"
                    className="p-0.5 text-[#747878] hover:text-black rounded-sm"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#c4c7c7]/25 text-xs">
                <span className="text-[#444748] truncate">{activePin.completion}</span>
                <Link
                  href={`/floor-plans?project=${activePin.id}&sku=${activePin.defaultSku}`}
                  className="font-bold text-black hover:underline whitespace-nowrap"
                >
                  Floor Plan
                </Link>
              </div>
            </div>
          )}

          {/* Bottom-Right Zoom Controls */}
          <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in map"
              className="w-9 h-9 bg-white border border-[#c4c7c7]/50 flex items-center justify-center hover:bg-[#eff4ff] transition-colors rounded-sm shadow-sm"
            >
              <Plus className="w-4 h-4 text-[#0b1c30]" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out map"
              className="w-9 h-9 bg-white border border-[#c4c7c7]/50 flex items-center justify-center hover:bg-[#eff4ff] transition-colors rounded-sm shadow-sm"
            >
              <Minus className="w-4 h-4 text-[#0b1c30]" />
            </button>
          </div>
        </div>

        {/* Right 4 Cols: Inventory Metrics */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {/* Metric Card 1 */}
          <div className="flex-1 bg-white p-6 rounded-sm border border-[#c4c7c7]/35 shadow-sm flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#444748]">
                Tracked Available Units
              </p>
              <div className="flex flex-wrap items-baseline gap-2.5 mt-1.5">
                <span className="text-4xl font-headline font-extrabold text-[#0b1c30] tabular-nums tracking-tight">
                  {metrics.totalUnits.toLocaleString('en-IN')}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#005226]">
                  <TrendingUp className="w-3.5 h-3.5" />
                  {allProjects.length} Projects
                </span>
              </div>
              <p className="text-xs text-[#747878] mt-1 tabular-nums">
                Avg. rate ₹{metrics.avgPsf.toLocaleString('en-IN')}/sq.ft · {metrics.uniqueAreas} areas covered
              </p>
            </div>
            <div className="h-20 w-full flex items-end gap-1.5">
              {BAR_DATA_UNITS.map((pct, i) => (
                <div
                  key={i}
                  style={{ height: `${pct}%` }}
                  className={`flex-1 rounded-t-[2px] transition-colors ${
                    i === BAR_DATA_UNITS.length - 1
                      ? 'bg-[#006d35]'
                      : 'bg-[#e5eeff] hover:bg-[#8df9a8]'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Metric Card 2 */}
          <div className="flex-1 bg-white p-6 rounded-sm border border-[#c4c7c7]/35 shadow-sm flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#444748]">
                Ready &amp; Nearing Handover
              </p>
              <div className="flex flex-wrap items-baseline gap-2.5 mt-1.5">
                <span className="text-4xl font-headline font-extrabold text-[#0b1c30] tabular-nums tracking-tight">
                  {metrics.readyUnits.toLocaleString('en-IN')}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#005226]">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  {metrics.readyPct}% Near-Term
                </span>
              </div>
              <p className="text-xs text-[#747878] mt-1 tabular-nums truncate" title={lastFeedRun.sourceLabel}>
                Last feed: {formatFeedTimestamp(lastFeedRun.timestamp)} ·{' '}
                <Link href="/admin" className="text-[#006d35] font-semibold hover:underline">
                  {lastFeedRun.sourceLabel}
                </Link>
                {liveProjects.length > 0 ? ` · +${liveProjects.length} live` : ''}
              </p>
            </div>
            <div className="h-20 w-full flex items-end gap-1.5">
              {BAR_DATA_READY.map((pct, i) => (
                <div
                  key={i}
                  style={{ height: `${pct}%` }}
                  className={`flex-1 rounded-t-[2px] transition-colors ${
                    i === BAR_DATA_READY.length - 1
                      ? 'bg-black'
                      : 'bg-[#e5eeff] hover:bg-[#c4c7c7]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Half: Available Property Projects Table */}
      <section className="bg-white rounded-sm shadow-sm border border-[#c4c7c7]/35 overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#c4c7c7]/30 flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="font-headline font-bold text-lg text-[#0b1c30]">
              Available Property Projects
            </h1>
            <p className="text-xs text-[#444748] mt-0.5">
              Inspect verified apartments and houses by builder, corridor, and SKU configuration.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented Filter Tabs */}
            <div className="flex items-center border border-[#c4c7c7]/60 rounded-sm overflow-hidden text-xs">
              {(
                [
                  { id: 'All', label: 'All Projects' },
                  { id: 'South Bengaluru', label: 'South BLR' },
                  { id: 'Ready to Move', label: 'Ready to Move' },
                  { id: 'Under Construction', label: 'Under Construction' },
                ] as const
              ).map((tab) => {
                const active = statusTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleStatusChange(tab.id)}
                    className={`px-3 py-2 whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-black text-white font-bold'
                        : 'bg-white text-[#444748] hover:bg-[#eff4ff] font-medium'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Area Filter Dropdown */}
            <div ref={areaMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setAreaMenuOpen((o) => !o)}
                className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold bg-[#eff4ff] border border-[#c4c7c7]/50 hover:bg-[#dce9ff] transition-colors rounded-sm whitespace-nowrap"
              >
                <Filter className="w-3.5 h-3.5" />
                {selectedArea === 'All' ? 'Filter by Area' : selectedArea}
              </button>
              {areaMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-52 bg-white border border-[#c4c7c7]/50 rounded-sm shadow-lg py-1 z-30 max-h-72 overflow-y-auto custom-scrollbar">
                  {availableAreas.map((area) => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => handleAreaChange(area)}
                      className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between hover:bg-[#eff4ff] transition-colors ${
                        selectedArea === area
                          ? 'font-bold text-black bg-[#eff4ff]/60'
                          : 'text-[#444748]'
                      }`}
                    >
                      <span>{area === 'All' ? 'All Areas' : area}</span>
                      {selectedArea === area && <Check className="w-3.5 h-3.5 text-[#006d35]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDiscoveryOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold bg-[#006d35] text-white hover:bg-[#005226] transition-colors rounded-sm whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              Gather Live Data
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-[#eff4ff]/60 border-b border-[#c4c7c7]/30">
                <th className="px-6 py-3.5 text-xs font-bold text-[#444748]">
                  Builder Name
                </th>
                <th className="px-6 py-3.5 text-xs font-bold text-[#444748]">
                  Area
                </th>
                <th className="px-6 py-3.5 text-xs font-bold text-[#444748]">
                  Project Status &amp; Completion
                </th>
                <th className="px-6 py-3.5 text-xs font-bold text-[#444748]">
                  Available SKUs
                </th>
                <th className="px-6 py-3.5 text-xs font-bold text-[#444748] text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c4c7c7]/25">
              {pagedProjects.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center space-y-2">
                    <p className="text-sm font-semibold text-[#0b1c30]">
                      No projects match your current filters
                    </p>
                    <p className="text-xs text-[#444748]">
                      Try clearing the area filter, search term, or status tab.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setStatusTab('All');
                        setSelectedArea('All');
                        setPage(1);
                      }}
                      className="mt-2 bg-black text-white px-4 py-2 text-xs font-bold rounded-sm hover:bg-[#1c1b1b]"
                    >
                      Reset Filters
                    </button>
                  </td>
                </tr>
              ) : (
                pagedProjects.map((project) => {
                  const isSaved = savedIds.includes(project.id);
                  const isCompared = compareIds.includes(project.id);
                  return (
                    <tr
                      key={project.id}
                      className="hover:bg-[#eff4ff]/45 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-sm flex items-center justify-center font-headline font-extrabold text-xs shrink-0 ${getBuilderBadgeClass(
                              project.builderTone
                            )}`}
                          >
                            {project.builderCode}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#0b1c30] truncate">
                              {project.builder}
                            </div>
                            <div className="text-xs text-[#444748] flex items-center gap-1.5 flex-wrap">
                              <span>{project.name}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[11px]" title={project.reraId}>
                                {project.shortRera}
                              </span>
                              {project.discoveredLive && (
                                <span className="text-[11px] font-semibold text-[#006d35]">
                                  · Live Web
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="text-sm font-semibold text-[#0b1c30]">
                          {project.area}
                        </div>
                        <div className="text-xs text-[#444748] tabular-nums">
                          {project.zone} · {project.unitsLeft} left
                          {project.totalUnits ? ` of ${project.totalUnits.toLocaleString('en-IN')}` : ''}
                        </div>
                        {(project.openSpacePct || project.highlightTag) && (
                          <div className="text-[11px] text-[#006d35] font-medium mt-0.5 truncate max-w-[200px]">
                            {[
                              project.openSpacePct ? `${project.openSpacePct}% Open` : '',
                              project.highlightTag || '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-sm">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${getStatusDotClass(
                              project.status
                            )}`}
                          />
                          <span className="font-semibold text-[#0b1c30]">
                            {project.status}
                          </span>
                        </div>
                        <div className="text-xs text-[#444748] pl-4 mt-0.5 tabular-nums">
                          {project.completion} · {project.startingPriceLabel}
                        </div>
                        {project.towerInfo && (
                          <div className="text-[11px] text-[#747878] pl-4 mt-0.5 truncate max-w-[230px]">
                            {project.towerInfo}
                          </div>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <div className="text-xs font-medium text-[#0b1c30] tabular-nums">
                          {project.skus.join(' · ')}
                        </div>
                        <a
                          href={`https://maps.google.com/?q=${project.mapsQuery}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#006d35] hover:underline mt-1"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span>{project.metroDistance || project.transitNote}</span>
                        </a>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleSaved(project.id)}
                            aria-label={isSaved ? 'Unsave project' : 'Save project'}
                            title={isSaved ? 'Saved' : 'Save project'}
                            className={`p-2 rounded-sm border transition-colors ${
                              isSaved
                                ? 'bg-[#eff4ff] border-black/30 text-black'
                                : 'bg-white border-[#c4c7c7]/50 text-[#444748] hover:text-black'
                            }`}
                          >
                            <Bookmark
                              className="w-3.5 h-3.5"
                              fill={isSaved ? 'currentColor' : 'none'}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompare(project.id)}
                            aria-label={
                              isCompared ? 'Remove from comparison' : 'Add to comparison'
                            }
                            title={isCompared ? 'In comparison' : 'Compare project'}
                            className={`p-2 rounded-sm border transition-colors ${
                              isCompared
                                ? 'bg-[#8df9a8]/50 border-[#006d35]/40 text-[#005226]'
                                : 'bg-white border-[#c4c7c7]/50 text-[#444748] hover:text-black'
                            }`}
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            href={`/floor-plans?project=${project.id}&sku=${project.defaultSku}`}
                            className="bg-black text-white px-3.5 py-2 text-xs font-bold hover:bg-[#1c1b1b] transition-colors rounded-sm whitespace-nowrap shrink-0"
                          >
                            View Floor Plan
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-4 border-t border-[#c4c7c7]/25 flex flex-wrap justify-between items-center gap-4 text-xs text-[#444748] bg-[#eff4ff]/25">
          <div className="font-medium tabular-nums">
            Showing {pagedProjects.length} of {filteredProjects.length} verified K-RERA projects across {metrics.uniqueAreas} Bengaluru corridors
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="p-1.5 rounded-sm hover:bg-[#dce9ff] disabled:opacity-40 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`px-2.5 py-1 rounded-sm font-mono font-semibold tabular-nums transition-colors ${
                  num === safePage
                    ? 'bg-black text-white'
                    : 'text-[#444748] hover:bg-[#dce9ff]'
                }`}
              >
                {String(num).padStart(2, '0')}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="p-1.5 rounded-sm hover:bg-[#dce9ff] disabled:opacity-40 disabled:pointer-events-none"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
