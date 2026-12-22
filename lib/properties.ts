export type ProjectStatus =
  | 'Ready to Move'
  | 'Under Construction'
  | 'Nearing Possession'
  | 'New Launch';

export type SkuType = '1BHK' | '2BHK' | '2.5BHK' | '3BHK' | '4BHK' | 'Villa';

export interface FloorPlanConfig {
  sku: SkuType;
  typeCode: string;
  subtitle: string;
  superBuiltUpSqft: number;
  carpetSqft: number;
  priceLabel: string;
  priceInr: number;
  unitsLeft: number;
  towers: string;
  facing: string;
  vastu: string;
  rooms: {
    living: string;
    master: string;
    bed2Label: string;
    bed2: string;
    bed3Label: string;
    bed3: string;
    kitchen: string;
    balcony: string;
    studyOrExtra?: string;
  };
}

export interface PropertyProject {
  id: string;
  builder: string;
  builderCode: string;
  builderTone: 'dark' | 'green' | 'slate' | 'muted';
  name: string;
  area: string;
  zone: string;
  coordinates: string;
  mapX: number; // percentage left
  mapY: number; // percentage top
  status: ProjectStatus;
  completion: string;
  reraId: string;
  unitsLeft: number;
  startingPriceLabel: string;
  priceRangeLabel: string;
  startingPriceInr: number;
  pricePerSqft: number;
  areaRangeLabel: string;
  transitNote: string;
  mapsQuery: string;
  skus: SkuType[];
  featuredInMap: boolean;
  defaultSku: SkuType;
  floorPlans: Record<string, FloorPlanConfig>;
  clusterCount?: number;
}

export interface BuilderProfile {
  id: string;
  name: string;
  code: string;
  tone: 'dark' | 'green' | 'slate' | 'muted';
  estYear: number;
  completedProjects: number;
  onTimeDeliveryPct: number;
  reraReg: string;
  headquarters: string;
  specialties: string;
}

export const BUILDERS: BuilderProfile[] = [
  {
    id: 'prestige-group',
    name: 'Prestige Group',
    code: 'PG',
    tone: 'dark',
    estYear: 1986,
    completedProjects: 48,
    onTimeDeliveryPct: 96,
    reraReg: '#PR-9022',
    headquarters: 'Bengaluru, Karnataka',
    specialties: 'Integrated Townships & High-Rise Residences',
  },
  {
    id: 'sobha-limited',
    name: 'Sobha Limited',
    code: 'SL',
    tone: 'slate',
    estYear: 1995,
    completedProjects: 39,
    onTimeDeliveryPct: 94,
    reraReg: '#SB-1148',
    headquarters: 'Bengaluru, Karnataka',
    specialties: 'Luxury Architecture & In-House Craftsmanship',
  },
  {
    id: 'brigade-group',
    name: 'Brigade Group',
    code: 'BG',
    tone: 'green',
    estYear: 1986,
    completedProjects: 52,
    onTimeDeliveryPct: 92,
    reraReg: '#BG-8831',
    headquarters: 'Bengaluru, Karnataka',
    specialties: 'Mixed-Use Communities & Smart Homes',
  },
  {
    id: 'godrej-properties',
    name: 'Godrej Properties',
    code: 'GP',
    tone: 'muted',
    estYear: 1990,
    completedProjects: 34,
    onTimeDeliveryPct: 95,
    reraReg: '#GP-2210',
    headquarters: 'Mumbai & Bengaluru',
    specialties: 'Green Certified Homes & Courtyard Living',
  },
];

function makePlan(
  sku: SkuType,
  superBuiltUpSqft: number,
  priceInr: number,
  unitsLeft: number,
  towers: string,
  facing = 'East Facing',
  typeCode?: string
): FloorPlanConfig {
  const carpetSqft = Math.round(superBuiltUpSqft * 0.75);
  const priceLabel = formatInrShort(priceInr);
  const defaults: Record<
    SkuType,
    { code: string; subtitle: string; rooms: FloorPlanConfig['rooms'] }
  > = {
    '1BHK': {
      code: 'Type A1',
      subtitle: `1BHK Smart Residence · ${facing}`,
      rooms: {
        living: '14\'0" × 10\'6"',
        master: '12\'0" × 10\'6"',
        bed2Label: 'Work Nook',
        bed2: '8\'6" × 7\'0"',
        bed3Label: 'Utility',
        bed3: '6\'0" × 5\'6"',
        kitchen: '8\'6" × 7\'0"',
        balcony: '8\'0" × 4\'6"',
      },
    },
    '2BHK': {
      code: 'Type B1',
      subtitle: `2BHK Classic Residence · ${facing}`,
      rooms: {
        living: '16\'0" × 11\'6"',
        master: '13\'0" × 11\'0"',
        bed2Label: 'Bedroom 2',
        bed2: '11\'0" × 10\'6"',
        bed3Label: 'Dressing',
        bed3: '7\'6" × 6\'0"',
        kitchen: '10\'0" × 7\'6"',
        balcony: '9\'0" × 5\'6"',
      },
    },
    '2.5BHK': {
      code: 'Type B2',
      subtitle: `2.5BHK Plus Study · ${facing}`,
      rooms: {
        living: '17\'0" × 12\'0"',
        master: '13\'6" × 11\'6"',
        bed2Label: 'Bedroom 2',
        bed2: '11\'6" × 10\'6"',
        bed3Label: 'Study / 0.5',
        bed3: '9\'6" × 8\'6"',
        kitchen: '10\'6" × 8\'0"',
        balcony: '9\'6" × 6\'6"',
      },
    },
    '3BHK': {
      code: 'Type C1',
      subtitle: `3BHK Corner Residence · ${facing}`,
      rooms: {
        living: '18\'6" × 12\'4"',
        master: '14\'6" × 12\'0"',
        bed2Label: 'Bedroom 2',
        bed2: '12\'0" × 11\'0"',
        bed3Label: 'Bedroom 3',
        bed3: '11\'0" × 10\'6"',
        kitchen: '11\'0" × 8\'6"',
        balcony: '10\'0" × 7\'6"',
      },
    },
    '4BHK': {
      code: 'Type D1',
      subtitle: `4BHK Sky Residence · ${facing}`,
      rooms: {
        living: '22\'0" × 14\'0"',
        master: '16\'0" × 13\'0"',
        bed2Label: 'Bedroom 2 & 3',
        bed2: '13\'0" × 11\'6"',
        bed3Label: 'Guest Suite',
        bed3: '12\'6" × 11\'0"',
        kitchen: '12\'6" × 9\'6"',
        balcony: '14\'0" × 7\'6"',
      },
    },
    Villa: {
      code: 'Type V1',
      subtitle: `Duplex Garden Villa · ${facing}`,
      rooms: {
        living: '24\'0" × 15\'0"',
        master: '17\'0" × 13\'6"',
        bed2Label: 'Bedroom 2 & 3',
        bed2: '13\'6" × 12\'0"',
        bed3Label: 'Family Lounge',
        bed3: '14\'0" × 11\'6"',
        kitchen: '13\'0" × 10\'0"',
        balcony: '18\'0" × 9\'6"',
      },
    },
  };

  const d = defaults[sku];
  return {
    sku,
    typeCode: typeCode || d.code,
    subtitle: d.subtitle,
    superBuiltUpSqft,
    carpetSqft,
    priceLabel,
    priceInr,
    unitsLeft,
    towers,
    facing,
    vastu: 'North-East Vastu Compliant',
    rooms: d.rooms,
  };
}

export const PROPERTIES: PropertyProject[] = [
  {
    id: 'prestige-park-grove',
    builder: 'Prestige Group',
    builderCode: 'PG',
    builderTone: 'dark',
    name: 'Prestige Park Grove',
    area: 'Whitefield',
    zone: 'East Zone',
    coordinates: '12.9698° N, 77.7500° E',
    mapX: 82,
    mapY: 42,
    status: 'Ready to Move',
    completion: 'Completed · Q4 2026',
    reraId: '#PR-9022',
    unitsLeft: 24,
    startingPriceLabel: '₹95L+',
    priceRangeLabel: '₹95 Lakhs – ₹2.15 Cr',
    startingPriceInr: 9500000,
    pricePerSqft: 11200,
    areaRangeLabel: '640 – 1,850 sq.ft',
    transitNote: '1.2 km to Whitefield Metro',
    mapsQuery: 'Whitefield+Bengaluru',
    skus: ['1BHK', '2BHK', '3BHK'],
    featuredInMap: true,
    defaultSku: '3BHK',
    floorPlans: {
      '1BHK': makePlan('1BHK', 640, 7200000, 6, 'Tower B', 'East Facing'),
      '2BHK': makePlan('2BHK', 1120, 12500000, 7, 'Towers A & B', 'North Facing'),
      '2.5BHK': makePlan('2.5BHK', 1380, 15500000, 3, 'Tower C', 'East Facing'),
      '3BHK': makePlan('3BHK', 1740, 19500000, 8, 'Towers A & C', 'East Facing'),
    },
  },
  {
    id: 'prestige-lakeside',
    builder: 'Prestige Group',
    builderCode: 'PG',
    builderTone: 'dark',
    name: 'Prestige Lakeside',
    area: 'Hebbal',
    zone: 'North Zone',
    coordinates: '13.0358° N, 77.5970° E',
    mapX: 46,
    mapY: 19,
    status: 'Under Construction',
    completion: 'Exp. Jun 2027',
    reraId: '#PR-9045',
    unitsLeft: 19,
    startingPriceLabel: '₹1.18 Cr+',
    priceRangeLabel: '₹1.18 Cr – ₹2.32 Cr',
    startingPriceInr: 11800000,
    pricePerSqft: 10650,
    areaRangeLabel: '1,105 – 2,180 sq.ft',
    transitNote: '1.8 km to Hebbal Flyover',
    mapsQuery: 'Hebbal+Bengaluru',
    skus: ['2BHK', '2.5BHK', '3BHK'],
    featuredInMap: true,
    defaultSku: '2.5BHK',
    floorPlans: {
      '2BHK': makePlan('2BHK', 1105, 11800000, 6, 'Tower D', 'North Facing'),
      '2.5BHK': makePlan('2.5BHK', 1420, 15100000, 7, 'Tower E', 'East Facing'),
      '3BHK': makePlan('3BHK', 1820, 19400000, 6, 'Towers D & F', 'Lake Facing'),
    },
  },
  {
    id: 'sobha-neopolis',
    builder: 'Sobha Limited',
    builderCode: 'SL',
    builderTone: 'slate',
    name: 'Sobha Neopolis',
    area: 'Panathur',
    zone: 'Outer Ring Rd',
    coordinates: '12.9362° N, 77.7024° E',
    mapX: 74,
    mapY: 56,
    status: 'Under Construction',
    completion: 'Exp. Dec 2027',
    reraId: '#SB-1148',
    unitsLeft: 42,
    startingPriceLabel: '₹1.35 Cr+',
    priceRangeLabel: '₹1.35 Cr – ₹2.85 Cr',
    startingPriceInr: 13500000,
    pricePerSqft: 12400,
    areaRangeLabel: '1,180 – 2,480 sq.ft',
    transitNote: '2.4 km to Bellandur Tech Park',
    mapsQuery: 'Panathur+Bengaluru',
    skus: ['2BHK', '2.5BHK', '3BHK', '4BHK'],
    featuredInMap: true,
    defaultSku: '3BHK',
    floorPlans: {
      '2BHK': makePlan('2BHK', 1180, 13500000, 11, 'Wing 1', 'North Facing'),
      '2.5BHK': makePlan('2.5BHK', 1460, 17900000, 9, 'Wing 2', 'East Facing'),
      '3BHK': makePlan('3BHK', 1840, 22400000, 14, 'Wing 3 & 4', 'East Facing'),
      '4BHK': makePlan('4BHK', 2480, 28500000, 8, 'Signature Wing', 'Corner East'),
    },
  },
  {
    id: 'sobha-royal-crest',
    builder: 'Sobha Limited',
    builderCode: 'SL',
    builderTone: 'slate',
    name: 'Sobha Royal Crest',
    area: 'Banashankari',
    zone: 'South-West',
    coordinates: '12.9255° N, 77.5468° E',
    mapX: 30,
    mapY: 66,
    status: 'Ready to Move',
    completion: 'Completed · Q3 2026',
    reraId: '#SB-1192',
    unitsLeft: 11,
    startingPriceLabel: '₹1.12 Cr+',
    priceRangeLabel: '₹1.12 Cr – ₹1.98 Cr',
    startingPriceInr: 11200000,
    pricePerSqft: 10150,
    areaRangeLabel: '1,240 – 1,920 sq.ft',
    transitNote: '1.1 km to Banashankari Metro',
    mapsQuery: 'Banashankari+Bengaluru',
    skus: ['2.5BHK', '3BHK'],
    featuredInMap: true,
    defaultSku: '3BHK',
    floorPlans: {
      '2.5BHK': makePlan('2.5BHK', 1380, 14000000, 5, 'Tower A', 'East Facing'),
      '3BHK': makePlan('3BHK', 1920, 19800000, 6, 'Tower B', 'North-East'),
    },
  },
  {
    id: 'brigade-valencia',
    builder: 'Brigade Group',
    builderCode: 'BG',
    builderTone: 'green',
    name: 'Brigade Valencia',
    area: 'Electronic City',
    zone: 'South Zone',
    coordinates: '12.8452° N, 77.6602° E',
    mapX: 56,
    mapY: 82,
    status: 'Nearing Possession',
    completion: 'Exp. Mar 2027',
    reraId: '#BG-8831',
    unitsLeft: 18,
    startingPriceLabel: '₹78L+',
    priceRangeLabel: '₹78 Lakhs – ₹1.62 Cr',
    startingPriceInr: 7800000,
    pricePerSqft: 8950,
    areaRangeLabel: '620 – 1,520 sq.ft',
    transitNote: '0.9 km to Hosur Road Express',
    mapsQuery: 'Electronic+City+Bengaluru',
    skus: ['1BHK', '2BHK', '2.5BHK'],
    featuredInMap: true,
    defaultSku: '2BHK',
    floorPlans: {
      '1BHK': makePlan('1BHK', 620, 5800000, 5, 'Block Cielo', 'East Facing'),
      '2BHK': makePlan('2BHK', 1080, 9600000, 8, 'Block Brisa', 'North Facing'),
      '2.5BHK': makePlan('2.5BHK', 1420, 12800000, 5, 'Block Sol', 'East Facing'),
    },
  },
  {
    id: 'godrej-splendour',
    builder: 'Godrej Properties',
    builderCode: 'GP',
    builderTone: 'muted',
    name: 'Godrej Splendour',
    area: 'Sarjapur Road',
    zone: 'South-East',
    coordinates: '12.9102° N, 77.6871° E',
    mapX: 84,
    mapY: 68,
    status: 'New Launch',
    completion: 'Exp. Aug 2028',
    reraId: '#GP-2210',
    unitsLeft: 31,
    startingPriceLabel: '₹98L+',
    priceRangeLabel: '₹98 Lakhs – ₹2.45 Cr',
    startingPriceInr: 9800000,
    pricePerSqft: 9850,
    areaRangeLabel: '980 – 2,260 sq.ft',
    transitNote: '1.6 km to Wipro SEZ Junction',
    mapsQuery: 'Sarjapur+Road+Bengaluru',
    skus: ['2BHK', '3BHK', 'Villa'],
    featuredInMap: true,
    defaultSku: '3BHK',
    floorPlans: {
      '2BHK': makePlan('2BHK', 1060, 10400000, 12, 'Tower 2', 'North Facing'),
      '3BHK': makePlan('3BHK', 1580, 15600000, 14, 'Towers 3 & 4', 'East Facing'),
      Villa: makePlan('Villa', 2260, 24500000, 5, 'Garden Row', 'East Facing'),
    },
  },
  {
    id: 'prestige-lavender-fields',
    builder: 'Prestige Group',
    builderCode: 'PG',
    builderTone: 'dark',
    name: 'Prestige Lavender Fields',
    area: 'Whitefield',
    zone: 'East Zone',
    coordinates: '12.9522° N, 77.7418° E',
    mapX: 78,
    mapY: 46,
    status: 'Under Construction',
    completion: 'Exp. May 2028',
    reraId: '#PR-9108',
    unitsLeft: 29,
    startingPriceLabel: '₹1.22 Cr+',
    priceRangeLabel: '₹1.22 Cr – ₹2.65 Cr',
    startingPriceInr: 12200000,
    pricePerSqft: 11400,
    areaRangeLabel: '1,090 – 2,350 sq.ft',
    transitNote: '2.0 km to Varthur Main Rd',
    mapsQuery: 'Varthur+Bengaluru',
    skus: ['2BHK', '3BHK', '4BHK'],
    featuredInMap: false,
    defaultSku: '3BHK',
    floorPlans: {
      '2BHK': makePlan('2BHK', 1090, 12200000, 9, 'Tower 1', 'North Facing'),
      '3BHK': makePlan('3BHK', 1650, 18900000, 13, 'Tower 3', 'East Facing'),
      '4BHK': makePlan('4BHK', 2350, 26500000, 7, 'Tower 6', 'Corner East'),
    },
  },
  {
    id: 'brigade-utopia',
    builder: 'Brigade Group',
    builderCode: 'BG',
    builderTone: 'green',
    name: 'Brigade Utopia',
    area: 'Panathur',
    zone: 'East Zone',
    coordinates: '12.9401° N, 77.7160° E',
    mapX: 70,
    mapY: 50,
    status: 'Ready to Move',
    completion: 'Completed · Q2 2026',
    reraId: '#BG-8914',
    unitsLeft: 14,
    startingPriceLabel: '₹86L+',
    priceRangeLabel: '₹86 Lakhs – ₹1.88 Cr',
    startingPriceInr: 8600000,
    pricePerSqft: 10300,
    areaRangeLabel: '790 – 1,810 sq.ft',
    transitNote: '1.5 km to Outer Ring Road',
    mapsQuery: 'Varthur+Road+Bengaluru',
    skus: ['1BHK', '2BHK', '3BHK'],
    featuredInMap: false,
    defaultSku: '2BHK',
    floorPlans: {
      '1BHK': makePlan('1BHK', 790, 8600000, 4, 'Eden Block', 'East Facing'),
      '2BHK': makePlan('2BHK', 1140, 11900000, 6, 'Serene Block', 'North Facing'),
      '3BHK': makePlan('3BHK', 1810, 18800000, 4, 'Tranquil Block', 'East Facing'),
    },
  },
  {
    id: 'godrej-ananda',
    builder: 'Godrej Properties',
    builderCode: 'GP',
    builderTone: 'muted',
    name: 'Godrej Ananda',
    area: 'Hebbal',
    zone: 'North Zone',
    coordinates: '13.0952° N, 77.6410° E',
    mapX: 54,
    mapY: 14,
    status: 'Nearing Possession',
    completion: 'Exp. Feb 2027',
    reraId: '#GP-2284',
    unitsLeft: 22,
    startingPriceLabel: '₹69L+',
    priceRangeLabel: '₹69 Lakhs – ₹1.45 Cr',
    startingPriceInr: 6900000,
    pricePerSqft: 8650,
    areaRangeLabel: '690 – 1,620 sq.ft',
    transitNote: '10 min to Airport Expressway',
    mapsQuery: 'Bagalur+Bengaluru',
    skus: ['1BHK', '2BHK', '3BHK'],
    featuredInMap: false,
    defaultSku: '2BHK',
    floorPlans: {
      '1BHK': makePlan('1BHK', 690, 6900000, 6, 'Tower Soul', 'North Facing'),
      '2BHK': makePlan('2BHK', 1050, 9400000, 10, 'Tower Peace', 'East Facing'),
      '3BHK': makePlan('3BHK', 1620, 14500000, 6, 'Tower Joy', 'East Facing'),
    },
  },
  {
    id: 'sobha-dream-acres',
    builder: 'Sobha Limited',
    builderCode: 'SL',
    builderTone: 'slate',
    name: 'Sobha Dream Acres',
    area: 'Sarjapur Road',
    zone: 'East-South',
    coordinates: '12.9278° N, 77.7192° E',
    mapX: 80,
    mapY: 60,
    status: 'Ready to Move',
    completion: 'Completed · Q1 2026',
    reraId: '#SB-1104',
    unitsLeft: 16,
    startingPriceLabel: '₹92L+',
    priceRangeLabel: '₹92 Lakhs – ₹1.48 Cr',
    startingPriceInr: 9200000,
    pricePerSqft: 9900,
    areaRangeLabel: '1,010 – 1,490 sq.ft',
    transitNote: '2.1 km to Carmelaram Station',
    mapsQuery: 'Balagere+Bengaluru',
    skus: ['2BHK', '2.5BHK'],
    featuredInMap: false,
    defaultSku: '2BHK',
    floorPlans: {
      '2BHK': makePlan('2BHK', 1010, 9200000, 9, 'Wing 18', 'East Facing'),
      '2.5BHK': makePlan('2.5BHK', 1490, 14800000, 7, 'Wing 22', 'North-East'),
    },
  },
  {
    id: 'prestige-falcon-city',
    builder: 'Prestige Group',
    builderCode: 'PG',
    builderTone: 'dark',
    name: 'Prestige Falcon City',
    area: 'Banashankari',
    zone: 'South Zone',
    coordinates: '12.8884° N, 77.5621° E',
    mapX: 36,
    mapY: 74,
    status: 'Ready to Move',
    completion: 'Completed · Q2 2026',
    reraId: '#PR-9009',
    unitsLeft: 9,
    startingPriceLabel: '₹1.38 Cr+',
    priceRangeLabel: '₹1.38 Cr – ₹2.40 Cr',
    startingPriceInr: 13800000,
    pricePerSqft: 11600,
    areaRangeLabel: '1,270 – 2,140 sq.ft',
    transitNote: '0.4 km to Konanakunte Metro',
    mapsQuery: 'Kanakapura+Road+Bengaluru',
    skus: ['2BHK', '3BHK', '4BHK'],
    featuredInMap: false,
    defaultSku: '3BHK',
    floorPlans: {
      '2BHK': makePlan('2BHK', 1270, 13800000, 3, 'Tower 2', 'North Facing'),
      '3BHK': makePlan('3BHK', 1690, 19200000, 4, 'Tower 4', 'East Facing'),
      '4BHK': makePlan('4BHK', 2140, 24000000, 2, 'Tower 7', 'Park View'),
    },
  },
  {
    id: 'brigade-el-dorado',
    builder: 'Brigade Group',
    builderCode: 'BG',
    builderTone: 'green',
    name: 'Brigade El Dorado',
    area: 'Electronic City',
    zone: 'South Zone',
    coordinates: '12.8390° N, 77.6745° E',
    mapX: 62,
    mapY: 88,
    status: 'Under Construction',
    completion: 'Exp. Nov 2027',
    reraId: '#BG-8970',
    unitsLeft: 34,
    startingPriceLabel: '₹82L+',
    priceRangeLabel: '₹82 Lakhs – ₹1.54 Cr',
    startingPriceInr: 8200000,
    pricePerSqft: 8700,
    areaRangeLabel: '940 – 1,720 sq.ft',
    transitNote: '1.4 km to Phase 2 Metro',
    mapsQuery: 'Electronic+City+Phase+2+Bengaluru',
    skus: ['2BHK', '3BHK'],
    featuredInMap: false,
    defaultSku: '2BHK',
    floorPlans: {
      '2BHK': makePlan('2BHK', 940, 8200000, 18, 'Helio Block', 'East Facing'),
      '3BHK': makePlan('3BHK', 1560, 13900000, 16, 'Jasper Block', 'North Facing'),
    },
  },
];

export const AREAS = [
  'All',
  'Whitefield',
  'Hebbal',
  'Panathur',
  'Banashankari',
  'Electronic City',
  'Sarjapur Road',
] as const;

export const ALL_SKUS: SkuType[] = [
  '1BHK',
  '2BHK',
  '2.5BHK',
  '3BHK',
  '4BHK',
  'Villa',
];

export function formatInrShort(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} Lakhs`;
  }
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function getBuilderBadgeClass(tone: PropertyProject['builderTone']): string {
  switch (tone) {
    case 'dark':
      return 'bg-[#000000] text-white';
    case 'green':
      return 'bg-[#006d35] text-white';
    case 'slate':
      return 'bg-[#dce9ff] text-[#0b1c30]';
    case 'muted':
    default:
      return 'bg-[#eff4ff] text-[#0b1c30] border border-[#c4c7c7]/40';
  }
}

export function getStatusDotClass(status: ProjectStatus): string {
  switch (status) {
    case 'Ready to Move':
    case 'Nearing Possession':
      return 'bg-[#006d35]';
    case 'Under Construction':
      return 'bg-[#d97706]';
    case 'New Launch':
    default:
      return 'bg-[#64748b]';
  }
}

export function getStatusTextClass(status: ProjectStatus): string {
  switch (status) {
    case 'Ready to Move':
    case 'Nearing Possession':
      return 'bg-[#8df9a8]/65 text-[#005226]';
    case 'Under Construction':
      return 'bg-[#ffdcc3] text-[#6e3900]';
    case 'New Launch':
    default:
      return 'bg-[#e5eeff] text-[#0b1c30]';
  }
}

export const STAMP_DUTY_STATES = [
  {
    id: 'karnataka',
    label: 'Karnataka (Bengaluru) · 5.6% Stamp + 1.0% Reg',
    stampPct: 5.6,
    regValue: 1.0,
    regMode: 'pct' as const,
  },
  {
    id: 'maharashtra',
    label: 'Maharashtra (Mumbai / Pune) · 6.0% Stamp + ₹30,000 Reg',
    stampPct: 6.0,
    regValue: 30000,
    regMode: 'flat' as const,
  },
  {
    id: 'telangana',
    label: 'Telangana (Hyderabad) · 4.0% Stamp + 0.5% Reg',
    stampPct: 4.0,
    regValue: 0.5,
    regMode: 'pct' as const,
  },
  {
    id: 'delhi-ncr',
    label: 'Delhi NCR (Gurugram) · 6.0% Stamp + 1.0% Reg',
    stampPct: 6.0,
    regValue: 1.0,
    regMode: 'pct' as const,
  },
  {
    id: 'tamil-nadu',
    label: 'Tamil Nadu (Chennai) · 7.0% Stamp + 4.0% Reg',
    stampPct: 7.0,
    regValue: 4.0,
    regMode: 'pct' as const,
  },
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'n1',
    title: 'Possession Confirmed',
    body: 'Prestige Park Grove Tower A & C ready for handover.',
    time: '2h ago',
  },
  {
    id: 'n2',
    title: 'New Tower Inventory',
    body: 'Sobha Neopolis released 14 corner 3BHK units in Wing 4.',
    time: 'Yesterday',
  },
  {
    id: 'n3',
    title: 'Price Benchmark Updated',
    body: 'Whitefield avg. rate ticked to ₹11,200/sq.ft across tracked SKUs.',
    time: '3d ago',
  },
];
