import {MYSURU_CENTER} from '../data/mysuruGraph';
import type {
  DataSourceType,
  LatLngPoint,
  PlacePoint,
  RouteOption,
  RouteStep,
  TrafficLevel,
  TravelModeKey,
} from '../types/routing';

function isQuotaError(err: unknown): boolean {
  const msg = String(err instanceof Error ? err.message : err).toUpperCase();
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('QUOTA') ||
    msg.includes('429')
  );
}

export function mapTravelModeToSdk(
  mode: TravelModeKey
): google.maps.TravelModeString {
  switch (mode) {
    case 'car':
      return 'DRIVING';
    case 'two_wheeler':
      return 'TWO_WHEELER';
    case 'bus':
      return 'TRANSIT';
    case 'walking':
      return 'WALKING';
  }
}

export function formatTravelModeLabel(mode: TravelModeKey): string {
  switch (mode) {
    case 'car':
      return 'Car';
    case 'two_wheeler':
      return 'Two-Wheeler';
    case 'bus':
      return 'Public Transport / Bus';
    case 'walking':
      return 'Walking';
  }
}

function classifyLiveTraffic(
  durationMin: number,
  staticDurationMin: number | null,
  mode: TravelModeKey,
  route: google.maps.routes.Route
): TrafficLevel {
  if (mode === 'walking' || mode === 'bus') {
    return 'Not Applicable';
  }

  let hasTrafficJam = false;
  let slowRatio = 0;
  const speedPaths = route.speedPaths;
  if (Array.isArray(speedPaths) && speedPaths.length > 0) {
    let slowCount = 0;
    for (const sp of speedPaths) {
      if (String(sp.speed) === 'TRAFFIC_JAM') {
        hasTrafficJam = true;
      } else if (String(sp.speed) === 'SLOW') {
        slowCount++;
      }
    }
    slowRatio = slowCount / speedPaths.length;
  }

  if (staticDurationMin && staticDurationMin > 0) {
    const ratio = durationMin / staticDurationMin;
    if (ratio > 1.55 || (hasTrafficJam && ratio > 1.3)) return 'Very Heavy';
    if (ratio > 1.28 || hasTrafficJam || slowRatio > 0.4) return 'Heavy';
    if (ratio > 1.1 || slowRatio > 0.15) return 'Moderate';
    return 'Low';
  }

  if (hasTrafficJam) return 'Heavy';
  if (slowRatio > 0.25) return 'Moderate';
  return 'Low';
}

function toLatLngPoint(
  pt: google.maps.LatLng | google.maps.LatLngAltitude | null | undefined
): LatLngPoint | undefined {
  if (!pt) return undefined;
  const rawLat = (pt as unknown as {lat: number | (() => number)}).lat;
  const rawLng = (pt as unknown as {lng: number | (() => number)}).lng;
  const lat = typeof rawLat === 'function' ? rawLat.call(pt) : Number(rawLat);
  const lng = typeof rawLng === 'function' ? rawLng.call(pt) : Number(rawLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  return {lat, lng};
}

function extractSteps(route: google.maps.routes.Route): RouteStep[] {
  const legs = route.legs;
  if (!Array.isArray(legs) || legs.length === 0) return [];
  const steps: RouteStep[] = [];

  for (const leg of legs) {
    if (!Array.isArray(leg.steps)) continue;
    for (const step of leg.steps) {
      const distKm = Number(((step.distanceMeters ?? 0) / 1000).toFixed(2));
      const durMin = Math.max(1, Math.round((step.staticDurationMillis ?? 60000) / 60000));
      const instruction =
        step.instructions?.trim() ||
        (step.transitDetails?.transitLine?.name
          ? `Take ${step.transitDetails.transitLine.name}`
          : 'Continue along route');

      steps.push({
        instruction,
        distanceKm: distKm,
        durationMin: durMin,
        maneuver: step.maneuver ? String(step.maneuver) : undefined,
        startLocation: toLatLngPoint(step.startLocation),
        endLocation: toLatLngPoint(step.endLocation),
      });
    }
  }
  return steps;
}

export async function computeLiveGoogleRoutes(
  routesLib: google.maps.RoutesLibrary,
  origin: LatLngPoint,
  destination: LatLngPoint,
  mode: TravelModeKey
): Promise<RouteOption[]> {
  const sdkTravelMode = mapTravelModeToSdk(mode);
  const supportsTraffic = mode === 'car' || mode === 'two_wheeler';

  const request: google.maps.routes.ComputeRoutesRequest = {
    origin: {lat: origin.lat, lng: origin.lng},
    destination: {lat: destination.lat, lng: destination.lng},
    travelMode: sdkTravelMode,
    computeAlternativeRoutes: true,
    region: 'in',
    language: 'en-IN',
    fields: [
      'path',
      'distanceMeters',
      'durationMillis',
      'staticDurationMillis',
      'viewport',
      'legs',
      'speedPaths',
      'routeLabels',
      'warnings',
    ],
    ...(supportsTraffic
      ? {
          routingPreference: 'TRAFFIC_AWARE_OPTIMAL' as google.maps.routes.RoutingPreferenceString,
          extraComputations: ['TRAFFIC_ON_POLYLINE' as google.maps.routes.ComputeRoutesExtraComputationString],
        }
      : {}),
  };

  try {
    const response = await routesLib.Route.computeRoutes(request);
    const rawRoutes = response.routes ?? [];
    if (rawRoutes.length === 0) {
      return [];
    }

    const mapped: RouteOption[] = rawRoutes.map((route, idx) => {
      const distanceMeters = route.distanceMeters ?? 0;
      const durationMillis = route.durationMillis ?? route.staticDurationMillis ?? 0;
      const staticDurationMillis = route.staticDurationMillis ?? null;

      const distanceKm = Number((distanceMeters / 1000).toFixed(2));
      const durationMin = Math.max(1, Math.round(durationMillis / 60000));
      const staticDurationMin =
        staticDurationMillis !== null
          ? Math.max(1, Math.round(staticDurationMillis / 60000))
          : null;

      const pathCoords: LatLngPoint[] = (route.path ?? [])
        .map((pt) => toLatLngPoint(pt))
        .filter((pt): pt is LatLngPoint => Boolean(pt));

      const dataSource: DataSourceType = supportsTraffic ? 'live' : 'estimated';
      const trafficLevel = classifyLiveTraffic(
        durationMin,
        staticDurationMin,
        mode,
        route
      );

      const warnings = [...(route.warnings ?? [])];
      if (mode === 'walking' || mode === 'two_wheeler') {
        const betaNotice =
          'Beta notice: Walking and two-wheeler routes are in beta and may occasionally miss sidewalks, pedestrian paths, or dedicated two-wheeler lanes.';
        if (!warnings.some((w) => w.toLowerCase().includes('beta'))) {
          warnings.push(betaNotice);
        }
      }

      const steps = extractSteps(route);
      const firstStepRoad =
        steps.find((s) => s.instruction.length > 0)?.instruction ?? '';

      return {
        id: `live-route-${idx + 1}`,
        label: `Route ${idx + 1}`,
        isFastest: false,
        distanceKm,
        durationMin,
        staticDurationMin,
        trafficLevel,
        timeSavedMin: 0,
        viaSummary:
          firstStepRoad.slice(0, 65) ||
          (route.routeLabels?.join(', ') || 'Via Google Routes'),
        dataSource,
        warnings,
        routeLabels: (route.routeLabels ?? []).map(String),
        path: pathCoords,
        steps,
        sdkRouteRef: route,
      };
    });

    // Rank strictly by fastest travel time for the selected mode
    mapped.sort((a, b) => a.durationMin - b.durationMin);
    const fastestDur = mapped[0].durationMin;

    return mapped.map((r, idx) => ({
      ...r,
      isFastest: idx === 0,
      label: idx === 0 ? 'Recommended Fastest Route' : `Alternative Route ${idx}`,
      timeSavedMin: idx === 0 ? 0 : Math.max(0, r.durationMin - fastestDur),
    }));
  } catch (err) {
    if (isQuotaError(err)) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    throw err;
  }
}

export async function resolvePlaceByQuery(
  placesLib: google.maps.PlacesLibrary,
  name: string,
  searchQuery: string
): Promise<PlacePoint | null> {
  try {
    const {places} = await placesLib.Place.searchByText({
      textQuery: searchQuery,
      fields: ['displayName', 'formattedAddress', 'location', 'id'],
      locationBias: {
        center: MYSURU_CENTER,
        radius: 25000,
      },
      region: 'in',
      maxResultCount: 1,
    });

    const first = places?.[0];
    if (!first || !first.location) {
      return null;
    }

    return {
      name: first.displayName || name,
      address: first.formattedAddress || 'Mysuru, Karnataka',
      location: {
        lat: first.location.lat(),
        lng: first.location.lng(),
      },
      placeId: first.id,
      source: 'places_api',
    };
  } catch (err) {
    if (isQuotaError(err)) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    throw err;
  }
}
