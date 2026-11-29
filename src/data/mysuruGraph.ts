import type {PopularMysuruQuery, TravelModeKey, TrafficLevel} from '../types/routing';

export interface GraphNode {
  id: string;
  name: string;
  shortName: string;
  area: string;
  isLandmark: boolean;
  /** SVG layout coordinates (0..800 x 0..480) for Dijkstra visualization */
  svgX: number;
  svgY: number;
  /** Approximate intersection coordinates for academic graph / demo mode only */
  demoCoords: {lat: number; lng: number};
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  roadName: string;
  distanceKm: number;
  /** Base car travel time in minutes under free-flow conditions */
  baseCarMin: number;
  /** Typical congestion multiplier factor (1.0 = free flow) */
  baseCongestionFactor: number;
}

export const MYSURU_CENTER = {lat: 12.3052, lng: 76.6458};

export const POPULAR_MYSURU_QUERIES: PopularMysuruQuery[] = [
  {
    id: 'railway-station',
    name: 'Mysuru Railway Station',
    searchQuery: 'Mysuru Junction Railway Station, Mysuru, Karnataka',
    category: 'Transit Hub',
    graphNodeId: 'railway_station',
  },
  {
    id: 'city-bus-stand',
    name: 'City Bus Stand',
    searchQuery: 'Mysuru City Bus Stand, KR Circle, Mysuru, Karnataka',
    category: 'Bus Terminal',
    graphNodeId: 'city_bus_stand',
  },
  {
    id: 'mysore-palace',
    name: 'Mysore Palace',
    searchQuery: 'Mysore Palace, Sayyaji Rao Rd, Mysuru, Karnataka',
    category: 'Heritage',
    graphNodeId: 'mysore_palace',
  },
  {
    id: 'mysore-zoo',
    name: 'Mysore Zoo',
    searchQuery: 'Sri Chamarajendra Zoological Gardens, Mysuru, Karnataka',
    category: 'Landmark',
    graphNodeId: 'mysore_zoo',
  },
  {
    id: 'kr-circle',
    name: 'KR Circle',
    searchQuery: 'Krishnaraja Circle, Mysuru, Karnataka',
    category: 'Central Junction',
    graphNodeId: 'kr_circle',
  },
  {
    id: 'vvce-college',
    name: 'VVCE College',
    searchQuery: 'Vidyavardhaka College of Engineering, Gokulam, Mysuru, Karnataka',
    category: 'Campus',
    graphNodeId: 'vvce_college',
  },
  {
    id: 'kuvempunagar',
    name: 'Kuvempunagar',
    searchQuery: 'Kuvempunagar Complex, Mysuru, Karnataka',
    category: 'Residential',
    graphNodeId: 'kuvempunagar',
  },
  {
    id: 'mall-of-mysore',
    name: 'Mall of Mysore',
    searchQuery: 'Mall of Mysore, Indira Nagar, Mysuru, Karnataka',
    category: 'Shopping',
    graphNodeId: 'mall_of_mysore',
  },
];

export const MYSURU_GRAPH_NODES: GraphNode[] = [
  {
    id: 'vvce_college',
    name: 'VVCE College (Gokulam)',
    shortName: 'VVCE',
    area: 'Gokulam 3rd Stage',
    isLandmark: true,
    svgX: 110,
    svgY: 75,
    demoCoords: {lat: 12.3365, lng: 76.6187},
  },
  {
    id: 'hunsur_rd_jn',
    name: 'Hunsur Rd Junction',
    shortName: 'Hunsur Jn',
    area: 'Paduvarahalli',
    isLandmark: false,
    svgX: 215,
    svgY: 165,
    demoCoords: {lat: 12.3186, lng: 76.6258},
  },
  {
    id: 'bannimantap',
    name: 'Bannimantap Circle',
    shortName: 'Bannimantap',
    area: 'Bannimantap',
    isLandmark: false,
    svgX: 430,
    svgY: 75,
    demoCoords: {lat: 12.3315, lng: 76.6536},
  },
  {
    id: 'fountain_circle',
    name: 'Fountain Circle',
    shortName: 'Fountain Cir',
    area: 'Lashkar Mohalla',
    isLandmark: false,
    svgX: 590,
    svgY: 135,
    demoCoords: {lat: 12.3202, lng: 76.6606},
  },
  {
    id: 'railway_station',
    name: 'Mysuru Railway Station',
    shortName: 'Railway Stn',
    area: 'Medar Block',
    isLandmark: true,
    svgX: 350,
    svgY: 185,
    demoCoords: {lat: 12.3125, lng: 76.6458},
  },
  {
    id: 'city_bus_stand',
    name: 'City Bus Stand',
    shortName: 'Bus Stand',
    area: 'Devaraja Mohalla',
    isLandmark: true,
    svgX: 475,
    svgY: 205,
    demoCoords: {lat: 12.3095, lng: 76.6524},
  },
  {
    id: 'kr_circle',
    name: 'KR Circle',
    shortName: 'KR Circle',
    area: 'City Center',
    isLandmark: true,
    svgX: 465,
    svgY: 280,
    demoCoords: {lat: 12.3081, lng: 76.6531},
  },
  {
    id: 'mysore_palace',
    name: 'Mysore Palace',
    shortName: 'Palace',
    area: 'Agrahara',
    isLandmark: true,
    svgX: 535,
    svgY: 330,
    demoCoords: {lat: 12.3052, lng: 76.6552},
  },
  {
    id: 'hardinge_circle',
    name: 'Hardinge Circle',
    shortName: 'Hardinge Cir',
    area: 'Gun House',
    isLandmark: false,
    svgX: 625,
    svgY: 295,
    demoCoords: {lat: 12.3059, lng: 76.6608},
  },
  {
    id: 'mysore_zoo',
    name: 'Mysore Zoo',
    shortName: 'Zoo',
    area: 'Ittige Gudu',
    isLandmark: true,
    svgX: 695,
    svgY: 360,
    demoCoords: {lat: 12.3022, lng: 76.6641},
  },
  {
    id: 'mall_of_mysore',
    name: 'Mall of Mysore',
    shortName: 'Mall of Mysuru',
    area: 'Indira Nagar',
    isLandmark: true,
    svgX: 700,
    svgY: 430,
    demoCoords: {lat: 12.2974, lng: 76.6643},
  },
  {
    id: 'bogadi_ring',
    name: 'Bogadi Ring Rd',
    shortName: 'Bogadi Ring',
    area: 'Bogadi',
    isLandmark: false,
    svgX: 110,
    svgY: 315,
    demoCoords: {lat: 12.2998, lng: 76.6056},
  },
  {
    id: 'chamarajapuram',
    name: 'Chamarajapuram',
    shortName: 'Chamarajapuram',
    area: 'JLB Road',
    isLandmark: false,
    svgX: 335,
    svgY: 345,
    demoCoords: {lat: 12.2994, lng: 76.6423},
  },
  {
    id: 'kuvempunagar',
    name: 'Kuvempunagar',
    shortName: 'Kuvempunagar',
    area: 'Kuvempunagar',
    isLandmark: true,
    svgX: 245,
    svgY: 430,
    demoCoords: {lat: 12.286, lng: 76.6285},
  },
];

export const MYSURU_GRAPH_EDGES: GraphEdge[] = [
  {
    id: 'e1',
    from: 'vvce_college',
    to: 'hunsur_rd_jn',
    roadName: 'Gokulam Main Rd',
    distanceKm: 2.3,
    baseCarMin: 6,
    baseCongestionFactor: 1.15,
  },
  {
    id: 'e2',
    from: 'vvce_college',
    to: 'bannimantap',
    roadName: 'KRS Rd & Ring Rd',
    distanceKm: 4.1,
    baseCarMin: 9,
    baseCongestionFactor: 1.08,
  },
  {
    id: 'e3',
    from: 'vvce_college',
    to: 'bogadi_ring',
    roadName: 'Outer Ring Rd (West)',
    distanceKm: 4.8,
    baseCarMin: 9,
    baseCongestionFactor: 1.05,
  },
  {
    id: 'e4',
    from: 'hunsur_rd_jn',
    to: 'railway_station',
    roadName: 'Hunsur Rd',
    distanceKm: 2.4,
    baseCarMin: 6,
    baseCongestionFactor: 1.28,
  },
  {
    id: 'e5',
    from: 'hunsur_rd_jn',
    to: 'bogadi_ring',
    roadName: 'Bogadi Rd',
    distanceKm: 2.9,
    baseCarMin: 7,
    baseCongestionFactor: 1.12,
  },
  {
    id: 'e6',
    from: 'hunsur_rd_jn',
    to: 'chamarajapuram',
    roadName: 'Kukkarahalli Lake Rd',
    distanceKm: 2.7,
    baseCarMin: 7,
    baseCongestionFactor: 1.18,
  },
  {
    id: 'e7',
    from: 'bannimantap',
    to: 'railway_station',
    roadName: 'JLB Rd (North)',
    distanceKm: 2.4,
    baseCarMin: 6,
    baseCongestionFactor: 1.2,
  },
  {
    id: 'e8',
    from: 'bannimantap',
    to: 'fountain_circle',
    roadName: 'Bangalore-Mysore Rd',
    distanceKm: 1.8,
    baseCarMin: 5,
    baseCongestionFactor: 1.25,
  },
  {
    id: 'e9',
    from: 'fountain_circle',
    to: 'city_bus_stand',
    roadName: 'Irwin Rd',
    distanceKm: 1.6,
    baseCarMin: 5,
    baseCongestionFactor: 1.38,
  },
  {
    id: 'e10',
    from: 'fountain_circle',
    to: 'hardinge_circle',
    roadName: 'Ashoka Rd Bypass',
    distanceKm: 2.1,
    baseCarMin: 5,
    baseCongestionFactor: 1.22,
  },
  {
    id: 'e11',
    from: 'railway_station',
    to: 'city_bus_stand',
    roadName: 'Irwin Rd (West)',
    distanceKm: 1.1,
    baseCarMin: 4,
    baseCongestionFactor: 1.45,
  },
  {
    id: 'e12',
    from: 'railway_station',
    to: 'kr_circle',
    roadName: 'D. Devaraj Urs Rd',
    distanceKm: 1.4,
    baseCarMin: 5,
    baseCongestionFactor: 1.42,
  },
  {
    id: 'e13',
    from: 'railway_station',
    to: 'chamarajapuram',
    roadName: 'JLB Rd (Central)',
    distanceKm: 1.8,
    baseCarMin: 5,
    baseCongestionFactor: 1.2,
  },
  {
    id: 'e14',
    from: 'city_bus_stand',
    to: 'kr_circle',
    roadName: 'Sayyaji Rao Rd',
    distanceKm: 0.7,
    baseCarMin: 3,
    baseCongestionFactor: 1.55,
  },
  {
    id: 'e15',
    from: 'city_bus_stand',
    to: 'hardinge_circle',
    roadName: 'Albert Victor Rd',
    distanceKm: 1.3,
    baseCarMin: 4,
    baseCongestionFactor: 1.3,
  },
  {
    id: 'e16',
    from: 'kr_circle',
    to: 'mysore_palace',
    roadName: 'Palace North Gate Rd',
    distanceKm: 0.9,
    baseCarMin: 3,
    baseCongestionFactor: 1.4,
  },
  {
    id: 'e17',
    from: 'kr_circle',
    to: 'chamarajapuram',
    roadName: 'Chamaraja Double Rd',
    distanceKm: 1.6,
    baseCarMin: 5,
    baseCongestionFactor: 1.25,
  },
  {
    id: 'e18',
    from: 'mysore_palace',
    to: 'hardinge_circle',
    roadName: 'Palace East Blvd',
    distanceKm: 1.0,
    baseCarMin: 3,
    baseCongestionFactor: 1.32,
  },
  {
    id: 'e19',
    from: 'mysore_palace',
    to: 'chamarajapuram',
    roadName: 'Maharana Pratap Rd',
    distanceKm: 1.8,
    baseCarMin: 5,
    baseCongestionFactor: 1.22,
  },
  {
    id: 'e20',
    from: 'mysore_palace',
    to: 'mall_of_mysore',
    roadName: 'MG Rd & Race Course Rd',
    distanceKm: 2.3,
    baseCarMin: 6,
    baseCongestionFactor: 1.18,
  },
  {
    id: 'e21',
    from: 'hardinge_circle',
    to: 'mysore_zoo',
    roadName: 'Lokaranjan Mahal Rd',
    distanceKm: 1.1,
    baseCarMin: 3,
    baseCongestionFactor: 1.25,
  },
  {
    id: 'e22',
    from: 'mysore_zoo',
    to: 'mall_of_mysore',
    roadName: 'Indira Nagar Main Rd',
    distanceKm: 1.2,
    baseCarMin: 4,
    baseCongestionFactor: 1.15,
  },
  {
    id: 'e23',
    from: 'bogadi_ring',
    to: 'kuvempunagar',
    roadName: 'New Kantharaj Urs Rd',
    distanceKm: 3.1,
    baseCarMin: 7,
    baseCongestionFactor: 1.1,
  },
  {
    id: 'e24',
    from: 'chamarajapuram',
    to: 'kuvempunagar',
    roadName: 'Panchamantra Rd',
    distanceKm: 2.4,
    baseCarMin: 6,
    baseCongestionFactor: 1.18,
  },
  {
    id: 'e25',
    from: 'kuvempunagar',
    to: 'mall_of_mysore',
    roadName: 'Nanjangud Rd & Lalitha Mahal Rd',
    distanceKm: 4.9,
    baseCarMin: 11,
    baseCongestionFactor: 1.16,
  },
];

export type TrafficScenario = 'low' | 'moderate' | 'heavy';

export function computeEdgeWeightMinutes(
  edge: GraphEdge,
  mode: TravelModeKey,
  scenario: TrafficScenario
): number {
  const scenarioMultiplier =
    scenario === 'low' ? 0.92 : scenario === 'moderate' ? 1.12 : 1.45;

  if (mode === 'walking') {
    // Average pedestrian pace ~4.8 km/h (12.5 min per km), unaffected by road traffic
    return Number((edge.distanceKm * 12.5).toFixed(1));
  }

  if (mode === 'two_wheeler') {
    // Two-wheelers filter moderately faster through Mysuru urban junctions
    const congestionEffect = 1 + (edge.baseCongestionFactor * scenarioMultiplier - 1) * 0.55;
    return Number((edge.baseCarMin * 0.82 * Math.max(0.9, congestionEffect)).toFixed(1));
  }

  if (mode === 'bus') {
    // City buses include stops and wider turning radius
    const congestionEffect = edge.baseCongestionFactor * scenarioMultiplier;
    return Number((edge.baseCarMin * 1.28 * congestionEffect + 0.8).toFixed(1));
  }

  // Car
  return Number((edge.baseCarMin * edge.baseCongestionFactor * scenarioMultiplier).toFixed(1));
}

export function classifyDemoTraffic(
  avgCongestionFactor: number,
  mode: TravelModeKey
): TrafficLevel {
  if (mode === 'walking' || mode === 'bus') {
    return 'Not Applicable';
  }
  if (avgCongestionFactor <= 1.15) return 'Low';
  if (avgCongestionFactor <= 1.32) return 'Moderate';
  if (avgCongestionFactor <= 1.55) return 'Heavy';
  return 'Very Heavy';
}

export function findNearestGraphNode(lat: number, lng: number): GraphNode {
  let best = MYSURU_GRAPH_NODES[0];
  let bestDist = Infinity;
  for (const node of MYSURU_GRAPH_NODES) {
    const dLat = node.demoCoords.lat - lat;
    const dLng = node.demoCoords.lng - lng;
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < bestDist) {
      bestDist = distSq;
      best = node;
    }
  }
  return best;
}
