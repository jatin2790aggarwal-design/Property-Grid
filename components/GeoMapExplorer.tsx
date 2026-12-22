'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  MapPin,
  Search,
  DraftingCompass,
  ExternalLink,
  Plus,
  Minus,
  RotateCcw,
  SlidersHorizontal,
  ArrowLeftRight,
  Bookmark,
  Globe,
  X,
} from 'lucide-react';
import {
  ALL_SKUS,
  BUILDERS,
  getStatusTextClass,
  type SkuType,
} from '@/lib/properties';
import { useEstate } from './EstateContext';

export function GeoMapExplorer() {
  const searchParams = useSearchParams();
  const initialBuilder = searchParams.get('builder') || 'All';
  return <GeoMapExplorerInner key={initialBuilder} initialBuilder={initialBuilder} />;
}

function GeoMapExplorerInner({ initialBuilder }: { initialBuilder: string }) {
  const {
    allProjects,
    globalSearch,
    setGlobalSearch,
    compareIds,
    toggleCompare,
    savedIds,
    toggleSaved,
    setDiscoveryOpen,
  } = useEstate();

  const [activeBuilder, setActiveBuilder] = useState<string>(initialBuilder);
  const [southOnly, setSouthOnly] = useState(false);
  const [activeSku, setActiveSku] = useState<'All' | SkuType>('All');
  const [areaSearch, setAreaSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const detailPopupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selectedId) return;

    function handlePointerDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        detailPopupRef.current &&
        !detailPopupRef.current.contains(target) &&
        !target.closest('[data-map-pin="true"]') &&
        !target.closest('[data-project-item="true"]')
      ) {
        setSelectedId(null);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setSelectedId(null);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedId]);

  const builderCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    allProjects.forEach((p) => {
      counts[p.builder] = (counts[p.builder] || 0) + 1;
    });
    return counts;
  }, [allProjects]);

  const builderOptions = useMemo(() => {
    const names = new Set<string>(BUILDERS.map((b) => b.name));
    allProjects.forEach((p) => names.add(p.builder));
    return Array.from(names).filter((name) => (builderCounts[name] || 0) > 0);
  }, [allProjects, builderCounts]);

  const filtered = useMemo(() => {
    const term = (areaSearch || globalSearch).trim().toLowerCase();
    return allProjects.filter((p) => {
      const matchBuilder = activeBuilder === 'All' || p.builder === activeBuilder;
      const matchSouth =
        !southOnly ||
        Boolean(p.southBengaluru) ||
        /south|jp nagar|kanakapura|banashankari|bannerghatta|begur|bommanahalli|singasandra|harlur|electronic|bommasandra|attibele/i.test(
          `${p.zone} ${p.area}`
        );
      const matchSku = activeSku === 'All' || p.skus.includes(activeSku);
      const matchTerm =
        !term ||
        p.name.toLowerCase().includes(term) ||
        p.builder.toLowerCase().includes(term) ||
        p.area.toLowerCase().includes(term) ||
        p.zone.toLowerCase().includes(term) ||
        p.reraId.toLowerCase().includes(term) ||
        (p.metroDistance || '').toLowerCase().includes(term) ||
        p.skus.some((s) => s.toLowerCase().includes(term));
      return matchBuilder && matchSouth && matchSku && matchTerm;
    });
  }, [allProjects, activeBuilder, southOnly, activeSku, areaSearch, globalSearch]);

  const selectedProperty = useMemo(() => {
    if (!selectedId) return null;
    return filtered.find((p) => p.id === selectedId) || null;
  }, [filtered, selectedId]);

  const isSelectedCompared = selectedProperty
    ? compareIds.includes(selectedProperty.id)
    : false;
  const isSelectedSaved = selectedProperty
    ? savedIds.includes(selectedProperty.id)
    : false;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto w-full">
      {/* Builder & SKU Filter Bar */}
      <section className="bg-white p-4 rounded-sm shadow-sm border border-[#c4c7c7]/35 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="mapBuilderSelect" className="text-xs font-bold text-[#444748]">
            Builder:
          </label>
          <select
            id="mapBuilderSelect"
            value={activeBuilder}
            onChange={(e) => setActiveBuilder(e.target.value)}
            className="bg-[#eff4ff] border border-[#c4c7c7]/60 rounded-sm py-1.5 px-3 text-xs font-semibold text-[#0b1c30] focus:outline-none focus:border-black"
          >
            <option value="All">All Builders ({allProjects.length})</option>
            {builderOptions.map((name) => (
              <option key={name} value={name}>
                {name} ({builderCounts[name] || 0})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setSouthOnly((prev) => !prev)}
            className={`px-3 py-1.5 text-xs rounded-sm transition-colors whitespace-nowrap shrink-0 ${
              southOnly
                ? 'bg-black text-white font-bold'
                : 'bg-[#eff4ff] text-[#0b1c30] hover:bg-[#dce9ff] font-medium'
            }`}
          >
            South BLR Only
          </button>

          <button
            type="button"
            onClick={() => setDiscoveryOpen(true)}
            className="px-3 py-1.5 text-xs font-bold rounded-sm bg-[#006d35] text-white hover:bg-[#005226] transition-colors whitespace-nowrap flex items-center gap-1.5"
          >
            <Globe className="w-3.5 h-3.5" />
            Gather More
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1 border border-[#c4c7c7]/50 rounded-sm p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveSku('All')}
            className={`px-2.5 py-1.5 rounded-sm transition-colors whitespace-nowrap shrink-0 ${
              activeSku === 'All'
                ? 'bg-black text-white font-bold'
                : 'text-[#444748] hover:bg-[#eff4ff] font-medium'
            }`}
          >
            All SKUs
          </button>
          {ALL_SKUS.map((sku) => (
            <button
              key={sku}
              type="button"
              onClick={() => setActiveSku(sku)}
              className={`px-2.5 py-1.5 rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                activeSku === sku
                  ? 'bg-black text-white font-bold'
                  : 'text-[#444748] hover:bg-[#eff4ff] font-medium'
              }`}
            >
              {sku}
            </button>
          ))}
        </div>
      </section>

      {/* Main Split View: Map + List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 8 Cols: Interactive Map Canvas */}
        <div className="lg:col-span-8 bg-white rounded-sm overflow-hidden relative shadow-sm border border-[#c4c7c7]/35 min-h-[500px] lg:min-h-[650px]">
          <img
            src="/images/bengaluru-map.jpg"
            alt="Interactive Bengaluru map with builder project markers"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover absolute inset-0 transition-transform duration-300 ease-out"
            style={{ transform: `scale(${zoom})` }}
          />

          {/* Top Overlay: Search + Legend */}
          <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
            <div className="bg-white/95 backdrop-blur-sm px-3.5 py-2 rounded-sm shadow-md border border-[#c4c7c7]/40 flex items-center gap-2.5 w-full sm:w-80 pointer-events-auto">
              <Search className="w-4 h-4 text-[#006d35] shrink-0" />
              <input
                type="text"
                value={areaSearch}
                onChange={(e) => {
                  setAreaSearch(e.target.value);
                  setGlobalSearch(e.target.value);
                }}
                placeholder="Search corridor (Whitefield, Hebbal)..."
                className="w-full bg-transparent text-xs font-medium text-[#0b1c30] focus:outline-none placeholder:text-[#747878]"
              />
            </div>

            <div className="bg-white/95 backdrop-blur-sm px-3 py-2 rounded-sm shadow-md border border-[#c4c7c7]/40 flex items-center gap-4 text-xs font-semibold pointer-events-auto">
              <span className="flex items-center gap-1.5 text-[#0b1c30] whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-full bg-[#006d35]" />
                Ready / Nearing
              </span>
              <span className="flex items-center gap-1.5 text-[#0b1c30] whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-full bg-black" />
                Building / Launch
              </span>
            </div>
          </div>

          {/* Interactive Price Pins */}
          <div className="absolute inset-0 z-10">
            {filtered.map((prop) => {
              const isSelected = selectedProperty?.id === prop.id;
              const isReady =
                prop.status === 'Ready to Move' || prop.status === 'Nearing Possession';
              return (
                <button
                  key={prop.id}
                  type="button"
                  data-map-pin="true"
                  onClick={() =>
                    setSelectedId((prev) => (prev === prop.id ? null : prop.id))
                  }
                  style={{ left: `${prop.mapX}%`, top: `${prop.mapY}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-full flex flex-col items-center transition-transform duration-150 ${
                    isSelected ? 'scale-110 z-30' : 'hover:scale-105 z-10'
                  }`}
                >
                  <span
                    className={`px-2.5 py-1 rounded-sm text-[11px] font-bold shadow-md border border-white whitespace-nowrap tabular-nums ${
                      isSelected
                        ? 'bg-[#0b1c30] text-white ring-2 ring-[#8df9a8]'
                        : isReady
                        ? 'bg-[#006d35] text-white'
                        : 'bg-black text-white'
                    }`}
                  >
                    {prop.builder.split(' ')[0]} · {prop.startingPriceLabel}
                  </span>
                  <span
                    className={`w-2.5 h-2.5 rotate-45 -mt-1.5 border-r border-b border-white ${
                      isSelected
                        ? 'bg-[#0b1c30]'
                        : isReady
                        ? 'bg-[#006d35]'
                        : 'bg-black'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Floating Detail Card (Bottom-Left, shown only after clicking a site) */}
          {selectedProperty && (
            <div
              ref={detailPopupRef}
              className="absolute bottom-4 left-4 right-16 sm:right-auto sm:w-[390px] z-20 bg-white rounded-sm shadow-xl border border-[#c4c7c7]/50 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#006d35]">
                    {selectedProperty.builder}
                  </p>
                  <h2 className="font-headline font-bold text-base text-[#0b1c30] truncate">
                    {selectedProperty.name}
                  </h2>
                  <p className="text-xs text-[#444748] flex items-center gap-1 mt-0.5 truncate">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {selectedProperty.area} · {selectedProperty.coordinates}
                    </span>
                  </p>
                </div>
                <div className="flex items-start gap-1.5 shrink-0">
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-sm whitespace-nowrap shrink-0 ${getStatusTextClass(
                      selectedProperty.status
                    )}`}
                  >
                    {selectedProperty.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    aria-label="Close site details"
                    className="p-0.5 text-[#747878] hover:text-black rounded-sm"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs border-y border-[#c4c7c7]/25 py-2.5">
                <div>
                  <span className="text-[11px] text-[#444748] block">Completion</span>
                  <span className="font-semibold text-[#0b1c30] tabular-nums">
                    {selectedProperty.completion.replace('Completed · ', '')}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[#444748] block">Available</span>
                  <span className="font-semibold text-[#0b1c30] tabular-nums">
                    {selectedProperty.unitsLeft} Units
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-[#444748] block">Rate</span>
                  <span className="font-semibold text-[#0b1c30] tabular-nums">
                    ₹{selectedProperty.pricePerSqft.toLocaleString('en-IN')}/sf
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs text-[#444748] font-medium tabular-nums">
                  SKUs: {selectedProperty.skus.join(' · ')}
                </p>
                {(selectedProperty.totalUnits || selectedProperty.openSpacePct || selectedProperty.metroDistance) && (
                  <p className="text-[11px] text-[#006d35] font-medium tabular-nums">
                    {[
                      selectedProperty.totalUnits ? `${selectedProperty.totalUnits.toLocaleString('en-IN')} units` : '',
                      selectedProperty.openSpacePct ? `${selectedProperty.openSpacePct}% open space` : '',
                      selectedProperty.metroDistance || '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <Link
                  href={`/floor-plans?project=${selectedProperty.id}&sku=${selectedProperty.defaultSku}`}
                  className="flex-1 bg-black text-white px-3 py-2 text-xs font-bold rounded-sm hover:bg-[#1c1b1b] transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <DraftingCompass className="w-3.5 h-3.5" />
                  Floor Plan
                </Link>
                <a
                  href={`https://maps.google.com/?q=${selectedProperty.mapsQuery}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-[#eff4ff] text-[#0b1c30] border border-[#c4c7c7]/50 text-xs font-bold rounded-sm hover:bg-[#dce9ff] transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Maps
                </a>
                <button
                  type="button"
                  onClick={() => toggleCompare(selectedProperty.id)}
                  aria-label="Toggle compare"
                  title={isSelectedCompared ? 'In comparison' : 'Add to comparison'}
                  className={`p-2 rounded-sm border transition-colors ${
                    isSelectedCompared
                      ? 'bg-[#8df9a8]/55 border-[#006d35]/40 text-[#005226]'
                      : 'bg-white border-[#c4c7c7]/50 text-[#444748] hover:text-black'
                  }`}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleSaved(selectedProperty.id)}
                  aria-label="Toggle bookmark"
                  title={isSelectedSaved ? 'Saved' : 'Save project'}
                  className={`p-2 rounded-sm border transition-colors ${
                    isSelectedSaved
                      ? 'bg-[#eff4ff] border-black/30 text-black'
                      : 'bg-white border-[#c4c7c7]/50 text-[#444748] hover:text-black'
                  }`}
                >
                  <Bookmark
                    className="w-3.5 h-3.5"
                    fill={isSelectedSaved ? 'currentColor' : 'none'}
                  />
                </button>
              </div>
            </div>
          )}

          {/* Zoom Controls */}
          <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
              className="w-9 h-9 bg-white border border-[#c4c7c7]/50 flex items-center justify-center hover:bg-[#eff4ff] transition-colors rounded-sm shadow-sm"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
              className="w-9 h-9 bg-white border border-[#c4c7c7]/50 flex items-center justify-center hover:bg-[#eff4ff] transition-colors rounded-sm shadow-sm"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="Reset zoom"
              className="w-9 h-9 bg-white border border-[#c4c7c7]/50 flex items-center justify-center hover:bg-[#eff4ff] transition-colors rounded-sm shadow-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right 4 Cols: Synchronized Projects List */}
        <div className="lg:col-span-4 bg-white rounded-sm shadow-sm border border-[#c4c7c7]/35 flex flex-col max-h-[650px]">
          <div className="p-4 border-b border-[#c4c7c7]/30 flex items-center justify-between bg-[#eff4ff]/50 shrink-0">
            <div>
              <h1 className="font-headline font-bold text-base text-[#0b1c30]">
                Projects in Map View
              </h1>
              <p className="text-xs text-[#444748] tabular-nums">
                Showing {filtered.length} project{filtered.length === 1 ? '' : 's'}
              </p>
            </div>
            <SlidersHorizontal className="w-4 h-4 text-[#444748]" />
          </div>

          <div className="divide-y divide-[#c4c7c7]/25 overflow-y-auto flex-1 custom-scrollbar">
            {filtered.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-semibold text-[#0b1c30]">No projects found</p>
                <p className="text-xs text-[#444748]">
                  Adjust your builder, SKU, or corridor filter to see results.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveBuilder('All');
                    setActiveSku('All');
                    setAreaSearch('');
                    setGlobalSearch('');
                  }}
                  className="mt-2 bg-black text-white px-3.5 py-2 text-xs font-bold rounded-sm"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              filtered.map((prop) => {
                const isSelected = selectedProperty?.id === prop.id;
                return (
                  <button
                    key={prop.id}
                    type="button"
                    data-project-item="true"
                    onClick={() =>
                      setSelectedId((prev) => (prev === prop.id ? null : prop.id))
                    }
                    className={`w-full text-left p-4 transition-colors space-y-2 block ${
                      isSelected
                        ? 'bg-[#eff4ff] ring-1 ring-inset ring-black/20'
                        : 'hover:bg-[#eff4ff]/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#006d35] truncate">
                          {prop.builder}
                        </p>
                        <p className="text-sm font-bold text-[#0b1c30] truncate">
                          {prop.name}
                        </p>
                        <p className="text-xs text-[#444748] tabular-nums">
                          {prop.area} · {prop.unitsLeft} Units Left
                        </p>
                      </div>
                      <span className="text-xs font-mono font-bold text-[#0b1c30] tabular-nums whitespace-nowrap">
                        {prop.startingPriceLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#444748]">
                      <span className="truncate">{prop.completion}</span>
                      <span className="font-medium text-[#0b1c30] whitespace-nowrap">
                        {prop.skus.slice(0, 3).join(' · ')}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
