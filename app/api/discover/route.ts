import { NextRequest, NextResponse } from 'next/server';
import { ai } from '@/lib/gemini';
import {
  getFeedDbStats,
  insertFeedRun,
  upsertLiveProjects,
} from '@/lib/db';
import {
  formatInrPin,
  formatInrShort,
  getAreaCoords,
  makePlan,
  type ProjectStatus,
  type PropertyProject,
  type SkuType,
} from '@/lib/properties';

export const runtime = 'nodejs';
const FEED_MODEL = 'gemini-3.5-flash-lite';

interface RawDiscoveredProject {
  name?: string;
  builder?: string;
  area?: string;
  status?: string;
  completion?: string;
  reraId?: string;
  landArea?: string;
  startingPriceCr?: number;
  maxPriceCr?: number;
  pricePerSqft?: number;
  minSqft?: number;
  maxSqft?: number;
  skus?: string[];
  transitNote?: string;
  sourceUrl?: string;
  totalUnits?: number;
  towerInfo?: string;
  openSpacePct?: number;
  projectType?: string;
  highlightTag?: string;
  carpetRatioPct?: number;
  metroDistance?: string;
}

const VALID_SKUS: SkuType[] = [
  '1BHK',
  '2BHK',
  '2.5BHK',
  '3BHK',
  '3.5BHK',
  '4BHK',
  '5BHK',
  'Villa',
];

function sanitizeUrl(url: string | undefined): string | undefined {
  if (!url || typeof url !== 'string') return undefined;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function normalizeStatus(raw: string | undefined): ProjectStatus {
  const s = (raw || '').toLowerCase();
  if (s.includes('ready') || s.includes('completed') || s.includes('oc')) {
    return 'Ready to Move';
  }
  if (s.includes('nearing') || s.includes('2026') || s.includes('early 2027')) {
    return 'Nearing Possession';
  }
  if (s.includes('launch') || s.includes('upcoming') || s.includes('pre-launch')) {
    return 'New Launch';
  }
  return 'Under Construction';
}

function getBuilderMeta(builderName: string): {
  code: string;
  tone: PropertyProject['builderTone'];
} {
  const b = builderName.toLowerCase();
  if (b.includes('prestige')) return { code: 'PG', tone: 'dark' };
  if (b.includes('sobha')) return { code: 'SL', tone: 'slate' };
  if (b.includes('brigade')) return { code: 'BG', tone: 'green' };
  if (b.includes('godrej')) return { code: 'GP', tone: 'muted' };
  if (b.includes('purva') || b.includes('puravankara') || b.includes('provident')) return { code: 'PL', tone: 'dark' };
  if (b.includes('embassy')) return { code: 'EG', tone: 'slate' };
  if (b.includes('assetz')) return { code: 'AP', tone: 'green' };
  if (b.includes('sattva')) return { code: 'SG', tone: 'dark' };
  if (b.includes('mahindra')) return { code: 'ML', tone: 'green' };
  if (b.includes('total environment')) return { code: 'TE', tone: 'slate' };
  if (b.includes('shriram')) return { code: 'SP', tone: 'muted' };
  if (b.includes('snn')) return { code: 'SE', tone: 'dark' };
  if (b.includes('adarsh')) return { code: 'AD', tone: 'slate' };
  if (b.includes('casagrand')) return { code: 'CG', tone: 'muted' };
  if (b.includes('concorde')) return { code: 'CC', tone: 'green' };
  const parts = builderName.trim().split(/\s+/);
  const code =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : builderName.slice(0, 2).toUpperCase() || 'BG';
  return { code, tone: 'slate' };
}

function extractJsonArray(text: string): RawDiscoveredProject[] {
  const cleaned = text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Could not parse structured JSON array from live search response.');
  }

  const slice = cleaned.slice(start, end + 1);
  const parsed = JSON.parse(slice);
  if (!Array.isArray(parsed)) {
    throw new Error('Expected an array of discovered property projects.');
  }
  return parsed;
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  let reqBuilder = 'All Major Builders';
  let reqArea = 'Bengaluru';
  let targetDesc = 'Top residential builders in Bengaluru';
  let saveProjects = true;
  let useWebSearch = true;

  try {
    const body = await req.json().catch(() => ({}));
    const rawBuilder =
      typeof body.builder === 'string' ? body.builder.trim().slice(0, 80) : '';
    const rawArea =
      typeof body.area === 'string' ? body.area.trim().slice(0, 80) : 'Bengaluru';
    const rawQuery =
      typeof body.query === 'string' ? body.query.trim().slice(0, 140) : '';
    const count = Math.min(8, Math.max(2, Number(body.count) || 5));
    if (typeof body.saveProjects === 'boolean') {
      saveProjects = body.saveProjects;
    }
    if (typeof body.useWebSearch === 'boolean') {
      useWebSearch = body.useWebSearch;
    }

    reqBuilder = rawBuilder || 'All Major Builders';
    reqArea = rawArea || 'Bengaluru';
    targetDesc = rawQuery
      ? rawQuery
      : `${reqBuilder} residential apartment projects in ${reqArea}`;

    if (!process.env.GEMINI_API_KEY) {
      const errorMsg =
        'GEMINI_API_KEY is not configured on the server. Please configure it in Settings > Secrets.';
      let feedRun = undefined;
      let stats = undefined;
      try {
        feedRun = insertFeedRun({
          timestamp: new Date().toISOString(),
          sourceLabel: 'Google Search Grounding',
          sourceUrls: [],
          query: targetDesc,
          builder: reqBuilder,
          area: reqArea,
          model: FEED_MODEL,
          fetchedCount: 0,
          addedCount: 0,
          status: 'error',
          errorMessage: errorMsg,
          durationMs: Date.now() - startedAt,
        });
        stats = getFeedDbStats();
      } catch {
        // Keep returning the primary configuration error
      }
      return NextResponse.json(
        { error: errorMsg, feedRun, stats },
        { status: 500 }
      );
    }

    const runSourceLabel = useWebSearch
      ? 'Google Search Grounding'
      : 'Gemini Model Knowledge (No Web Search)';
    const runModelTag = useWebSearch ? FEED_MODEL : `${FEED_MODEL}:no-search`;

    const promptIntro = useWebSearch
      ? `Search official builder websites, Karnataka RERA listings, and major Indian real estate portals (99acres, Magicbricks, Housing.com, SquareYards) in real time for up to ${count} real, verifiable residential projects matching: "${targetDesc}".`
      : `Using your existing knowledge (no live web search), list up to ${count} real residential projects matching: "${targetDesc}". Only include projects you know exist, use "Pending Verification" if unsure of the exact RERA ID, and omit sourceUrl if you are not certain of the exact link.`;

    const promptOutro = useWebSearch
      ? 'Be strictly grounded in search results and use realistic current INR pricing.'
      : 'Use realistic INR market pricing estimates and do not fabricate URLs or RERA IDs.';

    const prompt = `${promptIntro}

Return ONLY a valid JSON array (no prose before or after) with objects using these exact keys:
- "name": string (official project name)
- "builder": string (official developer name)
- "area": string (micro-market / neighborhood, e.g. Whitefield, Sarjapur Road, Hebbal, Devanahalli, Panathur, Yelahanka, Electronic City, Banashankari, Kanakapura Road, or another real area)
- "status": string ("Ready to Move" | "Under Construction" | "Nearing Possession" | "New Launch")
- "completion": string (e.g. "Exp. Dec 2028" or "Completed · OC Received")
- "reraId": string (official PRM/KA/RERA/... number if publicly listed, else "Pending Verification")
- "landArea": string (e.g. "14.5 Acres · 6 Towers")
- "startingPriceCr": number (lowest unit price in INR Crores, e.g. 1.45 for ₹1.45 Cr, 0.78 for ₹78 Lakhs)
- "maxPriceCr": number (highest unit price in INR Crores)
- "pricePerSqft": number (approximate market price per sq.ft in INR, e.g. 13200)
- "minSqft": number (smallest unit super built-up sq.ft)
- "maxSqft": number (largest unit super built-up sq.ft)
- "skus": array of strings chosen only from ["1BHK", "2BHK", "2.5BHK", "3BHK", "3.5BHK", "4BHK", "5BHK", "Villa"]
- "transitNote": string (concise landmark/metro/road proximity under 45 chars)
- "totalUnits": number (total apartments or villas in project, if published)
- "towerInfo": string (e.g. "4 Towers · B+G+28 Floors")
- "openSpacePct": number (percentage of open/green landscaped space, e.g. 75)
- "projectType": string ("Apartment" | "Villa" | "Township")
- "highlightTag": string (short standout feature, e.g. "Net-Zero Energy" or "Lakefront Township")
- "carpetRatioPct": number (approx carpet-to-super-built-up ratio percent, e.g. 72)
- "metroDistance": string (e.g. "1.1 km · Yelachenahalli Metro")
- "sourceUrl": string (https URL if known)

${promptOutro}`;

    const interaction = useWebSearch
      ? await ai.interactions.create({
          model: FEED_MODEL,
          input: prompt,
          tools: [{ type: 'google_search' }],
          store: false,
        })
      : await ai.interactions.create({
          model: FEED_MODEL,
          input: prompt,
          response_format: { type: 'text', mime_type: 'application/json' },
          store: false,
        });

    const rawText = interaction.output_text ?? '';
    if (!rawText.trim()) {
      const errorMsg = useWebSearch
        ? 'Live search returned an empty response. Please try another query.'
        : 'Feed pull returned an empty response. Please try another query.';
      let feedRun = undefined;
      let stats = undefined;
      try {
        feedRun = insertFeedRun({
          timestamp: new Date().toISOString(),
          sourceLabel: runSourceLabel,
          sourceUrls: [],
          query: targetDesc,
          builder: reqBuilder,
          area: reqArea,
          model: runModelTag,
          fetchedCount: 0,
          addedCount: 0,
          status: 'error',
          errorMessage: errorMsg,
          durationMs: Date.now() - startedAt,
        });
        stats = getFeedDbStats();
      } catch {
        // Ignore secondary DB logging errors
      }
      return NextResponse.json(
        { error: errorMsg, feedRun, stats },
        { status: 502 }
      );
    }

    // Extract grounded citation URLs
    const citations: Array<{ url: string; title?: string }> = [];
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url) {
                const safe = sanitizeUrl(ann.url);
                if (safe && !citations.some((c) => c.url === safe)) {
                  citations.push({ url: safe, title: ann.title });
                }
              }
            }
          }
        }
      }
    }

    const rawItems = extractJsonArray(rawText);
    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);
    const sourceDomains = Array.from(
      new Set(
        citations
          .map((c) => {
            try {
              return new URL(c.url).hostname.replace(/^www\./, '');
            } catch {
              return '';
            }
          })
          .filter(Boolean)
      )
    );
    const sourcesSummary = !useWebSearch
      ? 'Gemini Model Knowledge (No Web Search)'
      : sourceDomains.length > 0
      ? sourceDomains.slice(0, 3).join(', ') +
        (sourceDomains.length > 3 ? ` +${sourceDomains.length - 3}` : '')
      : 'Google Search Grounding';

    const projects: PropertyProject[] = rawItems
      .filter((item) => item && typeof item.name === 'string' && item.name.trim().length > 1)
      .slice(0, 8)
      .map((item, idx) => {
        const name = item.name!.trim();
        const builder = (item.builder || (reqBuilder !== 'All Major Builders' ? reqBuilder : 'Verified Developer')).trim();
        const area = (item.area || reqArea || 'Bengaluru').trim();
        const meta = getBuilderMeta(builder);
        const geo = getAreaCoords(area);

        const startCr =
          typeof item.startingPriceCr === 'number' && Number.isFinite(item.startingPriceCr) && item.startingPriceCr > 0.15
            ? item.startingPriceCr
            : 1.15;
        const maxCr =
          typeof item.maxPriceCr === 'number' && Number.isFinite(item.maxPriceCr) && item.maxPriceCr >= startCr
            ? item.maxPriceCr
            : startCr * 1.9;
        const startingPriceInr = Math.round(startCr * 10000000);
        const maxPriceInr = Math.round(maxCr * 10000000);
        const pricePerSqft =
          typeof item.pricePerSqft === 'number' && Number.isFinite(item.pricePerSqft) && item.pricePerSqft > 3000
            ? Math.round(item.pricePerSqft)
            : 11800;

        const minSqft =
          typeof item.minSqft === 'number' && Number.isFinite(item.minSqft) && item.minSqft >= 350
            ? Math.round(item.minSqft)
            : 1050;
        const maxSqft =
          typeof item.maxSqft === 'number' && Number.isFinite(item.maxSqft) && item.maxSqft >= minSqft
            ? Math.round(item.maxSqft)
            : Math.max(minSqft + 600, 1850);

        const filteredSkus = Array.isArray(item.skus)
          ? Array.from(
              new Set(
                item.skus
                  .map((s) => String(s).replace(/\s+/g, '').toUpperCase())
                  .map((s) => (s === 'VILLA' ? 'Villa' : s))
                  .filter((s): s is SkuType => VALID_SKUS.includes(s as SkuType))
              )
            )
          : [];
        const skus: SkuType[] = filteredSkus.length > 0 ? filteredSkus : ['2BHK', '3BHK'];

        const floorPlans: Record<string, ReturnType<typeof makePlan>> = {};
        skus.forEach((sku, sIdx) => {
          const ratio = skus.length > 1 ? sIdx / (skus.length - 1) : 0.5;
          const sqft = Math.round(minSqft + (maxSqft - minSqft) * ratio);
          const price = Math.round(startingPriceInr + (maxPriceInr - startingPriceInr) * ratio);
          floorPlans[sku] = makePlan(
            sku,
            sqft,
            price,
            Math.max(3, 14 - sIdx * 2),
            `Tower ${String.fromCharCode(65 + sIdx)}`,
            sIdx % 2 === 0 ? 'East Facing' : 'North Facing'
          );
        });

        const reraId = (item.reraId || 'Pending Verification').trim();
        const shortRera = reraId.includes('/PR/')
          ? `PR/${reraId.split('/PR/')[1]}`
          : reraId.slice(0, 18);

        const slug = `${builder}-${name}`
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

        const citationUrl = useWebSearch
          ? sanitizeUrl(item.sourceUrl) || citations[idx % Math.max(1, citations.length)]?.url
          : undefined;
        let hostLabel = useWebSearch ? 'Live Web Search' : 'Model Knowledge (Unverified)';
        if (citationUrl) {
          try {
            hostLabel = new URL(citationUrl).hostname.replace(/^www\./, '');
          } catch {
            hostLabel = 'Live Web Search';
          }
        }

        const totalUnits =
          typeof item.totalUnits === 'number' && Number.isFinite(item.totalUnits) && item.totalUnits > 5
            ? Math.round(item.totalUnits)
            : undefined;
        const openSpacePct =
          typeof item.openSpacePct === 'number' && Number.isFinite(item.openSpacePct) && item.openSpacePct >= 10 && item.openSpacePct <= 95
            ? Math.round(item.openSpacePct)
            : undefined;
        const carpetRatioPct =
          typeof item.carpetRatioPct === 'number' && Number.isFinite(item.carpetRatioPct) && item.carpetRatioPct >= 45 && item.carpetRatioPct <= 95
            ? Math.round(item.carpetRatioPct)
            : undefined;
        const acreMatch = item.landArea ? String(item.landArea).match(/(\d+(\.\d+)?)/) : null;
        const acresNum = acreMatch ? Number(acreMatch[1]) : 0;
        const densityUnitsPerAcre =
          totalUnits && acresNum > 0 ? Math.round(totalUnits / acresNum) : undefined;
        const pTypeRaw = (item.projectType || '').toLowerCase();
        const projectType: PropertyProject['projectType'] = pTypeRaw.includes('villa')
          ? 'Villa'
          : pTypeRaw.includes('township')
          ? 'Township'
          : 'Apartment';
        const areaLower = area.toLowerCase();
        const southBengaluru =
          /jp nagar|jayanagar|kanakapura|banashankari|bannerghatta|begur|bommanahalli|singasandra|harlur|electronic|bommasandra|attibele|hsr|south/i.test(
            `${areaLower} ${geo.zone}`
          );

        return {
          id: `live-${slug}`,
          builder,
          builderCode: meta.code,
          builderTone: meta.tone,
          name,
          area,
          zone: geo.zone,
          coordinates: geo.coordinates,
          mapX: geo.mapX,
          mapY: geo.mapY,
          status: normalizeStatus(item.status),
          completion: (item.completion || 'Timeline TBC').trim(),
          reraId,
          shortRera,
          landArea: item.landArea ? String(item.landArea).trim() : undefined,
          totalUnits,
          towerInfo: item.towerInfo ? String(item.towerInfo).trim() : undefined,
          openSpacePct,
          densityUnitsPerAcre,
          projectType,
          highlightTag: item.highlightTag ? String(item.highlightTag).trim() : undefined,
          carpetRatioPct,
          metroDistance: item.metroDistance ? String(item.metroDistance).trim() : undefined,
          southBengaluru,
          unitsLeft: Math.floor(8 + ((idx * 7) % 28)),
          startingPriceLabel: formatInrPin(startingPriceInr),
          priceRangeLabel: `${formatInrShort(startingPriceInr)} – ${formatInrShort(maxPriceInr)}`,
          startingPriceInr,
          pricePerSqft,
          areaRangeLabel: `${minSqft.toLocaleString('en-IN')} – ${maxSqft.toLocaleString('en-IN')} sq.ft`,
          transitNote: (item.transitNote || `${area} · Bengaluru Corridor`).trim(),
          mapsQuery: encodeURIComponent(`${name} ${area} Bengaluru`),
          skus,
          featuredInMap: true,
          defaultSku: skus.includes('3BHK') ? '3BHK' : skus[0],
          floorPlans,
          sourceLabel: hostLabel,
          sourceUrl: citationUrl,
          discoveredLive: true,
          gatheredAt: today,
        };
      });

    const durationMs = Date.now() - startedAt;
    const feedRunId = `feed-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const feedRun = insertFeedRun({
      id: feedRunId,
      timestamp: nowIso,
      sourceLabel: sourcesSummary,
      sourceUrls: citations.map((c) => c.url),
      query: targetDesc,
      builder: reqBuilder,
      area: reqArea,
      model: runModelTag,
      fetchedCount: projects.length,
      addedCount: 0,
      status: 'success',
      durationMs,
    });

    let addedCount = 0;
    if (saveProjects && projects.length > 0) {
      addedCount = upsertLiveProjects(projects, feedRun.id);
    }
    const updatedRun =
      addedCount > 0
        ? insertFeedRun({ ...feedRun, model: runModelTag, addedCount })
        : feedRun;
    const stats = getFeedDbStats();

    return NextResponse.json({
      projects,
      citations,
      sourcesSummary,
      usedWebSearch: useWebSearch,
      gatheredAt: nowIso,
      durationMs,
      query: targetDesc,
      feedRun: updatedRun,
      addedCount,
      stats,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    const isQuota =
      message.includes('429') ||
      message.toLowerCase().includes('quota') ||
      message.toLowerCase().includes('resource_exhausted');
    const isAuth =
      message.includes('403') ||
      message.toLowerCase().includes('api_key') ||
      message.toLowerCase().includes('permission_denied');

    const friendlyError = isQuota
      ? useWebSearch
        ? 'Live search quota reached on Google Search grounding. You can retry without Web Search below or check your API key tier in Settings > Secrets.'
        : 'API rate limit reached. Please wait a minute and retry, or check your API key tier in Settings > Secrets.'
      : isAuth
      ? 'Unable to authenticate with Gemini API. Please check GEMINI_API_KEY in Settings > Secrets.'
      : `Live discovery failed: ${message}`;

    let feedRun = undefined;
    let stats = undefined;
    try {
      feedRun = insertFeedRun({
        timestamp: new Date().toISOString(),
        sourceLabel: useWebSearch
          ? 'Google Search Grounding'
          : 'Gemini Model Knowledge (No Web Search)',
        sourceUrls: [],
        query: targetDesc,
        builder: reqBuilder,
        area: reqArea,
        model: useWebSearch ? FEED_MODEL : `${FEED_MODEL}:no-search`,
        fetchedCount: 0,
        addedCount: 0,
        status: 'error',
        errorMessage: friendlyError,
        durationMs: Date.now() - startedAt,
      });
      stats = getFeedDbStats();
    } catch {
      // Ignore secondary DB logging errors
    }

    return NextResponse.json(
      {
        error: friendlyError,
        quotaExhausted: isQuota,
        usedWebSearch: useWebSearch,
        feedRun,
        stats,
      },
      { status: isQuota ? 429 : isAuth ? 403 : 500 }
    );
  }
}
