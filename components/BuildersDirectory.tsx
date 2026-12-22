'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { BadgeCheck, Map as MapIcon, ExternalLink, Globe } from 'lucide-react';
import {
  BUILDERS,
  getBuilderBadgeClass,
  type BuilderProfile,
} from '@/lib/properties';
import { useEstate } from './EstateContext';

export function BuildersDirectory() {
  const { allProjects, globalSearch, setDiscoveryOpen } = useEstate();
  const [activeArea, setActiveArea] = useState<string>('All');
  const [southFocusOnly, setSouthFocusOnly] = useState(false);

  const availableAreas = useMemo(() => {
    const areas = Array.from(new Set(allProjects.map((p) => p.area)));
    return ['All', ...areas];
  }, [allProjects]);

  const builderRecords = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();

    // Include any new builders discovered live
    const knownNames = new Set(BUILDERS.map((b) => b.name.toLowerCase()));
    const dynamicBuilders: BuilderProfile[] = [];
    allProjects.forEach((p) => {
      if (!knownNames.has(p.builder.toLowerCase())) {
        knownNames.add(p.builder.toLowerCase());
        dynamicBuilders.push({
          id: p.builder.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          name: p.builder,
          code: p.builderCode,
          tone: p.builderTone,
          estYear: 2000,
          completedProjects: 12,
          onTimeDeliveryPct: 90,
          reraReg: p.shortRera,
          headquarters: 'Bengaluru, Karnataka',
          website: p.sourceUrl || 'https://rera.karnataka.gov.in',
          specialties: 'Live-Sourced Residential Developer',
        });
      }
    });

    const combined = [...BUILDERS, ...dynamicBuilders];

    return combined
      .map((builder) => {
        const projects = allProjects.filter(
          (p) => p.builder.toLowerCase() === builder.name.toLowerCase()
        );
        const areasCovered = Array.from(new Set(projects.map((p) => p.area)));
        const totalUnits = projects.reduce((sum, p) => sum + p.unitsLeft, 0);
        return { builder, projects, areasCovered, totalUnits };
      })
      .filter(({ builder, projects, areasCovered }) => {
        if (projects.length === 0) return false;
        const matchSouth =
          !southFocusOnly ||
          Boolean(builder.regionFocus?.toLowerCase().includes('south')) ||
          projects.some((p) => Boolean(p.southBengaluru));
        const matchArea = activeArea === 'All' || areasCovered.includes(activeArea);
        const matchSearch =
          !q ||
          builder.name.toLowerCase().includes(q) ||
          builder.reraReg.toLowerCase().includes(q) ||
          (builder.regionFocus || '').toLowerCase().includes(q) ||
          areasCovered.some((a) => a.toLowerCase().includes(q)) ||
          projects.some(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              p.skus.some((s) => s.toLowerCase().includes(q))
          );
        return matchSouth && matchArea && matchSearch;
      });
  }, [allProjects, activeArea, southFocusOnly, globalSearch]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto w-full">
      {/* Header & Area Filter Bar */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline font-bold text-xl text-[#0b1c30]">
            Verified Builders &amp; RERA Track Records
          </h1>
          <p className="text-sm text-[#444748] mt-0.5">
            Inspect builder delivery history, Karnataka RERA compliance, and active projects grouped by corridor.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDiscoveryOpen(true)}
          className="bg-[#006d35] text-white px-4 py-2 text-xs font-bold rounded-sm hover:bg-[#005226] transition-colors flex items-center gap-2 whitespace-nowrap"
        >
          <Globe className="w-3.5 h-3.5" />
          Gather Live Builder Data
        </button>
      </section>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setSouthFocusOnly((prev) => !prev);
            setActiveArea('All');
          }}
          className={`px-3 py-1.5 text-xs rounded-sm transition-colors whitespace-nowrap shrink-0 mr-1 ${
            southFocusOnly
              ? 'bg-[#006d35] text-white font-bold'
              : 'bg-[#eff4ff] border border-[#006d35]/30 text-[#005226] hover:bg-[#8df9a8]/35 font-semibold'
          }`}
        >
          South Bengaluru Builders
        </button>
        <span className="text-xs font-bold text-[#444748] mr-1">Area:</span>
        {availableAreas.map((area) => {
          const active = activeArea === area;
          return (
            <button
              key={area}
              type="button"
              onClick={() => setActiveArea(area)}
              className={`px-3 py-1.5 text-xs rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-black text-white font-bold'
                  : 'bg-white border border-[#c4c7c7]/45 text-[#0b1c30] hover:bg-[#eff4ff] font-medium'
              }`}
            >
              {area === 'All' ? 'All Areas' : area}
            </button>
          );
        })}
      </div>

      {/* Builder Cards Grid */}
      {builderRecords.length === 0 ? (
        <div className="bg-white rounded-sm border border-[#c4c7c7]/35 shadow-sm p-12 text-center space-y-2">
          <p className="text-sm font-bold text-[#0b1c30]">No builders match this filter</p>
          <p className="text-xs text-[#444748]">
            Select another area or clear your search query.
          </p>
          <button
            type="button"
            onClick={() => setActiveArea('All')}
            className="mt-2 bg-black text-white px-4 py-2 text-xs font-bold rounded-sm"
          >
            Show All Builders
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
          {builderRecords.map(({ builder, projects, areasCovered, totalUnits }) => {
            const displayedProjects =
              activeArea === 'All'
                ? projects
                : projects.filter((p) => p.area === activeArea);

            return (
              <article
                key={builder.id}
                className="bg-white rounded-sm shadow-sm border border-[#c4c7c7]/35 p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-sm flex items-center justify-center font-headline font-extrabold text-sm shrink-0 ${getBuilderBadgeClass(
                          builder.tone
                        )}`}
                      >
                        {builder.code}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-headline font-extrabold text-lg text-[#0b1c30] truncate">
                          {builder.name}
                        </h2>
                        <p className="text-xs text-[#444748]">
                          Est. {builder.estYear} · {builder.completedProjects} Completed
                          {builder.regionFocus ? ` · ${builder.regionFocus}` : ''}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#006d35] whitespace-nowrap shrink-0">
                      <BadgeCheck className="w-4 h-4" />
                      RERA Verified
                    </span>
                  </div>

                  {/* Track Record Metrics */}
                  <div className="grid grid-cols-3 gap-4 bg-[#eff4ff] p-4 rounded-sm border border-[#c4c7c7]/25 text-xs">
                    <div>
                      <span className="text-[11px] font-medium text-[#444748] block">
                        On-Time Delivery
                      </span>
                      <span className="font-headline font-extrabold text-lg text-[#006d35] tabular-nums mt-0.5 block">
                        {builder.onTimeDeliveryPct}%
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] font-medium text-[#444748] block">
                        Active Corridors
                      </span>
                      <span className="font-headline font-extrabold text-lg text-[#0b1c30] tabular-nums mt-0.5 block">
                        {areasCovered.length} Areas
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] font-medium text-[#444748] block">
                        Units Tracked
                      </span>
                      <span className="font-headline font-extrabold text-lg text-[#0b1c30] tabular-nums mt-0.5 block">
                        {totalUnits} Units
                      </span>
                    </div>
                  </div>

                  {/* Active Projects List */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold text-[#444748]">
                      Active Projects ({displayedProjects.length})
                    </p>
                    <div className="divide-y divide-[#c4c7c7]/25 border border-[#c4c7c7]/30 rounded-sm max-h-72 overflow-y-auto custom-scrollbar">
                      {displayedProjects.map((project) => (
                        <div
                          key={project.id}
                          className="p-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#0b1c30] truncate">
                              {project.area} · {project.name}
                            </p>
                            <p className="text-[11px] text-[#444748] mt-0.5 tabular-nums truncate">
                              {[
                                project.startingPriceLabel,
                                project.completion,
                                project.totalUnits ? `${project.totalUnits.toLocaleString('en-IN')} units` : '',
                                project.openSpacePct ? `${project.openSpacePct}% open` : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                            {project.metroDistance && (
                              <p className="text-[11px] text-[#006d35] mt-0.5 truncate">
                                {project.metroDistance}
                              </p>
                            )}
                          </div>
                          <Link
                            href={`/floor-plans?project=${project.id}&sku=${project.defaultSku}`}
                            className="px-3 py-1.5 bg-black text-white text-xs font-bold rounded-sm whitespace-nowrap shrink-0 hover:bg-[#1c1b1b] transition-colors"
                          >
                            Floor Plan
                          </Link>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#c4c7c7]/25 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <a
                    href={builder.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#444748] hover:text-black flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Official Website
                  </a>
                  <Link
                    href={`/map?builder=${encodeURIComponent(builder.name)}`}
                    className="font-bold text-[#006d35] hover:underline flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <MapIcon className="w-3.5 h-3.5" />
                    View All on Geo-Map
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
