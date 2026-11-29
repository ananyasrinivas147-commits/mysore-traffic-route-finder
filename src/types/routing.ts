export type TravelModeKey = 'car' | 'two_wheeler' | 'bus' | 'walking';

export type TrafficLevel =
  | 'Low'
  | 'Moderate'
  | 'Heavy'
  | 'Very Heavy'
  | 'Not Applicable';

export type DataSourceType = 'live' | 'estimated' | 'demo';

export type ScreenId =
  | 'home'
  | 'results'
  | 'navigation'
  | 'algorithm'
  | 'about';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface PlacePoint {
  name: string;
  address?: string;
  location: LatLngPoint;
  placeId?: string;
  source: 'gps' | 'places_api' | 'manual_graph';
}

export interface RouteStep {
  instruction: string;
  distanceKm: number;
  durationMin: number;
  maneuver?: string;
  startLocation?: LatLngPoint;
  endLocation?: LatLngPoint;
}

export interface RouteOption {
  id: string;
  label: string;
  isFastest: boolean;
  distanceKm: number;
  durationMin: number;
  staticDurationMin: number | null;
  trafficLevel: TrafficLevel;
  timeSavedMin: number;
  viaSummary: string;
  dataSource: DataSourceType;
  warnings: string[];
  routeLabels: string[];
  path: LatLngPoint[];
  steps: RouteStep[];
  /** Present when computed by Google Routes JS SDK for native createPolylines() */
  sdkRouteRef?: google.maps.routes.Route;
}

export interface PopularMysuruQuery {
  id: string;
  name: string;
  searchQuery: string;
  category: string;
  graphNodeId: string;
}
