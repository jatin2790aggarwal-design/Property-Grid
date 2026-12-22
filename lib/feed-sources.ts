import { BUILDERS, type PropertyProject } from './properties';

export type FeedCategory =
  | 'Regulatory Registry'
  | 'Official Builder'
  | 'Market Portal'
  | 'Live Search Engine';

export interface FeedSourceRecord {
  id: string;
  name: string;
  category: FeedCategory;
  url: string;
  hostname: string;
  coverage: string;
  dataPoints: string[];
  syncMethod: string;
  refreshCadence: string;
  notes: string;
}

export interface FeedRunRecord {
  id: string;
  timestamp: string; // ISO string
  sourceLabel: string;
  sourceUrls: string[];
  query: string;
  builder?: string;
  area?: string;
  fetchedCount: number;
  addedCount: number;
  status: 'baseline' | 'success' | 'error';
  errorMessage?: string;
  durationMs?: number;
}

export const FEED_SOURCES: FeedSourceRecord[] = [
  {
    id: 'k-rera',
    name: 'Karnataka RERA Portal',
    category: 'Regulatory Registry',
    url: 'https://rera.karnataka.gov.in',
    hostname: 'rera.karnataka.gov.in',
    coverage: 'Bengaluru Urban & Rural (18 verified projects)',
    dataPoints: ['RERA Registration ID', 'Approval Dates', 'Completion Timelines', 'Promoter Entity', 'Project Status'],
    syncMethod: 'Baseline Audit + Live Grounding Lookup',
    refreshCadence: 'On-Demand / Monthly Audit',
    notes: 'Primary statutory authority for verifying Karnataka project registration numbers (PRM/KA/RERA/...).',
  },
  {
    id: 'prestige-constructions',
    name: 'Prestige Group Official',
    category: 'Official Builder',
    url: 'https://www.prestigeconstructions.com',
    hostname: 'www.prestigeconstructions.com',
    coverage: 'Whitefield, Panathur, Devanahalli',
    dataPoints: ['Project Launches', 'Land Area', 'Tower Counts', 'Unit Configurations', 'Possession Estimates'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers Prestige Park Grove, Raintree Park, Somerville, Pine Forest, and Parklane.',
  },
  {
    id: 'sobha-official',
    name: 'Sobha Limited Official',
    category: 'Official Builder',
    url: 'https://www.sobha.com',
    hostname: 'www.sobha.com',
    coverage: 'Panathur, Banashankari',
    dataPoints: ['Theme & Masterplan', 'Carpet / SBA Ranges', 'RERA IDs', 'Starting Prices'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers Sobha Neopolis, Royal Crest, and Dream Acres.',
  },
  {
    id: 'brigade-official',
    name: 'Brigade Group Official',
    category: 'Official Builder',
    url: 'https://www.brigadegroup.com',
    hostname: 'www.brigadegroup.com',
    coverage: 'Electronic City, Sarjapur Road, Yelahanka',
    dataPoints: ['Unit SKUs', 'Tower Floors', 'Land Acreage', 'Possession Milestones'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers Brigade Valencia, Sanctuary, and Insignia.',
  },
  {
    id: 'godrej-official',
    name: 'Godrej Properties Official',
    category: 'Official Builder',
    url: 'https://www.godrejproperties.com',
    hostname: 'www.godrejproperties.com',
    coverage: 'Sarjapur Road, Whitefield / Budigere Cross',
    dataPoints: ['Launch Pricing', 'Tower Phasing', 'BHK Variants', 'RERA Compliance'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers Godrej Lakeside Orchard, Woodscapes, and Splendour.',
  },
  {
    id: 'puravankara-official',
    name: 'Puravankara Limited Official',
    category: 'Official Builder',
    url: 'https://www.puravankara.com',
    hostname: 'www.puravankara.com',
    coverage: 'Banashankari / Kanakapura Rd, Electronic City',
    dataPoints: ['Project Configs', 'Location Corridors', 'Handover Schedules', 'Indicative Pricing'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers Purva Park Hill and Purva Silversky.',
  },
  {
    id: 'embassy-official',
    name: 'Embassy Group Official',
    category: 'Official Builder',
    url: 'https://www.embassyindia.com',
    hostname: 'www.embassyindia.com',
    coverage: 'Hebbal, Devanahalli',
    dataPoints: ['OC / Completion Status', 'Township Scale', 'Unit Sizes', 'Ultra-Luxury Pricing'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers Embassy Lake Terraces and Embassy Edge.',
  },
  {
    id: 'assetz-official',
    name: 'Assetz Property Group Official',
    category: 'Official Builder',
    url: 'https://www.assetzproperty.com',
    hostname: 'www.assetzproperty.com',
    coverage: 'Begur, Kanakapura Road, Sarjapur Road',
    dataPoints: ['Total Units', 'Open Space %', 'Lakefront Masterplan', 'RERA IDs', 'Metro Proximity'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers Assetz Canvas & Cove and Assetz Meru & Meadow.',
  },
  {
    id: 'sattva-official',
    name: 'Sattva Group Official',
    category: 'Official Builder',
    url: 'https://www.sattvagroup.com',
    hostname: 'www.sattvagroup.com',
    coverage: 'Kanakapura Road, Bommanahalli',
    dataPoints: ['OC Status', 'Botanical Park Acreage', 'Tower Counts', 'Resale Bands'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers Sattva Misty Charm and Sattva Greenage.',
  },
  {
    id: 'mahindra-official',
    name: 'Mahindra Lifespaces Official',
    category: 'Official Builder',
    url: 'https://www.mahindralifespaces.com',
    hostname: 'www.mahindralifespaces.com',
    coverage: 'Kanakapura Road, Singasandra',
    dataPoints: ['Net-Zero Energy Metrics', 'Open Space %', 'Unit Density', 'RERA IDs'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers Mahindra Eden and Mahindra Zen.',
  },
  {
    id: 'total-env-official',
    name: 'Total Environment Official',
    category: 'Official Builder',
    url: 'https://www.totalenvironment.in',
    hostname: 'www.totalenvironment.in',
    coverage: 'JP Nagar 7th Phase',
    dataPoints: ['Terrace Garden Specs', 'Low-Density Counts', 'OC Completion', 'Luxury Pricing'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers Learning to Fly in South Bengaluru.',
  },
  {
    id: 'shriram-official',
    name: 'Shriram Properties Official',
    category: 'Official Builder',
    url: 'https://www.shriramproperties.com',
    hostname: 'www.shriramproperties.com',
    coverage: 'JP Nagar 6th Phase, Attibele, Hosur Rd',
    dataPoints: ['Phased Handovers', 'Total Units', 'Value Pricing', 'RERA Phases'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers Shriram Southern Crest and Shriram 107 SouthEast.',
  },
  {
    id: 'snn-official',
    name: 'SNN Estates Official',
    category: 'Official Builder',
    url: 'https://www.snnrajcorp.com',
    hostname: 'www.snnrajcorp.com',
    coverage: 'JP Nagar, Harlur, Begur',
    dataPoints: ['Boutique Unit Density', 'Open Space %', 'RERA IDs', 'Resale Valuation'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers SNN Raj Spiritua and SNN Raj Etternia.',
  },
  {
    id: 'adarsh-official',
    name: 'Adarsh Developers Official',
    category: 'Official Builder',
    url: 'https://www.adarshdevelopers.com',
    hostname: 'www.adarshdevelopers.com',
    coverage: 'Banashankari, Sarjapur / Choodasandra',
    dataPoints: ['Luxury Tower Specs', 'Carpet Efficiency', 'Phased RERA Timelines'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers Adarsh Premia and Adarsh Tropica.',
  },
  {
    id: 'casagrand-official',
    name: 'Casagrand Official',
    category: 'Official Builder',
    url: 'https://www.casagrand.co.in',
    hostname: 'www.casagrand.co.in',
    coverage: 'Bannerghatta Road, HSR Layout',
    dataPoints: ['Low-Rise Structure', 'Amenity Count', 'RERA IDs', 'Price / Sq.Ft'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers Casagrand Hazen (Gottigere / Bannerghatta Rd).',
  },
  {
    id: 'concorde-official',
    name: 'Concorde Group Official',
    category: 'Official Builder',
    url: 'https://www.concordegroup.in',
    hostname: 'www.concordegroup.in',
    coverage: 'Bommasandra, Electronic City',
    dataPoints: ['Villa Plot Counts', 'Gated Density', 'RERA IDs', 'Carpet Ratio'],
    syncMethod: 'Curated Baseline + Live Web Grounding',
    refreshCadence: 'On-Demand via Feed Admin',
    notes: 'Covers Concorde Abode 99 Luxury Villas.',
  },
  {
    id: 'portal-99acres',
    name: '99acres Market Listings',
    category: 'Market Portal',
    url: 'https://www.99acres.com',
    hostname: 'www.99acres.com',
    coverage: 'Bengaluru Resale & Primary Market',
    dataPoints: ['Market Rate / Sq.Ft', 'Resale Availability', 'Locality Trends', 'Price Ranges'],
    syncMethod: 'Live Grounded Query (POST /api/discover)',
    refreshCadence: 'Real-Time on Pull',
    notes: 'Secondary market benchmark consulted during live Google-grounded feed pulls.',
  },
  {
    id: 'portal-magicbricks',
    name: 'Magicbricks Property Feed',
    category: 'Market Portal',
    url: 'https://www.magicbricks.com',
    hostname: 'www.magicbricks.com',
    coverage: 'Bengaluru Primary & Secondary Listings',
    dataPoints: ['Indicative Unit Pricing', 'Ready-to-Move Status', 'Builder Project Pages'],
    syncMethod: 'Live Grounded Query (POST /api/discover)',
    refreshCadence: 'Real-Time on Pull',
    notes: 'Cross-checks pricing bands and handover status during live pulls.',
  },
  {
    id: 'portal-housing',
    name: 'Housing.com Project Index',
    category: 'Market Portal',
    url: 'https://housing.com',
    hostname: 'housing.com',
    coverage: 'Bengaluru New Launches & Townships',
    dataPoints: ['Floor Area Ranges', 'Possession Dates', 'Transit Proximity'],
    syncMethod: 'Live Grounded Query (POST /api/discover)',
    refreshCadence: 'Real-Time on Pull',
    notes: 'Used for new-launch discovery and floor area verification on live queries.',
  },
  {
    id: 'portal-squareyards',
    name: 'Square Yards Market Data',
    category: 'Market Portal',
    url: 'https://www.squareyards.com',
    hostname: 'www.squareyards.com',
    coverage: 'Bengaluru Micro-Markets',
    dataPoints: ['RERA Cross-Checks', 'Per Sq.Ft Benchmarks', 'Acreage & Towers'],
    syncMethod: 'Live Grounded Query (POST /api/discover)',
    refreshCadence: 'Real-Time on Pull',
    notes: 'Cross-referenced for micro-market pricing and tower configurations.',
  },
  {
    id: 'google-search-grounding',
    name: 'Google Search Grounding Pipeline',
    category: 'Live Search Engine',
    url: 'https://www.google.com',
    hostname: 'www.google.com',
    coverage: 'All Indian Residential Builders & Corridors',
    dataPoints: ['Live Citations', 'Newly Launched Projects', 'Updated Price Bands', 'Fresh RERA IDs'],
    syncMethod: 'Server-side API Route (/api/discover)',
    refreshCadence: 'Real-Time On-Demand',
    notes: 'Executes live grounded searches against builder domains, K-RERA, and property portals with URL citation extraction.',
  },
];

export const INITIAL_BASELINE_RUN: FeedRunRecord = {
  id: 'baseline-2026-12-22',
  timestamp: '2026-12-22T07:32:00.000Z',
  sourceLabel: 'Karnataka RERA & 15 Official Builder Portals',
  sourceUrls: [
    'https://rera.karnataka.gov.in',
    ...BUILDERS.map((b) => b.website),
  ],
  query: 'Verified Bengaluru baseline — 34 projects incl. 16 South Bengaluru listings',
  builder: 'All 15 Reputed Builders',
  area: 'All Bengaluru & South Corridors',
  fetchedCount: 34,
  addedCount: 34,
  status: 'baseline',
};

export function safeHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function formatFeedTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const formatted = d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    });
    return `${formatted} IST`;
  } catch {
    return iso;
  }
}

export function formatRelativeTime(iso: string): string {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    if (!Number.isFinite(diffMs) || diffMs < 0) return 'Just now';
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  } catch {
    return '';
  }
}

export function generateSourcesMarkdown(
  projects: PropertyProject[],
  feedHistory: FeedRunRecord[]
): string {
  const lastRun = feedHistory[0] ?? INITIAL_BASELINE_RUN;
  const generatedAt = new Date().toISOString();

  const lines: string[] = [
    '# EstateGrid Property Data Feed Sources',
    '',
    `> Generated: ${formatFeedTimestamp(generatedAt)}`,
    `> Total Tracked Projects: ${projects.length}`,
    `> Registered Feed Sources: ${FEED_SOURCES.length}`,
    '',
    '## Last Feed Summary',
    '',
    `- **Last Feed Taken:** ${formatFeedTimestamp(lastRun.timestamp)}`,
    `- **Data Source:** ${lastRun.sourceLabel}`,
    `- **Query / Scope:** ${lastRun.query}`,
    `- **Status:** ${lastRun.status.toUpperCase()}`,
    `- **Results Fetched / Added:** ${lastRun.fetchedCount} fetched, ${lastRun.addedCount} added`,
    '',
    '## Registered Feed Sources',
    '',
    '| Source | Category | URL | Coverage | Sync Method | Refresh Cadence |',
    '| --- | --- | --- | --- | --- | --- |',
    ...FEED_SOURCES.map(
      (s) =>
        `| ${s.name} | ${s.category} | ${s.url} | ${s.coverage} | ${s.syncMethod} | ${s.refreshCadence} |`
    ),
    '',
    '## Feed Pull History',
    '',
    '| Timestamp | Data Source | Query / Corridor | Fetched | Added | Status |',
    '| --- | --- | --- | ---: | ---: | --- |',
    ...feedHistory.map(
      (r) =>
        `| ${formatFeedTimestamp(r.timestamp)} | ${r.sourceLabel} | ${r.query.replace(/\|/g, '/')} | ${r.fetchedCount} | ${r.addedCount} | ${r.status} |`
    ),
    '',
    '## Per-Project Source Provenance',
    '',
    '| Project | Builder | Area | Type | Total Units | Open Space | Metro Distance | K-RERA ID | Source | Gathered |',
    '| --- | --- | --- | --- | ---: | ---: | --- | --- | --- | --- |',
    ...projects.map(
      (p) =>
        `| ${p.name} | ${p.builder} | ${p.area} | ${p.projectType || 'Apartment'} | ${
          p.totalUnits ?? '—'
        } | ${p.openSpacePct ? `${p.openSpacePct}%` : '—'} | ${p.metroDistance || '—'} | \`${
          p.reraId
        }\` | ${p.sourceLabel || 'Catalog'} | ${p.gatheredAt || '—'} |`
    ),
    '',
  ];

  return lines.join('\n');
}
