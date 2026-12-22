'use client';

import React from 'react';
import type { FloorPlanConfig } from '@/lib/properties';

export type RoomKey =
  | 'living'
  | 'balcony'
  | 'kitchen'
  | 'master'
  | 'bed2'
  | 'bed3';

interface FloorPlanSvgProps {
  plan: FloorPlanConfig;
  scale: number;
  selectedRoom: RoomKey | null;
  onSelectRoom: (room: RoomKey | null) => void;
}

export function FloorPlanSvg({
  plan,
  scale,
  selectedRoom,
  onSelectRoom,
}: FloorPlanSvgProps) {
  const { rooms } = plan;

  const fillFor = (room: RoomKey, base: string, active: string) =>
    selectedRoom === room ? active : base;

  const strokeWidthFor = (room: RoomKey) => (selectedRoom === room ? 3 : 1.75);

  return (
    <svg
      className="w-full max-w-[680px] h-auto transition-transform duration-200 ease-out select-none"
      style={{ transform: `scale(${scale})` }}
      viewBox="0 0 700 460"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`Architectural 2D floor plan for ${plan.typeCode} ${plan.sku}`}
    >
      <defs>
        <pattern id="floorTile" width="16" height="16" patternUnits="userSpaceOnUse">
          <path
            d="M 16 0 L 0 0 0 16"
            fill="none"
            stroke="#0b1c30"
            strokeOpacity="0.04"
            strokeWidth="0.75"
          />
        </pattern>
      </defs>

      {/* Outer Dimension Reference Lines */}
      <line x1="40" y1="18" x2="660" y2="18" stroke="#747878" strokeWidth="1" />
      <line x1="40" y1="12" x2="40" y2="24" stroke="#747878" strokeWidth="1" />
      <line x1="660" y1="12" x2="660" y2="24" stroke="#747878" strokeWidth="1" />
      <text
        x="350"
        y="13"
        textAnchor="middle"
        fontSize="10"
        fontFamily="monospace"
        fill="#444748"
      >
        OVERALL WIDTH · {plan.superBuiltUpSqft.toLocaleString('en-IN')} SQ.FT SBU
      </text>

      {/* Outer Structural Double Wall */}
      <rect
        x="34"
        y="34"
        width="632"
        height="392"
        fill="#0b1c30"
      />
      <rect
        x="40"
        y="40"
        width="620"
        height="380"
        fill="#ffffff"
      />

      {/* Living & Dining */}
      <g
        onClick={() => onSelectRoom(selectedRoom === 'living' ? null : 'living')}
        onMouseEnter={() => onSelectRoom('living')}
        onMouseLeave={() => onSelectRoom(null)}
        className="cursor-pointer"
      >
        <rect
          x="40"
          y="40"
          width="320"
          height="220"
          fill={fillFor('living', '#eff4ff', '#dce9ff')}
          stroke="#0b1c30"
          strokeWidth={strokeWidthFor('living')}
        />
        <rect x="40" y="40" width="320" height="220" fill="url(#floorTile)" />
        {/* Minimal Sofa Silhouette */}
        <rect x="64" y="64" width="110" height="32" rx="3" fill="#ffffff" stroke="#747878" strokeWidth="1.2" />
        <rect x="64" y="64" width="110" height="10" rx="2" fill="#d3e4fe" stroke="#747878" strokeWidth="0.9" />
        <rect x="94" y="108" width="52" height="24" rx="2" fill="#ffffff" stroke="#747878" strokeWidth="1" />
        {/* Dining Table */}
        <circle cx="290" cy="100" r="24" fill="#ffffff" stroke="#747878" strokeWidth="1.2" />
        <circle cx="290" cy="68" r="5" fill="#eff4ff" stroke="#747878" strokeWidth="1" />
        <circle cx="290" cy="132" r="5" fill="#eff4ff" stroke="#747878" strokeWidth="1" />
        <circle cx="258" cy="100" r="5" fill="#eff4ff" stroke="#747878" strokeWidth="1" />
        <circle cx="322" cy="100" r="5" fill="#eff4ff" stroke="#747878" strokeWidth="1" />
        <text
          x="200"
          y="185"
          textAnchor="middle"
          fontSize="13"
          fontWeight="700"
          fill="#0b1c30"
        >
          LIVING &amp; DINING
        </text>
        <text
          x="200"
          y="206"
          textAnchor="middle"
          fontSize="11.5"
          fontFamily="monospace"
          fill="#444748"
        >
          {rooms.living}
        </text>
      </g>

      {/* Deck Balcony */}
      <g
        onClick={() => onSelectRoom(selectedRoom === 'balcony' ? null : 'balcony')}
        onMouseEnter={() => onSelectRoom('balcony')}
        onMouseLeave={() => onSelectRoom(null)}
        className="cursor-pointer"
      >
        <rect
          x="40"
          y="260"
          width="170"
          height="160"
          fill={fillFor('balcony', '#e6faec', '#c5f5d5')}
          stroke="#006d35"
          strokeWidth={strokeWidthFor('balcony')}
          strokeDasharray="6 4"
        />
        {/* Planter dots */}
        <circle cx="62" cy="396" r="9" fill="#8df9a8" stroke="#006d35" strokeWidth="1" />
        <circle cx="90" cy="396" r="7" fill="#8df9a8" stroke="#006d35" strokeWidth="1" />
        <circle cx="188" cy="396" r="9" fill="#8df9a8" stroke="#006d35" strokeWidth="1" />
        {/* Sliding glass door */}
        <line x1="78" y1="260" x2="172" y2="260" stroke="#006d35" strokeWidth="4" />
        <text
          x="125"
          y="330"
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill="#005226"
        >
          DECK BALCONY
        </text>
        <text
          x="125"
          y="350"
          textAnchor="middle"
          fontSize="11"
          fontFamily="monospace"
          fill="#006d35"
        >
          {rooms.balcony}
        </text>
      </g>

      {/* Kitchen & Utility */}
      <g
        onClick={() => onSelectRoom(selectedRoom === 'kitchen' ? null : 'kitchen')}
        onMouseEnter={() => onSelectRoom('kitchen')}
        onMouseLeave={() => onSelectRoom(null)}
        className="cursor-pointer"
      >
        <rect
          x="210"
          y="260"
          width="150"
          height="160"
          fill={fillFor('kitchen', '#ffffff', '#eff4ff')}
          stroke="#0b1c30"
          strokeWidth={strokeWidthFor('kitchen')}
        />
        {/* L-Shape Counter */}
        <path
          d="M 218 412 L 218 378 L 322 378 L 322 268 L 352 268 L 352 412 Z"
          fill="#eff4ff"
          stroke="#747878"
          strokeWidth="1.2"
        />
        {/* Sink */}
        <rect x="242" y="386" width="28" height="18" rx="2" fill="#ffffff" stroke="#747878" strokeWidth="1" />
        {/* Cooktop burners */}
        <circle cx="337" cy="312" r="4" fill="#ffffff" stroke="#747878" strokeWidth="1" />
        <circle cx="337" cy="328" r="4" fill="#ffffff" stroke="#747878" strokeWidth="1" />
        <text
          x="275"
          y="328"
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill="#0b1c30"
        >
          KITCHEN
        </text>
        <text
          x="275"
          y="348"
          textAnchor="middle"
          fontSize="10.5"
          fontFamily="monospace"
          fill="#444748"
        >
          {rooms.kitchen}
        </text>
      </g>

      {/* Master Bedroom */}
      <g
        onClick={() => onSelectRoom(selectedRoom === 'master' ? null : 'master')}
        onMouseEnter={() => onSelectRoom('master')}
        onMouseLeave={() => onSelectRoom(null)}
        className="cursor-pointer"
      >
        <rect
          x="360"
          y="40"
          width="300"
          height="185"
          fill={fillFor('master', '#ffffff', '#eff4ff')}
          stroke="#0b1c30"
          strokeWidth={strokeWidthFor('master')}
        />
        {/* King Bed */}
        <rect x="546" y="68" width="90" height="104" rx="2" fill="#eff4ff" stroke="#747878" strokeWidth="1.2" />
        <rect x="606" y="76" width="22" height="38" rx="2" fill="#ffffff" stroke="#747878" strokeWidth="0.9" />
        <rect x="606" y="124" width="22" height="38" rx="2" fill="#ffffff" stroke="#747878" strokeWidth="0.9" />
        {/* Wardrobe */}
        <rect x="370" y="48" width="110" height="20" fill="#e5eeff" stroke="#747878" strokeWidth="1" />
        <text
          x="456"
          y="134"
          textAnchor="middle"
          fontSize="13"
          fontWeight="700"
          fill="#0b1c30"
        >
          MASTER BEDROOM
        </text>
        <text
          x="456"
          y="155"
          textAnchor="middle"
          fontSize="11.5"
          fontFamily="monospace"
          fill="#444748"
        >
          {rooms.master}
        </text>
      </g>

      {/* Bedroom 2 */}
      <g
        onClick={() => onSelectRoom(selectedRoom === 'bed2' ? null : 'bed2')}
        onMouseEnter={() => onSelectRoom('bed2')}
        onMouseLeave={() => onSelectRoom(null)}
        className="cursor-pointer"
      >
        <rect
          x="360"
          y="225"
          width="165"
          height="195"
          fill={fillFor('bed2', '#ffffff', '#eff4ff')}
          stroke="#0b1c30"
          strokeWidth={strokeWidthFor('bed2')}
        />
        <rect x="394" y="346" width="84" height="60" rx="2" fill="#eff4ff" stroke="#747878" strokeWidth="1.1" />
        <rect x="400" y="384" width="32" height="16" rx="2" fill="#ffffff" stroke="#747878" strokeWidth="0.9" />
        <rect x="440" y="384" width="32" height="16" rx="2" fill="#ffffff" stroke="#747878" strokeWidth="0.9" />
        <text
          x="442"
          y="292"
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill="#0b1c30"
        >
          {rooms.bed2Label.toUpperCase()}
        </text>
        <text
          x="442"
          y="312"
          textAnchor="middle"
          fontSize="10.5"
          fontFamily="monospace"
          fill="#444748"
        >
          {rooms.bed2}
        </text>
      </g>

      {/* Bedroom 3 / Study / Dressing */}
      <g
        onClick={() => onSelectRoom(selectedRoom === 'bed3' ? null : 'bed3')}
        onMouseEnter={() => onSelectRoom('bed3')}
        onMouseLeave={() => onSelectRoom(null)}
        className="cursor-pointer"
      >
        <rect
          x="525"
          y="225"
          width="135"
          height="195"
          fill={fillFor('bed3', '#eff4ff', '#dce9ff')}
          stroke="#0b1c30"
          strokeWidth={strokeWidthFor('bed3')}
        />
        <rect x="546" y="352" width="90" height="52" rx="2" fill="#ffffff" stroke="#747878" strokeWidth="1.1" />
        <text
          x="592"
          y="292"
          textAnchor="middle"
          fontSize="11.5"
          fontWeight="700"
          fill="#0b1c30"
        >
          {rooms.bed3Label.toUpperCase()}
        </text>
        <text
          x="592"
          y="312"
          textAnchor="middle"
          fontSize="10.5"
          fontFamily="monospace"
          fill="#444748"
        >
          {rooms.bed3}
        </text>
      </g>

      {/* Main Entry Door Swing Arc */}
      <path d="M 38 118 L 62 118" stroke="#006d35" strokeWidth="3" />
      <path
        d="M 40 118 A 28 28 0 0 1 68 90"
        fill="none"
        stroke="#006d35"
        strokeWidth="1.2"
        strokeDasharray="3 2"
      />
      <text x="16" y="122" fontSize="9" fontWeight="700" fill="#006d35" textAnchor="middle">
        IN
      </text>

      {/* Footer Compass & Scale Label */}
      <g transform="translate(650, 444)">
        <text x="0" y="0" textAnchor="end" fontSize="10" fontFamily="monospace" fill="#444748">
          N ↑ · SCALE 1:100
        </text>
      </g>
    </svg>
  );
}
