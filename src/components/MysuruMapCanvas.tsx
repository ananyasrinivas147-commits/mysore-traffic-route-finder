import React, {useEffect, useRef} from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps';
import {Compass, LocateFixed, MapPin} from 'lucide-react';
import {
  MYSURU_CENTER,
  MYSURU_GRAPH_EDGES,
  MYSURU_GRAPH_NODES,
} from '../data/mysuruGraph';
import type {LatLngPoint, PlacePoint, RouteOption} from '../types/routing';

interface MysuruMapCanvasProps {
  isLiveMapsAvailable: boolean;
  isDemoMode: boolean;
  origin: PlacePoint | null;
  destination: PlacePoint | null;
  gpsCoords: LatLngPoint | null;
  routes: RouteOption[];
  selectedRouteId: string | null;
  onSelectRoute: (routeId: string) => void;
  isLiveNavigation: boolean;
}

const LiveRouteOverlays: React.FC<{
  routes: RouteOption[];
  selectedRouteId: string | null;
  onSelectRoute: (routeId: string) => void;
  origin: PlacePoint | null;
  destination: PlacePoint | null;
  gpsCoords: LatLngPoint | null;
  isLiveNavigation: boolean;
}> = ({
  routes,
  selectedRouteId,
  onSelectRoute,
  origin,
  destination,
  gpsCoords,
  isLiveNavigation,
}) => {
  const map = useMap();
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!map) return;

    // Clean up existing polylines
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    if (routes.length === 0) {
      if (origin && destination) {
        const bounds = new google.maps.LatLngBounds();
        bounds.extend(origin.location);
        bounds.extend(destination.location);
        map.fitBounds(bounds, {top: 70, right: 50, bottom: 80, left: 50});
      } else if (origin) {
        map.panTo(origin.location);
        map.setZoom(14);
      } else if (destination) {
        map.panTo(destination.location);
        map.setZoom(14);
      }
      return;
    }

    const bounds = new google.maps.LatLngBounds();
    let hasBounds = false;

    // Render non-selected routes first, then selected route on top
    const ordered = [...routes].sort((a, b) => {
      const aSelected = a.id === selectedRouteId ? 1 : 0;
      const bSelected = b.id === selectedRouteId ? 1 : 0;
      return aSelected - bSelected;
    });

    for (const route of ordered) {
      const isSelected = route.id === selectedRouteId;
      const strokeColor = isSelected
        ? route.isFastest
          ? '#10B981'
          : '#2563EB'
        : '#64748B';

      if (route.sdkRouteRef && typeof route.sdkRouteRef.createPolylines === 'function') {
        const created = route.sdkRouteRef.createPolylines();
        created.forEach((poly) => {
          poly.setOptions({
            strokeColor,
            strokeOpacity: isSelected ? 0.95 : 0.55,
            strokeWeight: isSelected ? 7 : 4,
            zIndex: isSelected ? 20 : 5,
            clickable: true,
          });
          poly.addListener('click', () => onSelectRoute(route.id));
          poly.setMap(map);
          polylinesRef.current.push(poly);
        });
        if (isSelected && route.sdkRouteRef.viewport) {
          bounds.union(route.sdkRouteRef.viewport);
          hasBounds = true;
        }
      } else if (route.path.length >= 2) {
        const poly = new google.maps.Polyline({
          path: route.path,
          geodesic: true,
          strokeColor,
          strokeOpacity: isSelected ? 0.95 : 0.55,
          strokeWeight: isSelected ? 7 : 4,
          zIndex: isSelected ? 20 : 5,
          clickable: true,
          map,
        });
        poly.addListener('click', () => onSelectRoute(route.id));
        polylinesRef.current.push(poly);
      }

      for (const pt of route.path) {
        bounds.extend(pt);
        hasBounds = true;
      }
    }

    if (isLiveNavigation && gpsCoords) {
      map.panTo(gpsCoords);
      if ((map.getZoom() ?? 13) < 15) {
        map.setZoom(15);
      }
    } else if (hasBounds) {
      map.fitBounds(bounds, {top: 70, right: 50, bottom: 90, left: 50});
    }

    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [
    map,
    routes,
    selectedRouteId,
    onSelectRoute,
    origin,
    destination,
    gpsCoords,
    isLiveNavigation,
  ]);

  return null;
};

const DemoVectorMap: React.FC<{
  origin: PlacePoint | null;
  destination: PlacePoint | null;
  gpsCoords: LatLngPoint | null;
  routes: RouteOption[];
  selectedRouteId: string | null;
  onSelectRoute: (routeId: string) => void;
}> = ({
  origin,
  destination,
  gpsCoords,
  routes,
  selectedRouteId,
  onSelectRoute,
}) => {
  const nodeMap: Record<string, (typeof MYSURU_GRAPH_NODES)[number]> = {};
  for (const n of MYSURU_GRAPH_NODES) nodeMap[n.id] = n;

  // Map lat/lng to SVG (800 x 520) consistently
  function project(lat: number, lng: number): {x: number; y: number} {
    const minLat = 12.278;
    const maxLat = 12.345;
    const minLng = 76.598;
    const maxLng = 76.675;
    const x = 60 + ((lng - minLng) / (maxLng - minLng)) * 680;
    const y = 460 - ((lat - minLat) / (maxLat - minLat)) * 400;
    return {x, y};
  }

  return (
    <div className="relative w-full h-full bg-[#0B1324] overflow-hidden select-none">
      {/* Subtle cartographic grid */}
      <svg
        viewBox="0 0 800 520"
        className="w-full h-full object-cover"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label="Mysuru Academic Demo Road Network Map"
      >
        <defs>
          <pattern
            id="demo-grid"
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke="rgba(148, 163, 184, 0.08)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="800" height="520" fill="#0B1324" />
        <rect width="800" height="520" fill="url(#demo-grid)" />

        {/* Base Mysuru road graph edges */}
        {MYSURU_GRAPH_EDGES.map((edge) => {
          const from = nodeMap[edge.from];
          const to = nodeMap[edge.to];
          if (!from || !to) return null;
          const p1 = project(from.demoCoords.lat, from.demoCoords.lng);
          const p2 = project(to.demoCoords.lat, to.demoCoords.lng);
          return (
            <line
              key={edge.id}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="#1E293B"
              strokeWidth="4"
              strokeLinecap="round"
            />
          );
        })}

        {/* Alternative & Selected Routes */}
        {[...routes]
          .sort((a, b) =>
            a.id === selectedRouteId ? 1 : b.id === selectedRouteId ? -1 : 0
          )
          .map((route) => {
            if (route.path.length < 2) return null;
            const isSelected = route.id === selectedRouteId;
            const points = route.path
              .map((pt) => {
                const p = project(pt.lat, pt.lng);
                return `${p.x},${p.y}`;
              })
              .join(' ');
            const stroke = isSelected
              ? route.isFastest
                ? '#10B981'
                : '#3B82F6'
              : '#64748B';
            return (
              <polyline
                key={route.id}
                points={points}
                fill="none"
                stroke={stroke}
                strokeWidth={isSelected ? 6 : 3.5}
                strokeOpacity={isSelected ? 1 : 0.55}
                strokeDasharray={isSelected ? undefined : '8 6'}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="cursor-pointer transition-opacity"
                onClick={() => onSelectRoute(route.id)}
              />
            );
          })}

        {/* Graph vertices */}
        {MYSURU_GRAPH_NODES.map((node) => {
          const p = project(node.demoCoords.lat, node.demoCoords.lng);
          return (
            <g key={node.id}>
              <circle
                cx={p.x}
                cy={p.y}
                r={node.isLandmark ? 5 : 3.5}
                fill={node.isLandmark ? '#334155' : '#1E293B'}
                stroke="#64748B"
                strokeWidth="1.5"
              />
              <text
                x={p.x}
                y={p.y - 9}
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="10"
                fontFamily="DM Sans, sans-serif"
                fontWeight="500"
              >
                {node.shortName}
              </text>
            </g>
          );
        })}

        {/* Origin pin */}
        {origin &&
          (() => {
            const p = project(origin.location.lat, origin.location.lng);
            return (
              <g>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="11"
                  fill="rgba(37, 99, 235, 0.28)"
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="6"
                  fill="#2563EB"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={p.x}
                  y={p.y + 20}
                  textAnchor="middle"
                  fill="#DBEAFE"
                  fontSize="11"
                  fontWeight="700"
                >
                  Start: {origin.name}
                </text>
              </g>
            );
          })()}

        {/* Destination pin */}
        {destination &&
          (() => {
            const p = project(destination.location.lat, destination.location.lng);
            return (
              <g>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="12"
                  fill="rgba(16, 185, 129, 0.28)"
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="6.5"
                  fill="#10B981"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={p.x}
                  y={p.y + 21}
                  textAnchor="middle"
                  fill="#D1FAE5"
                  fontSize="11"
                  fontWeight="700"
                >
                  Dest: {destination.name}
                </text>
              </g>
            );
          })()}

        {/* GPS indicator */}
        {gpsCoords &&
          (() => {
            const p = project(gpsCoords.lat, gpsCoords.lng);
            return (
              <g>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="9"
                  fill="rgba(56, 189, 248, 0.25)"
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="4.5"
                  fill="#38BDF8"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              </g>
            );
          })()}
      </svg>

      {/* Top overlay notice */}
      <div className="absolute top-3 left-3 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 text-slate-200 px-3 py-2 rounded-xl text-xs flex items-center gap-2 shadow-lg">
        <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>
          Demo Mode Map · Mysuru Dijkstra Graph Simulation (non-live traffic)
        </span>
      </div>
    </div>
  );
};

export const MysuruMapCanvas: React.FC<MysuruMapCanvasProps> = ({
  isLiveMapsAvailable,
  isDemoMode,
  origin,
  destination,
  gpsCoords,
  routes,
  selectedRouteId,
  onSelectRoute,
  isLiveNavigation,
}) => {
  if (!isLiveMapsAvailable || isDemoMode) {
    return (
      <DemoVectorMap
        origin={origin}
        destination={destination}
        gpsCoords={gpsCoords}
        routes={routes}
        selectedRouteId={selectedRouteId}
        onSelectRoute={onSelectRoute}
      />
    );
  }

  return (
    <div className="relative w-full h-full">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={MYSURU_CENTER}
        defaultZoom={13}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={false}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        className="w-full h-full"
      >
        <LiveRouteOverlays
          routes={routes}
          selectedRouteId={selectedRouteId}
          onSelectRoute={onSelectRoute}
          origin={origin}
          destination={destination}
          gpsCoords={gpsCoords}
          isLiveNavigation={isLiveNavigation}
        />

        {origin && (
          <AdvancedMarker
            position={origin.location}
            title={`Start: ${origin.name}`}
          >
            <Pin
              background="#1D4ED8"
              borderColor="#1E3A8A"
              glyphColor="#FFFFFF"
              scale={1.1}
            >
              <span className="text-[11px] font-bold">A</span>
            </Pin>
          </AdvancedMarker>
        )}

        {destination && (
          <AdvancedMarker
            position={destination.location}
            title={`Destination: ${destination.name}`}
          >
            <Pin
              background="#059669"
              borderColor="#065F46"
              glyphColor="#FFFFFF"
              scale={1.15}
            >
              <MapPin className="w-3.5 h-3.5" />
            </Pin>
          </AdvancedMarker>
        )}

        {gpsCoords && (
          <AdvancedMarker
            position={gpsCoords}
            title="Current GPS Position"
          >
            <div className="w-5 h-5 rounded-full bg-sky-500 border-2 border-white shadow-md flex items-center justify-center">
              <LocateFixed className="w-3 h-3 text-white" />
            </div>
          </AdvancedMarker>
        )}
      </GoogleMap>
    </div>
  );
};
