'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Compass,
  ArrowLeftRight,
  Plus,
  Minus,
  RotateCcw,
  Calendar,
  X,
  CheckCircle2,
  Bookmark,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  STAMP_DUTY_STATES,
  formatInrShort,
  getBuilderBadgeClass,
  getStatusTextClass,
  type SkuType,
} from '@/lib/properties';
import { FloorPlanSvg, type RoomKey } from './FloorPlanSvg';
import { useEstate } from './EstateContext';

export function FloorPlanViewer() {
  const searchParams = useSearchParams();
  const paramProject = searchParams.get('project');
  const paramSku = searchParams.get('sku');
  return (
    <FloorPlanViewerInner
      key={`${paramProject || 'default'}-${paramSku || 'default'}`}
      paramProject={paramProject}
      paramSku={paramSku}
    />
  );
}

function FloorPlanViewerInner({
  paramProject,
  paramSku,
}: {
  paramProject: string | null;
  paramSku: string | null;
}) {
  const { allProjects, addToCompare, savedIds, toggleSaved, addVisit } = useEstate();

  const [projectId, setProjectId] = useState<string>(
    paramProject && allProjects.some((p) => p.id === paramProject)
      ? paramProject
      : 'prestige-park-grove'
  );

  const project = useMemo(
    () => allProjects.find((p) => p.id === projectId) || allProjects[0],
    [allProjects, projectId]
  );

  const availableSkuKeys = useMemo(
    () => Object.keys(project.floorPlans) as SkuType[],
    [project]
  );

  const [selectedSku, setSelectedSku] = useState<SkuType>(() => {
    if (paramSku && project.floorPlans[paramSku]) return paramSku as SkuType;
    return project.defaultSku;
  });

  const [scale, setScale] = useState(1);
  const [selectedRoom, setSelectedRoom] = useState<RoomKey | null>(null);

  // EMI Calculator State
  const [downPct, setDownPct] = useState(20);
  const [annualRate, setAnnualRate] = useState(8.5);
  const [tenureYears, setTenureYears] = useState(20);
  const [stateId, setStateId] = useState('karnataka');
  const [womanRebate, setWomanRebate] = useState(false);

  // Site Visit Modal State
  const [visitOpen, setVisitOpen] = useState(false);
  const [visitDate, setVisitDate] = useState('2026-12-28');
  const [visitSlot, setVisitSlot] = useState('11:00 AM');
  const [visitorName, setVisitorName] = useState('Alex Morgan');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitSubmitted, setVisitSubmitted] = useState(false);
  const blueprintSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(e: MouseEvent) {
      if (
        selectedRoom &&
        blueprintSectionRef.current &&
        !blueprintSectionRef.current.contains(e.target as Node)
      ) {
        setSelectedRoom(null);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setVisitOpen(false);
        setSelectedRoom(null);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedRoom]);

  const currentPlan =
    project.floorPlans[selectedSku] ||
    project.floorPlans[project.defaultSku] ||
    Object.values(project.floorPlans)[0];

  const handleProjectSwitch = (nextId: string) => {
    const next = allProjects.find((p) => p.id === nextId);
    if (!next) return;
    setProjectId(next.id);
    setSelectedSku(next.defaultSku);
    setSelectedRoom(null);
  };

  // EMI & Stamp-Duty Math
  const finance = useMemo(() => {
    const price = currentPlan.priceInr;
    const downAmount = price * (downPct / 100);
    const principal = price - downAmount;
    const monthlyRate = annualRate / 12 / 100;
    const months = tenureYears * 12;
    const factor = Math.pow(1 + monthlyRate, months);
    const emi =
      monthlyRate > 0
        ? (principal * monthlyRate * factor) / (factor - 1)
        : principal / months;
    const totalPayable = emi * months;
    const totalInterest = totalPayable - principal;

    const st =
      STAMP_DUTY_STATES.find((s) => s.id === stateId) || STAMP_DUTY_STATES[0];
    const effectiveStampPct = Math.max(1, st.stampPct - (womanRebate ? 1 : 0));
    const stampDuty = price * (effectiveStampPct / 100);
    const regFee =
      st.regMode === 'flat' ? st.regValue : price * (st.regValue / 100);

    const upfrontCash = downAmount + stampDuty + regFee;
    const totalCost = price + stampDuty + regFee + totalInterest;
    const principalShare = Math.round((principal / totalPayable) * 100);
    const interestShare = 100 - principalShare;

    return {
      downAmount,
      principal,
      emi,
      totalInterest,
      effectiveStampPct,
      stampDuty,
      regFee,
      upfrontCash,
      totalCost,
      principalShare,
      interestShare,
    };
  }, [currentPlan.priceInr, downPct, annualRate, tenureYears, stateId, womanRebate]);

  const roomRows: { key: RoomKey; label: string; dim: string }[] = [
    { key: 'living', label: 'Living & Dining', dim: currentPlan.rooms.living },
    { key: 'master', label: 'Master Bedroom', dim: currentPlan.rooms.master },
    { key: 'bed2', label: currentPlan.rooms.bed2Label, dim: currentPlan.rooms.bed2 },
    { key: 'bed3', label: currentPlan.rooms.bed3Label, dim: currentPlan.rooms.bed3 },
    { key: 'kitchen', label: 'Kitchen & Utility', dim: currentPlan.rooms.kitchen },
    { key: 'balcony', label: 'Deck Balcony', dim: currentPlan.rooms.balcony },
  ];

  const isSaved = savedIds.includes(project.id);

  const handleBookVisit = (e: React.FormEvent) => {
    e.preventDefault();
    addVisit({
      projectId: project.id,
      projectName: project.name,
      sku: currentPlan.sku,
      date: visitDate,
      slot: visitSlot,
      visitorName: visitorName.trim() || 'Alex Morgan',
      phone: visitorPhone.trim() || '+91 98450 00000',
    });
    setVisitSubmitted(true);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto w-full">
      {/* Project Header & SKU Tabs */}
      <section className="bg-white p-5 rounded-sm shadow-sm border border-[#c4c7c7]/35 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div
            className={`w-12 h-12 rounded-sm flex items-center justify-center font-headline font-extrabold text-sm shrink-0 ${getBuilderBadgeClass(
              project.builderTone
            )}`}
          >
            {project.builderCode}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#006d35]">{project.builder}</span>
              <span aria-hidden="true" className="text-[#c4c7c7]">·</span>
              <span
                className={`px-2 py-0.5 text-[11px] font-bold rounded-sm ${getStatusTextClass(
                  project.status
                )}`}
              >
                {project.completion}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 mt-1">
              <select
                value={project.id}
                onChange={(e) => handleProjectSwitch(e.target.value)}
                aria-label="Select property project"
                className="font-headline font-extrabold text-lg sm:text-xl text-[#0b1c30] bg-transparent pr-6 focus:outline-none cursor-pointer"
              >
                {allProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.area}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {availableSkuKeys.map((skuKey) => {
            const cfg = project.floorPlans[skuKey];
            const active = currentPlan.sku === skuKey;
            return (
              <button
                key={skuKey}
                type="button"
                onClick={() => setSelectedSku(skuKey)}
                className={`px-3.5 py-2 text-xs rounded-sm transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-black text-white font-bold'
                    : 'bg-[#eff4ff] text-[#0b1c30] hover:bg-[#dce9ff] font-semibold'
                }`}
              >
                {skuKey} · {cfg.superBuiltUpSqft.toLocaleString('en-IN')} sq.ft
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: 2D Architectural Blueprint + Specifications */}
      <div
        ref={blueprintSectionRef}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        {/* Left 8 Cols: Architectural Floor Plan Canvas */}
        <div className="lg:col-span-8 bg-white rounded-sm shadow-sm border border-[#c4c7c7]/35 p-5 sm:p-6 flex flex-col justify-between min-h-[540px]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#444748]">
                {currentPlan.subtitle}
              </p>
              <h1 className="font-headline font-bold text-lg text-[#0b1c30] mt-0.5 tabular-nums">
                {currentPlan.typeCode} · {currentPlan.superBuiltUpSqft.toLocaleString('en-IN')} sq.ft Super Built-Up
              </h1>
              {(project.landArea || project.totalUnits || project.openSpacePct || project.metroDistance) && (
                <p className="text-[11px] text-[#006d35] font-medium mt-1 tabular-nums">
                  {[
                    project.projectType || '',
                    project.landArea || '',
                    project.totalUnits ? `${project.totalUnits.toLocaleString('en-IN')} units` : '',
                    project.openSpacePct ? `${project.openSpacePct}% open space` : '',
                    project.metroDistance || '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#444748] bg-[#eff4ff] px-3 py-1.5 rounded-sm whitespace-nowrap">
              <Compass className="w-3.5 h-3.5 text-black" />
              <span>{currentPlan.vastu}</span>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center py-6 my-4 blueprint-grid rounded-sm border border-[#c4c7c7]/25 overflow-hidden px-3">
            <FloorPlanSvg
              plan={currentPlan}
              scale={scale}
              selectedRoom={selectedRoom}
              onSelectRoom={setSelectedRoom}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#c4c7c7]/25 pt-4">
            <p className="text-xs text-[#444748]">
              Hover or click any room to inspect its exact dimensions · All units in feet &amp; inches
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(0.85, Number((s - 0.1).toFixed(2))))}
                className="px-2.5 py-1.5 bg-[#eff4ff] border border-[#c4c7c7]/50 rounded-sm text-xs font-bold hover:bg-[#dce9ff] flex items-center gap-1"
              >
                <Minus className="w-3.5 h-3.5" /> Zoom
              </button>
              <button
                type="button"
                onClick={() => setScale(1)}
                aria-label="Reset blueprint zoom"
                className="p-1.5 bg-[#eff4ff] border border-[#c4c7c7]/50 rounded-sm hover:bg-[#dce9ff]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(1.25, Number((s + 0.1).toFixed(2))))}
                className="px-2.5 py-1.5 bg-[#eff4ff] border border-[#c4c7c7]/50 rounded-sm text-xs font-bold hover:bg-[#dce9ff] flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Zoom
              </button>
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Pricing & Room Breakdown */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white rounded-sm shadow-sm border border-[#c4c7c7]/35 p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#444748]">All-Inclusive Price</p>
                <p className="text-3xl font-headline font-extrabold text-[#0b1c30] tabular-nums mt-0.5">
                  {currentPlan.priceLabel}
                </p>
              </div>
              <span className="px-2.5 py-1 bg-[#8df9a8]/65 text-[#005226] text-xs font-bold rounded-sm tabular-nums whitespace-nowrap">
                {currentPlan.unitsLeft} Units Left
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 py-3 border-y border-[#c4c7c7]/25 text-xs">
              <div>
                <span className="text-[#444748] block font-medium">Carpet Area</span>
                <span className="font-bold text-[#0b1c30] tabular-nums mt-0.5 block">
                  {currentPlan.carpetSqft.toLocaleString('en-IN')} sq.ft
                </span>
              </div>
              <div>
                <span className="text-[#444748] block font-medium">Towers</span>
                <span className="font-bold text-[#0b1c30] mt-0.5 block">
                  {currentPlan.towers}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setVisitSubmitted(false);
                  setVisitOpen(true);
                }}
                className="w-full bg-black text-white py-3 text-xs font-bold rounded-sm hover:bg-[#1c1b1b] transition-colors flex items-center justify-center gap-2"
              >
                <Calendar className="w-3.5 h-3.5" />
                Schedule Site Visit
              </button>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/compare"
                  onClick={() => addToCompare(project.id)}
                  className="bg-[#eff4ff] text-[#0b1c30] border border-[#c4c7c7]/50 py-2.5 text-xs font-bold rounded-sm hover:bg-[#dce9ff] transition-colors flex items-center justify-center gap-1.5"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  Compare
                </Link>
                <button
                  type="button"
                  onClick={() => toggleSaved(project.id)}
                  className={`py-2.5 text-xs font-bold rounded-sm border transition-colors flex items-center justify-center gap-1.5 ${
                    isSaved
                      ? 'bg-[#8df9a8]/50 border-[#006d35]/40 text-[#005226]'
                      : 'bg-white border-[#c4c7c7]/50 text-[#0b1c30] hover:bg-[#eff4ff]'
                  }`}
                >
                  <Bookmark
                    className="w-3.5 h-3.5"
                    fill={isSaved ? 'currentColor' : 'none'}
                  />
                  {isSaved ? 'Saved' : 'Save'}
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-sm shadow-sm border border-[#c4c7c7]/35 p-6 flex-1 space-y-3">
            <h2 className="font-headline font-bold text-sm text-[#0b1c30]">
              Room Dimensions
            </h2>
            <div className="divide-y divide-[#c4c7c7]/25 text-xs">
              {roomRows.map((row) => {
                const active = selectedRoom === row.key;
                return (
                  <button
                    key={row.key}
                    type="button"
                    onMouseEnter={() => setSelectedRoom(row.key)}
                    onMouseLeave={() => setSelectedRoom(null)}
                    onClick={() => setSelectedRoom(active ? null : row.key)}
                    className={`w-full py-2.5 px-2 -mx-2 rounded-sm flex justify-between items-center transition-colors ${
                      active ? 'bg-[#eff4ff] text-black font-semibold' : 'text-[#444748]'
                    }`}
                  >
                    <span>{row.label}</span>
                    <span className="font-mono font-semibold text-[#0b1c30] tabular-nums">
                      {row.dim}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* INR EMI & Stamp-Duty Calculator */}
      <section className="bg-white rounded-sm shadow-sm border border-[#c4c7c7]/35 p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#c4c7c7]/25 pb-4">
          <div>
            <p className="text-xs font-semibold text-[#006d35]">
              Financial Estimator · INR
            </p>
            <h2 className="font-headline font-extrabold text-lg text-[#0b1c30] mt-0.5">
              INR Home Loan EMI &amp; Stamp-Duty Calculator
            </h2>
          </div>
          <div className="flex items-center gap-2 bg-[#eff4ff] px-3.5 py-2 rounded-sm border border-[#c4c7c7]/35 text-xs">
            <span className="text-[#444748]">Synced Unit:</span>
            <span className="font-bold text-black tabular-nums">
              {currentPlan.sku} · {currentPlan.priceLabel}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Controls */}
          <div className="lg:col-span-7 space-y-6">
            {/* Down Payment */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="font-bold text-[#0b1c30]" htmlFor="calcDownPct">
                  Down Payment
                </label>
                <span className="font-mono font-semibold text-black tabular-nums">
                  {downPct}% ({formatInrShort(finance.downAmount)})
                </span>
              </div>
              <input
                id="calcDownPct"
                type="range"
                min={10}
                max={50}
                step={5}
                value={downPct}
                onChange={(e) => setDownPct(Number(e.target.value))}
                className="w-full accent-black cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-[#747878] tabular-nums">
                <span>10% Min</span>
                <span>20% Standard</span>
                <span>35%</span>
                <span>50% Max</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Interest Rate */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-bold text-[#0b1c30]" htmlFor="calcRate">
                    Interest Rate (p.a.)
                  </label>
                  <span className="font-mono font-semibold text-black tabular-nums">
                    {annualRate.toFixed(2)}%
                  </span>
                </div>
                <input
                  id="calcRate"
                  type="range"
                  min={7.0}
                  max={11.5}
                  step={0.05}
                  value={annualRate}
                  onChange={(e) => setAnnualRate(Number(e.target.value))}
                  className="w-full accent-black cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#747878] tabular-nums">
                  <span>7.0%</span>
                  <span>9.25%</span>
                  <span>11.5%</span>
                </div>
              </div>

              {/* Loan Tenure */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-bold text-[#0b1c30]" htmlFor="calcTenure">
                    Loan Tenure
                  </label>
                  <span className="font-mono font-semibold text-black tabular-nums">
                    {tenureYears} Years
                  </span>
                </div>
                <input
                  id="calcTenure"
                  type="range"
                  min={5}
                  max={30}
                  step={1}
                  value={tenureYears}
                  onChange={(e) => setTenureYears(Number(e.target.value))}
                  className="w-full accent-black cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#747878] tabular-nums">
                  <span>5 Yrs</span>
                  <span>15 Yrs</span>
                  <span>30 Yrs</span>
                </div>
              </div>
            </div>

            {/* State Stamp Duty Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-1 items-end">
              <div className="sm:col-span-7 space-y-1.5">
                <label className="block text-xs font-bold text-[#0b1c30]" htmlFor="calcState">
                  State / Metro Stamp Duty &amp; Registration
                </label>
                <select
                  id="calcState"
                  value={stateId}
                  onChange={(e) => setStateId(e.target.value)}
                  className="w-full bg-[#eff4ff] border border-[#c4c7c7]/60 rounded-sm py-2.5 px-3 text-xs font-medium text-[#0b1c30] focus:outline-none focus:border-black"
                >
                  {STAMP_DUTY_STATES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-5">
                <label className="flex items-center gap-2.5 bg-[#eff4ff] border border-[#c4c7c7]/45 rounded-sm px-3 py-2.5 cursor-pointer text-xs font-medium text-[#0b1c30] hover:bg-[#dce9ff] transition-colors">
                  <input
                    type="checkbox"
                    checked={womanRebate}
                    onChange={(e) => setWomanRebate(e.target.checked)}
                    className="rounded-sm accent-black"
                  />
                  <span>Woman Buyer (-1% Stamp)</span>
                </label>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Live Breakdown */}
          <div className="lg:col-span-5 bg-[#eff4ff] rounded-sm border border-[#c4c7c7]/40 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#444748]">
                  Estimated Monthly EMI
                </p>
                <p className="text-3xl font-headline font-extrabold text-black tabular-nums mt-0.5">
                  ₹{Math.round(finance.emi).toLocaleString('en-IN')}
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-[#005226]">
                INR / mo
              </span>
            </div>

            {/* Principal vs Interest Bar */}
            <div className="space-y-2">
              <div className="h-2.5 w-full rounded-sm overflow-hidden flex bg-[#d3e4fe]">
                <div
                  className="bg-black h-full transition-all duration-200"
                  style={{ width: `${finance.principalShare}%` }}
                />
                <div
                  className="bg-[#006d35] h-full transition-all duration-200"
                  style={{ width: `${finance.interestShare}%` }}
                />
              </div>
              <div className="flex justify-between text-xs font-medium text-[#444748] tabular-nums">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-black inline-block" />
                  Principal ({finance.principalShare}%)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#006d35] inline-block" />
                  Interest ({finance.interestShare}%)
                </span>
              </div>
            </div>

            <div className="divide-y divide-[#c4c7c7]/35 text-xs">
              <div className="py-2 flex justify-between">
                <span className="text-[#444748]">Loan Amount (Principal)</span>
                <span className="font-mono font-semibold text-[#0b1c30] tabular-nums">
                  {formatInrShort(finance.principal)}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#444748]">Total Interest Payable</span>
                <span className="font-mono font-semibold text-[#0b1c30] tabular-nums">
                  {formatInrShort(finance.totalInterest)}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#444748]">
                  Stamp Duty ({finance.effectiveStampPct.toFixed(1)}%)
                </span>
                <span className="font-mono font-semibold text-[#0b1c30] tabular-nums">
                  {formatInrShort(finance.stampDuty)}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#444748]">Registration Charges</span>
                <span className="font-mono font-semibold text-[#0b1c30] tabular-nums">
                  {formatInrShort(finance.regFee)}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="font-bold text-[#0b1c30]">
                  Total Upfront Cash Needed
                </span>
                <span className="font-mono font-bold text-[#006d35] tabular-nums">
                  {formatInrShort(finance.upfrontCash)}
                </span>
              </div>
              <div className="pt-2.5 flex justify-between">
                <span className="font-bold text-[#0b1c30]">
                  Total Cost of Ownership
                </span>
                <span className="font-mono font-bold text-black tabular-nums">
                  {formatInrShort(finance.totalCost)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Schedule Site Visit Modal */}
      <AnimatePresence>
        {visitOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setVisitOpen(false)}
              className="fixed inset-0 bg-black/45 z-40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
            >
              <div className="bg-white border border-[#c4c7c7]/50 rounded-sm shadow-2xl w-full max-w-md overflow-hidden pointer-events-auto">
                <div className="relative h-40 bg-[#d3e4fe]">
                  <img
                    src="/images/residence-exterior.jpg"
                    alt={`${project.name} exterior architecture`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                  <button
                    type="button"
                    onClick={() => setVisitOpen(false)}
                    aria-label="Close modal"
                    className="absolute top-3 right-3 p-1.5 bg-white/90 text-[#0b1c30] rounded-sm hover:bg-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <div className="absolute bottom-3 left-4 text-white">
                    <p className="text-xs font-medium opacity-90">{project.builder}</p>
                    <p className="font-headline font-bold text-base">
                      {project.name} · {currentPlan.sku}
                    </p>
                  </div>
                </div>

                <div className="p-6">
                  {visitSubmitted ? (
                    <div className="text-center space-y-3 py-4">
                      <CheckCircle2 className="w-10 h-10 text-[#006d35] mx-auto" />
                      <h3 className="font-headline font-bold text-lg text-[#0b1c30]">
                        Visit Confirmed
                      </h3>
                      <p className="text-xs text-[#444748] leading-relaxed">
                        Your private tour of {project.name} ({currentPlan.sku}) is saved for{' '}
                        <strong>{visitDate}</strong> at <strong>{visitSlot}</strong>. You can review it anytime in the Saved &amp; Visits drawer.
                      </p>
                      <button
                        type="button"
                        onClick={() => setVisitOpen(false)}
                        className="mt-2 bg-black text-white px-5 py-2.5 text-xs font-bold rounded-sm"
                      >
                        Done
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleBookVisit} className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-[#0b1c30]">
                          Preferred Date
                        </label>
                        <input
                          type="date"
                          required
                          value={visitDate}
                          onChange={(e) => setVisitDate(e.target.value)}
                          className="w-full bg-[#eff4ff] border border-[#c4c7c7]/60 rounded-sm py-2 px-3 text-xs font-medium focus:outline-none focus:border-black"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <span className="block text-xs font-bold text-[#0b1c30]">
                          Time Slot
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                          {['10:00 AM', '11:00 AM', '03:30 PM'].map((slot) => (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => setVisitSlot(slot)}
                              className={`py-2 text-xs font-semibold rounded-sm border transition-colors ${
                                visitSlot === slot
                                  ? 'bg-black text-white border-black'
                                  : 'bg-white text-[#444748] border-[#c4c7c7]/60 hover:bg-[#eff4ff]'
                              }`}
                            >
                              {slot}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-[#0b1c30]">
                            Full Name
                          </label>
                          <input
                            type="text"
                            required
                            value={visitorName}
                            onChange={(e) => setVisitorName(e.target.value)}
                            className="w-full bg-[#eff4ff] border border-[#c4c7c7]/60 rounded-sm py-2 px-3 text-xs focus:outline-none focus:border-black"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-[#0b1c30]">
                            Phone (Optional)
                          </label>
                          <input
                            type="tel"
                            placeholder="+91 98450..."
                            value={visitorPhone}
                            onChange={(e) => setVisitorPhone(e.target.value)}
                            className="w-full bg-[#eff4ff] border border-[#c4c7c7]/60 rounded-sm py-2 px-3 text-xs focus:outline-none focus:border-black"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-black text-white py-3 text-xs font-bold rounded-sm hover:bg-[#1c1b1b] transition-colors"
                      >
                        Confirm Site Visit
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
