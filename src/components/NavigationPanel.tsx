import React, {useMemo, useState} from 'react';
import {
  Clock,
  LocateFixed,
  Navigation,
  RefreshCw,
  Route as RouteIcon,
} from 'lucide-react';
import {TrafficBadge} from './TrafficBadge';
import type {
  LatLngPoint,
  PlacePoint,
  RouteOption,
  TravelModeKey,
} from '../types/routing';
import {formatTravelModeLabel} from '../services/googleRouting';

interface NavigationPanelProps {
  origin: PlacePoint | null;
  destination: PlacePoint | null;
  activeRoute: RouteOption | null;
  travelMode: TravelModeKey;
  gpsCoords: LatLngPoint | null;
  accuracyMeters: number | null;
  isWatching: boolean;
  isRefreshing: boolean;
  onToggleWatch: () => void;
  onRefreshRoute: () => void;
  onGoHome: () => void;
}

function haversineKm(a: LatLngPoint, b: LatLngPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const NavigationPanel: React.FC<NavigationPanelProps> = ({
  origin,
  destination,
  activeRoute,
  travelMode,
  gpsCoords,
  accuracyMeters,
  isWatching,
  isRefreshing,
  onToggleWatch,
  onRefreshRoute,
  onGoHome,
}) => {
  const [demoStepProgress, setDemoStepProgress] = useState(0);

  const totalSteps = activeRoute?.steps.length ?? 0;

  const {remainingKm, remainingMin, etaLabel} = useMemo(() => {
    if (!activeRoute) {
      return {remainingKm: 0, remainingMin: 0, etaLabel: '--:--'};
    }

    let remKm = activeRoute.distanceKm;
    let remMin = activeRoute.durationMin;

    if (activeRoute.dataSource === 'demo' && totalSteps > 0) {
      const ratio = Math.max(0, 1 - demoStepProgress / totalSteps);
      remKm = Number((activeRoute.distanceKm * ratio).toFixed(2));
      remMin = Math.max(
        demoStepProgress >= totalSteps ? 0 : 1,
        Math.round(activeRoute.durationMin * ratio)
      );
    } else if (gpsCoords && destination) {
      const straightToDest = haversineKm(gpsCoords, destination.location);
      const totalStraight = origin
        ? Math.max(0.2, haversineKm(origin.location, destination.location))
        : activeRoute.distanceKm;
      const ratio = Math.min(1.15, Math.max(0, straightToDest / totalStraight));
      remKm = Number((activeRoute.distanceKm * Math.min(1, ratio)).toFixed(2));
      remMin = Math.max(1, Math.round(activeRoute.durationMin * Math.min(1, ratio)));
    }

    const arrival = new Date(Date.now() + remMin * 60000);
    const formattedEta = arrival.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    });

    return {
      remainingKm: remKm,
      remainingMin: remMin,
      etaLabel: `${formattedEta} IST`,
    };
  }, [activeRoute, demoStepProgress, destination, gpsCoords, origin, totalSteps]);

  if (!activeRoute || !origin || !destination) {
    return (
      <div className="p-5 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
          <Navigation className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">
            No Active Route Selected
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Choose a starting point and destination in Mysuru first to launch
            live navigation.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoHome}
          className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
        >
          Plan a Route
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Live Navigation Summary Header */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 border border-slate-800">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium text-emerald-400 flex items-center gap-1.5">
              {isWatching && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
              <span>
                {activeRoute.dataSource === 'demo'
                  ? 'Demo Mode Navigation'
                  : isWatching
                  ? 'Live GPS Tracking Active'
                  : 'Navigation Ready'}
              </span>
            </div>
            <h2 className="text-base font-bold text-white truncate mt-1">
              To {destination.name}
            </h2>
            <p className="text-xs text-slate-400 truncate mt-0.5">
              From {origin.name} · {formatTravelModeLabel(travelMode)}
            </p>
          </div>
          <button
            type="button"
            onClick={onRefreshRoute}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            <span>Refresh</span>
          </button>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-800">
          <div>
            <div className="text-[11px] text-slate-400">Remaining</div>
            <div className="text-lg font-bold font-mono tabular-nums text-white">
              {remainingKm} km
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Time Left</div>
            <div className="text-lg font-bold font-mono tabular-nums text-emerald-400">
              {remainingMin} min
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Est. Arrival</div>
            <div className="text-sm font-bold font-mono tabular-nums text-white mt-1">
              {etaLabel}
            </div>
          </div>
        </div>
      </div>

      {/* GPS Position Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <LocateFixed className="w-4 h-4 text-blue-700 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900">
                Current GPS Coordinates
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 truncate">
                {gpsCoords
                  ? `${gpsCoords.lat.toFixed(5)}, ${gpsCoords.lng.toFixed(5)}${
                      accuracyMeters ? ` (±${accuracyMeters}m)` : ''
                    }`
                  : 'GPS not locked yet'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleWatch}
            className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isWatching
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
            }`}
          >
            {isWatching ? 'Pause GPS' : 'Track GPS'}
          </button>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
          <TrafficBadge level={activeRoute.trafficLevel} />
          <span className="text-slate-500 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            <span>
              {activeRoute.dataSource === 'live'
                ? 'Live traffic ETA'
                : activeRoute.dataSource === 'estimated'
                ? 'Estimated ETA'
                : 'Demo simulation'}
            </span>
          </span>
        </div>

        {activeRoute.dataSource === 'demo' && totalSteps > 0 && (
          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
              <span className="font-medium">Demo Progress Simulation</span>
              <span className="font-mono tabular-nums">
                Step {Math.min(demoStepProgress + 1, totalSteps)} / {totalSteps}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={totalSteps}
              value={demoStepProgress}
              onChange={(e) => setDemoStepProgress(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          </div>
        )}
      </div>

      {/* Turn-by-Turn Instructions */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <RouteIcon className="w-4 h-4 text-emerald-600" />
            <span>Route Maneuvers</span>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {activeRoute.steps.length} steps
          </span>
        </div>
        <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto panel-scroll">
          {activeRoute.steps.length === 0 ? (
            <div className="p-4 text-xs text-slate-500">
              Follow the highlighted path on the map to {destination.name}.
            </div>
          ) : (
            activeRoute.steps.map((step, idx) => {
              const completed =
                activeRoute.dataSource === 'demo' && idx < demoStepProgress;
              return (
                <div
                  key={idx}
                  className={`px-4 py-3 flex items-start justify-between gap-3 ${
                    completed ? 'opacity-50 bg-slate-50' : ''
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-mono font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <p className="text-xs text-slate-800 leading-relaxed">
                      {step.instruction}
                    </p>
                  </div>
                  <div className="text-right shrink-0 font-mono tabular-nums text-[11px] text-slate-500">
                    <div>{step.distanceKm} km</div>
                    <div>{step.durationMin} min</div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
