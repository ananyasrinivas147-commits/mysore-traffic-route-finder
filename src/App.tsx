import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {APIProvider} from '@vis.gl/react-google-maps';
import {
  AlertCircle,
  ArrowUpDown,
  Bike,
  Bus,
  Car,
  Compass,
  Footprints,
  GitBranch,
  Home,
  Info,
  LocateFixed,
  Navigation,
  RefreshCw,
  Route as RouteIcon,
  Zap,
} from 'lucide-react';
import {computeDemoModeRoutes} from './algorithms/dijkstra';
import {AboutProjectScreen} from './components/AboutProjectScreen';
import {DijkstraDemoScreen} from './components/DijkstraDemoScreen';
import {MysuruMapCanvas} from './components/MysuruMapCanvas';
import {NavigationPanel} from './components/NavigationPanel';
import {PlaceSearchInput} from './components/PlaceSearchInput';
import {RouteAssistantCard} from './components/RouteAssistantCard';
import {TrafficBadge} from './components/TrafficBadge';
import {
  FallbackMapsLibProvider,
  LiveMapsLibProvider,
  useMapsLibContext,
} from './context/MapsLibContext';
import {
  MYSURU_GRAPH_NODES,
  POPULAR_MYSURU_QUERIES,
  findNearestGraphNode,
  type TrafficScenario,
} from './data/mysuruGraph';
import {useGeolocation} from './hooks/useGeolocation';
import {
  computeLiveGoogleRoutes,
  formatTravelModeLabel,
  resolvePlaceByQuery,
} from './services/googleRouting';
import type {
  DataSourceType,
  PlacePoint,
  PopularMysuruQuery,
  RouteOption,
  ScreenId,
  TravelModeKey,
} from './types/routing';

const TRANSPORT_MODES: {
  key: TravelModeKey;
  label: string;
  Icon: React.ComponentType<{className?: string}>;
}[] = [
  {key: 'car', label: 'Car', Icon: Car},
  {key: 'two_wheeler', label: '2-Wheeler', Icon: Bike},
  {key: 'bus', label: 'Bus', Icon: Bus},
  {key: 'walking', label: 'Walking', Icon: Footprints},
];

const NAV_ITEMS: {
  id: ScreenId;
  label: string;
  Icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'home', label: 'Home', Icon: Home},
  {id: 'results', label: 'Results', Icon: RouteIcon},
  {id: 'navigation', label: 'Navigate', Icon: Navigation},
  {id: 'algorithm', label: 'Dijkstra', Icon: GitBranch},
  {id: 'about', label: 'About', Icon: Info},
];

interface WorkspaceProps {
  mapsApiKey: string;
  configLoaded: boolean;
  quotaExceeded: boolean;
}

const PlannerWorkspace: React.FC<WorkspaceProps> = ({
  mapsApiKey,
  configLoaded,
  quotaExceeded,
}) => {
  const {placesLib, routesLib} = useMapsLibContext();
  const isLiveMapsAvailable = Boolean(mapsApiKey) && !quotaExceeded;

  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [demoScenario, setDemoScenario] = useState<TrafficScenario>('moderate');

  const [origin, setOrigin] = useState<PlacePoint | null>(null);
  const [destination, setDestination] = useState<PlacePoint | null>(null);
  const [travelMode, setTravelMode] = useState<TravelModeKey>('car');

  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [routingLoading, setRoutingLoading] = useState<boolean>(false);
  const [routingError, setRoutingError] = useState<string | null>(null);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string | null>(null);

  const {
    coords: gpsCoords,
    accuracyMeters,
    status: gpsStatus,
    errorMessage: gpsError,
    isWatching,
    requestCurrentLocation,
    startWatching,
    stopWatching,
  } = useGeolocation();

  // If no Google Maps key is configured after server check, default cleanly to Demo Mode
  useEffect(() => {
    if (configLoaded && !mapsApiKey) {
      setIsDemoMode(true);
    }
  }, [configLoaded, mapsApiKey]);

  const handleUseCurrentGps = useCallback(async () => {
    const point = await requestCurrentLocation();
    if (point) {
      setOrigin({
        name: 'Current GPS Location',
        address: `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`,
        location: point,
        source: 'gps',
      });
    }
  }, [requestCurrentLocation]);

  // Attempt initial GPS detection on mount (respects browser permission prompt)
  useEffect(() => {
    void handleUseCurrentGps();
  }, [handleUseCurrentGps]);

  const calculateRoutes = useCallback(
    async (navigateToResults: boolean) => {
      if (!origin || !destination) {
        setRoutingError(
          'Please select both a starting location and a destination in Mysuru.'
        );
        return;
      }

      setRoutingLoading(true);
      setRoutingError(null);

      try {
        let computed: RouteOption[] = [];

        if (!isDemoMode && isLiveMapsAvailable) {
          if (!routesLib) {
            setRoutingError(
              'Google Maps Routes library is still initializing. Please try again in a moment or switch to Demo Mode.'
            );
            setRoutingLoading(false);
            return;
          }

          computed = await computeLiveGoogleRoutes(
            routesLib,
            origin.location,
            destination.location,
            travelMode
          );

          if (computed.length === 0) {
            setRoutingError(
              `No ${formatTravelModeLabel(travelMode).toLowerCase()} routes were returned by Google Routes API between these two locations. Try another mode or enable Demo Mode.`
            );
            setRoutes([]);
            setSelectedRouteId(null);
            setRoutingLoading(false);
            return;
          }
        } else {
          // Explicit Demo Mode calculation via Mysuru Dijkstra Graph
          const srcNode = findNearestGraphNode(
            origin.location.lat,
            origin.location.lng
          );
          const dstNode = findNearestGraphNode(
            destination.location.lat,
            destination.location.lng
          );
          if (srcNode.id === dstNode.id) {
            setRoutingError(
              'Selected start and destination map to the same Mysuru graph junction. Pick two distinct locations.'
            );
            setRoutes([]);
            setSelectedRouteId(null);
            setRoutingLoading(false);
            return;
          }
          computed = computeDemoModeRoutes(
            srcNode.id,
            dstNode.id,
            travelMode,
            demoScenario
          );
        }

        setRoutes(computed);
        setSelectedRouteId(computed[0]?.id ?? null);
        setLastUpdatedLabel(
          new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            timeZone: 'Asia/Kolkata',
          })
        );

        if (navigateToResults) {
          setActiveScreen('results');
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to fetch route data right now.';
        setRoutingError(
          `${message} You can retry or switch to Demo Mode for the college graph simulation.`
        );
        setRoutes([]);
        setSelectedRouteId(null);
      } finally {
        setRoutingLoading(false);
      }
    },
    [
      origin,
      destination,
      isDemoMode,
      isLiveMapsAvailable,
      routesLib,
      travelMode,
      demoScenario,
    ]
  );

  // Recalculate automatically when transport mode, demo mode, or demo traffic scenario changes while routes are displayed
  useEffect(() => {
    if (
      origin &&
      destination &&
      (activeScreen === 'results' || activeScreen === 'navigation')
    ) {
      void calculateRoutes(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [travelMode, isDemoMode, demoScenario]);

  async function handleQuickPresetDestination(preset: PopularMysuruQuery) {
    setRoutingError(null);
    if (!isDemoMode && isLiveMapsAvailable && placesLib) {
      try {
        const resolved = await resolvePlaceByQuery(
          placesLib,
          preset.name,
          preset.searchQuery
        );
        if (resolved) {
          setDestination(resolved);
          return;
        }
      } catch {
        // Fall through to graph node fallback only if Places search fails
      }
    }
    const graphNode = MYSURU_GRAPH_NODES.find(
      (n) => n.id === preset.graphNodeId
    );
    if (graphNode) {
      setDestination({
        name: preset.name,
        address: `${graphNode.area}, Mysuru`,
        location: graphNode.demoCoords,
        source: 'manual_graph',
      });
    }
  }

  function handleSwapLocations() {
    const prevOrigin = origin;
    setOrigin(destination);
    setDestination(prevOrigin);
  }

  function handleSelectManualDemoOrigin(nodeId: string) {
    const node = MYSURU_GRAPH_NODES.find((n) => n.id === nodeId);
    if (!node) return;
    setOrigin({
      name: node.name,
      address: `${node.area}, Mysuru`,
      location: node.demoCoords,
      source: 'manual_graph',
    });
  }

  const selectedRoute = useMemo(
    () => routes.find((r) => r.id === selectedRouteId) ?? routes[0] ?? null,
    [routes, selectedRouteId]
  );

  const activeDataSource: DataSourceType =
    selectedRoute?.dataSource ?? (isDemoMode ? 'demo' : 'live');

  const isMapScreen =
    activeScreen === 'home' ||
    activeScreen === 'results' ||
    activeScreen === 'navigation';

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 text-slate-900">
      {/* Quota Banner (Case A Demo Key Defense) */}
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm flex flex-wrap items-center justify-center gap-2">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
          {!isDemoMode && (
            <button
              type="button"
              onClick={() => setIsDemoMode(true)}
              className="px-2.5 py-1 rounded-lg bg-amber-900 text-white text-xs font-semibold hover:bg-amber-800 cursor-pointer"
            >
              Switch to Demo Mode
            </button>
          )}
        </div>
      )}

      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="bg-[#0B1120] text-white border-b border-slate-800 px-4 md:px-6 h-14 flex items-center justify-between gap-8 sticky top-0 z-40 shrink-0">
        {/* Zone 1: Brand Title (single text element) */}
        <button
          type="button"
          onClick={() => setActiveScreen('home')}
          className="text-base md:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer text-left"
        >
          Mysuru Smart Route
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-300"
        >
          {NAV_ITEMS.map(({id, label}) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveScreen(id)}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeScreen === id
                  ? 'text-emerald-400 border-emerald-400 font-semibold'
                  : 'border-transparent hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              void handleUseCurrentGps();
              if (activeScreen === 'algorithm' || activeScreen === 'about') {
                setActiveScreen('home');
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>{gpsStatus === 'requesting' ? 'Locating...' : 'Detect GPS'}</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col pb-16 lg:pb-0">
        {isMapScreen ? (
          <div className="flex-1 flex flex-col-reverse lg:grid lg:grid-cols-[430px_1fr] lg:h-[calc(100dvh-3.5rem)] overflow-hidden">
            {/* Left / Bottom Control & Results Drawer */}
            <aside className="bg-slate-50 border-t lg:border-t-0 lg:border-r border-slate-200 overflow-y-auto panel-scroll flex-1 lg:h-full">
              {/* Data Mode Switcher Bar inside Workspace Toolbar */}
              <div className="px-4 pt-3 pb-2 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    disabled={!isLiveMapsAvailable}
                    onClick={() => setIsDemoMode(false)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                      !isDemoMode && isLiveMapsAvailable
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Live Traffic API
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsDemoMode(true)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isDemoMode || !isLiveMapsAvailable
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Demo Mode
                  </button>
                </div>

                {isDemoMode && (
                  <select
                    aria-label="Demo Traffic Level"
                    value={demoScenario}
                    onChange={(e) =>
                      setDemoScenario(e.target.value as TrafficScenario)
                    }
                    className="h-8 px-2 text-xs font-medium bg-slate-100 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
                  >
                    <option value="low">Low Demo Traffic</option>
                    <option value="moderate">Moderate Demo Traffic</option>
                    <option value="heavy">Heavy Demo Traffic</option>
                  </select>
                )}
              </div>

              {/* HOME SCREEN */}
              {activeScreen === 'home' && (
                <div className="p-4 space-y-5">
                  <div>
                    <h1 className="text-lg font-bold text-slate-900">
                      Find Fastest Route in Mysuru
                    </h1>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {isDemoMode || !isLiveMapsAvailable
                        ? 'Demo Mode active: Using academic Dijkstra graph simulation on Mysuru arterial roads.'
                        : 'Live Mode active: Real-time Google Routes traffic & Places search.'}
                    </p>
                  </div>

                  {/* GPS Permission Notice */}
                  {gpsError && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 space-y-2">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <span>{gpsError}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-amber-950">
                          Quick Start Points:
                        </span>
                        {['railway_station', 'kr_circle', 'vvce_college'].map(
                          (nid) => {
                            const node = MYSURU_GRAPH_NODES.find(
                              (n) => n.id === nid
                            );
                            if (!node) return null;
                            return (
                              <button
                                key={nid}
                                type="button"
                                onClick={() => handleSelectManualDemoOrigin(nid)}
                                className="px-2 py-1 rounded-lg bg-white border border-amber-300 text-[11px] font-medium text-amber-950 hover:bg-amber-100 cursor-pointer"
                              >
                                {node.shortName}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}

                  {/* Origin & Destination Inputs */}
                  <div className="space-y-3 relative">
                    <PlaceSearchInput
                      label="Starting Location"
                      placeholder="Detect GPS or search Mysuru origin..."
                      value={origin}
                      onSelect={setOrigin}
                      isLiveMapsAvailable={isLiveMapsAvailable}
                      isDemoMode={isDemoMode}
                      showGpsButton
                      onUseGps={() => void handleUseCurrentGps()}
                      gpsLoading={gpsStatus === 'requesting'}
                      accentTone="navy"
                    />

                    <div className="flex justify-end -my-1">
                      <button
                        type="button"
                        onClick={handleSwapLocations}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 px-2 py-1 rounded-lg hover:bg-slate-200/70 transition-colors cursor-pointer"
                      >
                        <ArrowUpDown className="w-3.5 h-3.5" />
                        <span>Swap</span>
                      </button>
                    </div>

                    <PlaceSearchInput
                      label="Destination in Mysuru"
                      placeholder="Search Palace, Zoo, VVCE, Mall of Mysore..."
                      value={destination}
                      onSelect={setDestination}
                      isLiveMapsAvailable={isLiveMapsAvailable}
                      isDemoMode={isDemoMode}
                      accentTone="emerald"
                    />
                  </div>

                  {/* Popular Mysuru Locations */}
                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-2">
                      Popular Mysuru Destinations
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {POPULAR_MYSURU_QUERIES.map((preset) => {
                        const isSelected = destination?.name
                          .toLowerCase()
                          .includes(preset.name.toLowerCase());
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              void handleQuickPresetDestination(preset)
                            }
                            className={`text-left px-3 py-2 rounded-xl border text-xs transition-colors cursor-pointer min-h-[44px] ${
                              isSelected
                                ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                                : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <div className="truncate font-medium">
                              {preset.name}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {preset.category}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Transportation Mode Selector */}
                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-2">
                      Transportation Mode
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {TRANSPORT_MODES.map(({key, label, Icon}) => {
                        const active = travelMode === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setTravelMode(key)}
                            className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl border text-xs font-semibold transition-colors min-h-[56px] cursor-pointer ${
                              active
                                ? 'bg-slate-900 border-slate-900 text-white'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="whitespace-nowrap text-[11px]">
                              {label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {routingError && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{routingError}</span>
                    </div>
                  )}

                  {/* Primary Find Fastest Route CTA */}
                  <button
                    type="button"
                    disabled={routingLoading || !origin || !destination}
                    onClick={() => void calculateRoutes(true)}
                    className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                  >
                    <Zap className="w-4 h-4" />
                    <span>
                      {routingLoading
                        ? 'Calculating Optimal Routes...'
                        : 'Find Fastest Route'}
                    </span>
                  </button>
                </div>
              )}

              {/* ROUTE RESULTS SCREEN */}
              {activeScreen === 'results' && (
                <div className="p-4 space-y-4">
                  {/* Compact Mode & Refresh Header */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs text-slate-500 truncate">
                          {origin?.name ?? 'Origin'} →{' '}
                          {destination?.name ?? 'Destination'}
                        </div>
                        <div className="text-sm font-bold text-slate-900 mt-0.5 flex items-center gap-2">
                          <span>
                            {activeDataSource === 'live'
                              ? 'Live Traffic Routes'
                              : activeDataSource === 'estimated'
                              ? 'Schedule / Path Estimates'
                              : 'Demo Dijkstra Simulation'}
                          </span>
                          {lastUpdatedLabel && (
                            <span className="text-[11px] font-mono font-normal text-slate-500">
                              · {lastUpdatedLabel}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void calculateRoutes(false)}
                        disabled={routingLoading}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            routingLoading ? 'animate-spin' : ''
                          }`}
                        />
                        <span>Refresh</span>
                      </button>
                    </div>

                    {/* Quick mode switcher */}
                    <div className="grid grid-cols-4 gap-1.5">
                      {TRANSPORT_MODES.map(({key, label, Icon}) => {
                        const active = travelMode === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setTravelMode(key)}
                            className={`flex items-center justify-center gap-1 py-2 px-2 rounded-xl border text-xs font-semibold transition-colors min-h-[40px] cursor-pointer ${
                              active
                                ? 'bg-slate-900 border-slate-900 text-white'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            <span className="hidden sm:inline truncate">
                              {label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {routingError && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs space-y-2">
                      <div>{routingError}</div>
                      {!isDemoMode && (
                        <button
                          type="button"
                          onClick={() => setIsDemoMode(true)}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                        >
                          Enable Demo Mode
                        </button>
                      )}
                    </div>
                  )}

                  {routes.length === 0 && !routingLoading && !routingError && (
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 text-center space-y-3">
                      <p className="text-sm text-slate-600">
                        Select an origin and destination on the Home tab to
                        compare Mysuru routes.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveScreen('home')}
                        className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                      >
                        Go to Route Planner
                      </button>
                    </div>
                  )}

                  {/* Route Comparison Cards */}
                  <div className="space-y-3">
                    {routes.map((route) => {
                      const isSelected = route.id === selectedRoute?.id;
                      return (
                        <div
                          key={route.id}
                          onClick={() => setSelectedRouteId(route.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedRouteId(route.id);
                            }
                          }}
                          className={`rounded-2xl p-4 border transition-colors cursor-pointer ${
                            isSelected
                              ? route.isFastest
                                ? 'bg-emerald-50/70 border-emerald-500'
                                : 'bg-blue-50/60 border-blue-500'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                {route.isFastest && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[11px] font-bold">
                                    Fastest Route
                                  </span>
                                )}
                                <span className="text-sm font-bold text-slate-900">
                                  {route.label}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 truncate mt-1">
                                {route.viaSummary}
                              </p>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="text-xl font-bold font-mono tabular-nums text-slate-900">
                                {route.durationMin} min
                              </div>
                              <div className="text-xs font-mono tabular-nums text-slate-600">
                                {route.distanceKm} km
                              </div>
                            </div>
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <TrafficBadge level={route.trafficLevel} />

                            <div className="font-mono tabular-nums text-slate-600">
                              {route.isFastest ? (
                                routes.length > 1 &&
                                routes[1].timeSavedMin > 0 ? (
                                  <span className="font-semibold text-emerald-700">
                                    Saves {routes[1].timeSavedMin} min vs alt
                                  </span>
                                ) : (
                                  <span>Optimal path selected</span>
                                )
                              ) : (
                                <span className="text-slate-600">
                                  +{route.timeSavedMin} min slower
                                </span>
                              )}
                            </div>
                          </div>

                          {route.warnings.length > 0 && isSelected && (
                            <div className="mt-2.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-2">
                              {route.warnings[0]}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Start Navigation CTA */}
                  {selectedRoute && (
                    <button
                      type="button"
                      onClick={() => setActiveScreen('navigation')}
                      className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Navigation className="w-4 h-4 text-emerald-400" />
                      <span>Start Live Navigation</span>
                    </button>
                  )}

                  {/* Gemini AI Route Assistant */}
                  {origin && destination && routes.length > 0 && (
                    <RouteAssistantCard
                      originName={origin.name}
                      destinationName={destination.name}
                      travelMode={travelMode}
                      dataSource={activeDataSource}
                      routes={routes}
                    />
                  )}
                </div>
              )}

              {/* LIVE NAVIGATION SCREEN */}
              {activeScreen === 'navigation' && (
                <NavigationPanel
                  origin={origin}
                  destination={destination}
                  activeRoute={selectedRoute}
                  travelMode={travelMode}
                  gpsCoords={gpsCoords}
                  accuracyMeters={accuracyMeters}
                  isWatching={isWatching}
                  isRefreshing={routingLoading}
                  onToggleWatch={() => {
                    if (isWatching) stopWatching();
                    else startWatching();
                  }}
                  onRefreshRoute={() => void calculateRoutes(false)}
                  onGoHome={() => setActiveScreen('home')}
                />
              )}
            </aside>

            {/* Right / Top Main Interactive Map Viewport */}
            <section
              aria-label="Interactive Map of Mysuru"
              className="relative w-full h-[42dvh] min-h-[260px] lg:h-full bg-slate-900"
            >
              <MysuruMapCanvas
                isLiveMapsAvailable={isLiveMapsAvailable}
                isDemoMode={isDemoMode}
                origin={origin}
                destination={destination}
                gpsCoords={gpsCoords}
                routes={routes}
                selectedRouteId={selectedRoute?.id ?? null}
                onSelectRoute={setSelectedRouteId}
                isLiveNavigation={activeScreen === 'navigation'}
              />

              {/* Subtle floating data-source readout on live map */}
              {!isDemoMode && isLiveMapsAvailable && (
                <div className="absolute top-3 left-3 bg-[#0B1120]/90 backdrop-blur-md border border-slate-700/70 text-white px-3 py-1.5 rounded-xl text-xs flex items-center gap-2 shadow-md">
                  <Compass className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>
                    {selectedRoute
                      ? selectedRoute.dataSource === 'live'
                        ? 'Google Routes · Live Traffic'
                        : 'Google Routes · Schedule / Path Estimate'
                      : 'Mysuru Live Map'}
                  </span>
                </div>
              )}
            </section>
          </div>
        ) : activeScreen === 'algorithm' ? (
          <div className="flex-1 overflow-y-auto">
            <DijkstraDemoScreen
              activeOrigin={origin}
              activeDestination={destination}
              activeMode={travelMode}
            />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <AboutProjectScreen />
          </div>
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B1120]/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-5 h-14"
      >
        {NAV_ITEMS.map(({id, label, Icon}) => {
          const active = activeScreen === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveScreen(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-emerald-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default function App() {
  const envKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || '';
  const [mapsApiKey, setMapsApiKey] = useState<string>(envKey);
  const [configLoaded, setConfigLoaded] = useState<boolean>(Boolean(envKey));
  const [quotaExceeded, setQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/maps-config')
      .then((res) => res.json())
      .then((data: {mapsApiKey?: string}) => {
        if (!active) return;
        if (data.mapsApiKey && !mapsApiKey) {
          setMapsApiKey(data.mapsApiKey);
        }
        setConfigLoaded(true);
      })
      .catch(() => {
        if (active) setConfigLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [mapsApiKey]);

  if (mapsApiKey) {
    return (
      <APIProvider
        apiKey={mapsApiKey}
        language="en"
        region="IN"
        libraries={['places', 'routes', 'marker']}
      >
        <LiveMapsLibProvider>
          <PlannerWorkspace
            mapsApiKey={mapsApiKey}
            configLoaded={configLoaded}
            quotaExceeded={quotaExceeded}
          />
        </LiveMapsLibProvider>
      </APIProvider>
    );
  }

  return (
    <FallbackMapsLibProvider>
      <PlannerWorkspace
        mapsApiKey=""
        configLoaded={configLoaded}
        quotaExceeded={quotaExceeded}
      />
    </FallbackMapsLibProvider>
  );
}
