'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Plus,
  X,
  ExternalLink,
  Check,
  Map as MapIcon,
} from 'lucide-react';
import { getStatusTextClass } from '@/lib/properties';
import { useEstate } from './EstateContext';

export function PropertyComparison() {
  const { allProjects, compareIds, addToCompare, removeFromCompare } = useEstate();
  const [highlightBest, setHighlightBest] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pickerOpen) return;

    function handlePointerDown(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setPickerOpen(false);
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [pickerOpen]);

  const selectedProjects = useMemo(
    () =>
      compareIds
        .map((id) => allProjects.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [allProjects, compareIds]
  );

  const addableProjects = useMemo(
    () => allProjects.filter((p) => !compareIds.includes(p.id)),
    [allProjects, compareIds]
  );

  // Compute dynamic best values across shortlisted projects
  const best = useMemo(() => {
    if (selectedProjects.length === 0) return null;
    const minStart = Math.min(...selectedProjects.map((p) => p.startingPriceInr));
    const minPsf = Math.min(...selectedProjects.map((p) => p.pricePerSqft));
    const maxSkus = Math.max(...selectedProjects.map((p) => p.skus.length));
    const maxUnits = Math.max(...selectedProjects.map((p) => p.unitsLeft));
    return { minStart, minPsf, maxSkus, maxUnits };
  }, [selectedProjects]);

  const bestCellClass = (active: boolean) =>
    highlightBest && active ? 'bg-[#8df9a8]/28' : '';

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto w-full">
      {/* Action Bar */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline font-bold text-xl text-[#0b1c30]">
            Shortlisted Projects Comparison
          </h1>
          <p className="text-sm text-[#444748] mt-0.5">
            Compare starting price, rate per sq.ft, possession timeline, SKUs, and transit side by side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 px-3.5 py-2 bg-white border border-[#c4c7c7]/50 rounded-sm text-xs font-semibold text-[#0b1c30] cursor-pointer select-none hover:bg-[#eff4ff] transition-colors">
            <input
              type="checkbox"
              checked={highlightBest}
              onChange={(e) => setHighlightBest(e.target.checked)}
              className="rounded-sm accent-black"
            />
            <span>Highlight Best Values</span>
          </label>

          <div ref={pickerRef} className="relative">
            <button
              type="button"
              disabled={compareIds.length >= 4}
              onClick={() => setPickerOpen((o) => !o)}
              className="bg-white text-[#0b1c30] border border-[#c4c7c7]/60 px-3.5 py-2 text-xs font-bold rounded-sm hover:bg-[#eff4ff] transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:pointer-events-none"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Project ({compareIds.length}/4)
            </button>
            {pickerOpen && (
              <div className="absolute right-0 mt-1.5 w-72 bg-white border border-[#c4c7c7]/50 rounded-sm shadow-xl py-1 z-30 max-h-72 overflow-y-auto custom-scrollbar">
                {addableProjects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      addToCompare(p.id);
                      setPickerOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#eff4ff] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#0b1c30] truncate">{p.name}</p>
                      <p className="text-[#444748] truncate">
                        {p.builder} · {p.area}
                      </p>
                    </div>
                    <span className="font-mono font-semibold text-[#006d35] whitespace-nowrap">
                      {p.startingPriceLabel}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/map"
            className="bg-black text-white px-4 py-2 text-xs font-bold rounded-sm hover:bg-[#1c1b1b] transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <MapIcon className="w-3.5 h-3.5" />
            Add from Map
          </Link>
        </div>
      </section>

      {/* Matrix */}
      {selectedProjects.length === 0 ? (
        <div className="bg-white rounded-sm border border-[#c4c7c7]/35 shadow-sm p-12 text-center space-y-3">
          <h2 className="font-headline font-bold text-lg text-[#0b1c30]">
            No Projects Shortlisted
          </h2>
          <p className="text-sm text-[#444748] max-w-md mx-auto">
            Add projects from the dashboard, map explorer, or the picker above to compare pricing and specifications side by side.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => addToCompare('prestige-park-grove')}
              className="bg-black text-white px-4 py-2 text-xs font-bold rounded-sm"
            >
              Add Prestige Park Grove
            </button>
            <Link
              href="/map"
              className="bg-[#eff4ff] text-[#0b1c30] border border-[#c4c7c7]/50 px-4 py-2 text-xs font-bold rounded-sm"
            >
              Browse Map
            </Link>
          </div>
        </div>
      ) : (
        <section className="bg-white rounded-sm shadow-sm border border-[#c4c7c7]/35 overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed min-w-[820px]">
            <thead>
              <tr className="border-b border-[#c4c7c7]/35 bg-[#eff4ff]/40 align-top">
                <th className="w-48 p-5 text-xs font-bold text-[#444748]">
                  Criteria
                </th>
                {selectedProjects.map((project) => (
                  <th
                    key={project.id}
                    className="p-5 border-l border-[#c4c7c7]/25 align-top"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-[#006d35] block truncate">
                            {project.builder}
                          </span>
                          <h2 className="text-base font-headline font-extrabold text-[#0b1c30] mt-0.5 truncate">
                            {project.name}
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCompare(project.id)}
                          aria-label={`Remove ${project.name}`}
                          className="p-1 text-[#747878] hover:text-[#ba1a1a] hover:bg-[#ffdad6]/40 rounded-sm shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-[#444748] flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          {project.area} · {project.zone}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[11px] font-bold rounded-sm whitespace-nowrap shrink-0 ${getStatusTextClass(
                            project.status
                          )}`}
                        >
                          {project.status === 'Ready to Move'
                            ? 'Ready'
                            : project.status === 'Under Construction'
                            ? 'Building'
                            : project.status === 'Nearing Possession'
                            ? 'Nearing'
                            : 'Launch'}
                        </span>
                      </div>

                      <Link
                        href={`/floor-plans?project=${project.id}&sku=${project.defaultSku}`}
                        className="block w-full bg-black text-white px-3 py-2 text-xs font-bold rounded-sm text-center hover:bg-[#1c1b1b] transition-colors mt-1"
                      >
                        View Floor Plan
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-[#c4c7c7]/25 text-sm">
              {/* Starting Price */}
              <tr>
                <td className="p-5 font-bold text-xs text-[#444748] bg-[#eff4ff]/20">
                  Starting Price
                </td>
                {selectedProjects.map((p) => {
                  const isBest = Boolean(best && p.startingPriceInr === best.minStart);
                  return (
                    <td
                      key={p.id}
                      className={`p-5 border-l border-[#c4c7c7]/25 tabular-nums ${bestCellClass(
                        isBest
                      )}`}
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-[#0b1c30]">
                        <span>{p.priceRangeLabel.split('–')[0].trim()}</span>
                        {highlightBest && isBest && (
                          <Check className="w-3.5 h-3.5 text-[#006d35] shrink-0" />
                        )}
                      </div>
                      <span className="text-xs text-[#444748]">
                        to {p.priceRangeLabel.split('–')[1]?.trim()}
                      </span>
                    </td>
                  );
                })}
              </tr>

              {/* Price / Sq.Ft */}
              <tr>
                <td className="p-5 font-bold text-xs text-[#444748] bg-[#eff4ff]/20">
                  Price / Sq.Ft
                </td>
                {selectedProjects.map((p) => {
                  const isBest = Boolean(best && p.pricePerSqft === best.minPsf);
                  return (
                    <td
                      key={p.id}
                      className={`p-5 border-l border-[#c4c7c7]/25 font-mono font-semibold text-xs text-[#0b1c30] tabular-nums ${bestCellClass(
                        isBest
                      )}`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        ₹{p.pricePerSqft.toLocaleString('en-IN')} / sq.ft
                        {highlightBest && isBest && (
                          <Check className="w-3.5 h-3.5 text-[#006d35]" />
                        )}
                      </span>
                    </td>
                  );
                })}
              </tr>

              {/* Status & Completion */}
              <tr>
                <td className="p-5 font-bold text-xs text-[#444748] bg-[#eff4ff]/20">
                  Status &amp; Completion
                </td>
                {selectedProjects.map((p) => {
                  const isBest = p.status === 'Ready to Move';
                  return (
                    <td
                      key={p.id}
                      className={`p-5 border-l border-[#c4c7c7]/25 ${bestCellClass(isBest)}`}
                    >
                      <div
                        className={`font-semibold text-xs ${
                          isBest ? 'text-[#006d35]' : 'text-[#0b1c30]'
                        }`}
                      >
                        {p.status}
                      </div>
                      <div className="text-xs text-[#444748] mt-0.5 tabular-nums">
                        {p.completion}
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Available SKUs */}
              <tr>
                <td className="p-5 font-bold text-xs text-[#444748] bg-[#eff4ff]/20">
                  Available SKUs
                </td>
                {selectedProjects.map((p) => {
                  const isBest = Boolean(best && p.skus.length === best.maxSkus);
                  return (
                    <td
                      key={p.id}
                      className={`p-5 border-l border-[#c4c7c7]/25 text-xs font-semibold text-[#0b1c30] tabular-nums ${bestCellClass(
                        isBest
                      )}`}
                    >
                      {p.skus.join(' · ')}
                    </td>
                  );
                })}
              </tr>

              {/* Unit Area Range */}
              <tr>
                <td className="p-5 font-bold text-xs text-[#444748] bg-[#eff4ff]/20">
                  Unit Area Range
                </td>
                {selectedProjects.map((p) => (
                  <td
                    key={p.id}
                    className="p-5 border-l border-[#c4c7c7]/25 font-mono text-xs text-[#0b1c30] tabular-nums"
                  >
                    {p.areaRangeLabel}
                  </td>
                ))}
              </tr>

              {/* Available Inventory */}
              <tr>
                <td className="p-5 font-bold text-xs text-[#444748] bg-[#eff4ff]/20">
                  Available Inventory
                </td>
                {selectedProjects.map((p) => {
                  const isBest = Boolean(best && p.unitsLeft === best.maxUnits);
                  return (
                    <td
                      key={p.id}
                      className={`p-5 border-l border-[#c4c7c7]/25 text-xs font-semibold text-[#0b1c30] tabular-nums ${bestCellClass(
                        isBest
                      )}`}
                    >
                      {p.unitsLeft} Units Left
                    </td>
                  );
                })}
              </tr>

              {/* Property Type & Highlight */}
              <tr>
                <td className="p-5 font-bold text-xs text-[#444748] bg-[#eff4ff]/20">
                  Type &amp; Key Highlight
                </td>
                {selectedProjects.map((p) => (
                  <td
                    key={p.id}
                    className="p-5 border-l border-[#c4c7c7]/25 text-xs"
                  >
                    <div className="font-semibold text-[#0b1c30]">
                      {p.projectType || 'Apartment'}
                    </div>
                    <div className="text-[#006d35] mt-0.5">
                      {p.highlightTag || p.landArea || '—'}
                    </div>
                  </td>
                ))}
              </tr>

              {/* Total Units & Density */}
              <tr>
                <td className="p-5 font-bold text-xs text-[#444748] bg-[#eff4ff]/20">
                  Total Units &amp; Structure
                </td>
                {selectedProjects.map((p) => (
                  <td
                    key={p.id}
                    className="p-5 border-l border-[#c4c7c7]/25 text-xs tabular-nums"
                  >
                    <div className="font-semibold text-[#0b1c30]">
                      {p.totalUnits
                        ? `${p.totalUnits.toLocaleString('en-IN')} Residences`
                        : '—'}
                      {p.densityUnitsPerAcre ? ` · ${p.densityUnitsPerAcre}/acre` : ''}
                    </div>
                    <div className="text-[#444748] mt-0.5">
                      {p.towerInfo || p.landArea || '—'}
                    </div>
                  </td>
                ))}
              </tr>

              {/* Open Space & Carpet Ratio */}
              <tr>
                <td className="p-5 font-bold text-xs text-[#444748] bg-[#eff4ff]/20">
                  Open Space &amp; Efficiency
                </td>
                {selectedProjects.map((p) => {
                  const maxOpen = Math.max(
                    ...selectedProjects.map((sp) => sp.openSpacePct ?? 0)
                  );
                  const isBestOpen = Boolean(
                    maxOpen > 0 && p.openSpacePct && p.openSpacePct === maxOpen
                  );
                  return (
                    <td
                      key={p.id}
                      className={`p-5 border-l border-[#c4c7c7]/25 text-xs tabular-nums ${bestCellClass(
                        isBestOpen
                      )}`}
                    >
                      <div className="font-semibold text-[#0b1c30] inline-flex items-center gap-1.5">
                        <span>{p.openSpacePct ? `${p.openSpacePct}% Open Space` : '—'}</span>
                        {highlightBest && isBestOpen && (
                          <Check className="w-3.5 h-3.5 text-[#006d35]" />
                        )}
                      </div>
                      <div className="text-[#444748] mt-0.5">
                        {p.carpetRatioPct
                          ? `~${p.carpetRatioPct}% Carpet Efficiency`
                          : 'Standard SBA/Carpet'}
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* RERA ID */}
              <tr>
                <td className="p-5 font-bold text-xs text-[#444748] bg-[#eff4ff]/20">
                  K-RERA Registration
                </td>
                {selectedProjects.map((p) => (
                  <td
                    key={p.id}
                    className="p-5 border-l border-[#c4c7c7]/25 font-mono text-[11px] text-[#444748] break-all"
                  >
                    {p.reraId}
                  </td>
                ))}
              </tr>

              {/* Location & Transit */}
              <tr>
                <td className="p-5 font-bold text-xs text-[#444748] bg-[#eff4ff]/20">
                  Metro &amp; Location
                </td>
                {selectedProjects.map((p) => (
                  <td key={p.id} className="p-5 border-l border-[#c4c7c7]/25">
                    {p.metroDistance && (
                      <div className="text-xs font-semibold text-[#0b1c30]">
                        {p.metroDistance}
                      </div>
                    )}
                    <div className="text-xs font-medium text-[#444748] mt-0.5">
                      {p.transitNote}
                    </div>
                    <a
                      href={`https://maps.google.com/?q=${p.mapsQuery}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#006d35] hover:underline mt-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open in Google Maps
                    </a>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
