import React, {useEffect, useMemo, useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import {
  MYSURU_GRAPH_EDGES,
  MYSURU_GRAPH_NODES,
  findNearestGraphNode,
  type TrafficScenario,
} from '../data/mysuruGraph';
import {runDijkstra} from '../algorithms/dijkstra';
import type {PlacePoint, TravelModeKey} from '../types/routing';

interface DijkstraDemoScreenProps {
  activeOrigin: PlacePoint | null;
  activeDestination: PlacePoint | null;
  activeMode: TravelModeKey;
}

export const DijkstraDemoScreen: React.FC<DijkstraDemoScreenProps> = ({
  activeOrigin,
  activeDestination,
  activeMode,
}) => {
  const [sourceId, setSourceId] = useState<string>('railway_station');
  const [targetId, setTargetId] = useState<string>('mall_of_mysore');
  const [mode, setMode] = useState<TravelModeKey>(activeMode);
  const [scenario, setScenario] = useState<TrafficScenario>('moderate');
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const dijkstraResult = useMemo(
    () => runDijkstra(sourceId, targetId, mode, scenario),
    [sourceId, targetId, mode, scenario]
  );

  // Reset playback when graph inputs change
  useEffect(() => {
    setStepIdx(dijkstraResult.steps.length > 0 ? 0 : 0);
    setIsPlaying(false);
  }, [sourceId, targetId, mode, scenario, dijkstraResult.steps.length]);

  useEffect(() => {
    if (!isPlaying) return;
    if (stepIdx >= dijkstraResult.steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) =>
        Math.min(dijkstraResult.steps.length - 1, prev + 1)
      );
    }, 950);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIdx, dijkstraResult.steps.length]);

  function handleSyncWithActiveRoute() {
    if (activeOrigin) {
      const nearestSrc = findNearestGraphNode(
        activeOrigin.location.lat,
        activeOrigin.location.lng
      );
      setSourceId(nearestSrc.id);
    }
    if (activeDestination) {
      const nearestDst = findNearestGraphNode(
        activeDestination.location.lat,
        activeDestination.location.lng
      );
      setTargetId(nearestDst.id);
    }
    setMode(activeMode);
  }

  const currentStep =
    dijkstraResult.steps[stepIdx] ??
    dijkstraResult.steps[dijkstraResult.steps.length - 1];
  const isFinished =
    dijkstraResult.steps.length > 0 &&
    stepIdx >= dijkstraResult.steps.length - 1;

  const nodeMap: Record<string, (typeof MYSURU_GRAPH_NODES)[number]> = {};
  for (const n of MYSURU_GRAPH_NODES) nodeMap[n.id] = n;

  const pathEdgeIds = new Set(dijkstraResult.pathEdges.map((e) => e.id));
  const pathNodeIds = new Set(dijkstraResult.pathIds);
  const visitedSet = new Set(currentStep?.visitedIds ?? []);
  const relaxedEdgeIds = new Set(
    (currentStep?.relaxedEdges ?? [])
      .filter((r) => r.updated)
      .map((r) => r.edgeId)
  );

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
      {/* Header & Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 md:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <GitBranch className="w-4 h-4" />
              <span>Data Structures Mini-Project · Graph Shortest Path</span>
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
              Dijkstra&apos;s Algorithm Interactive Demonstration
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Vertices represent Mysuru landmarks and junctions; edges represent
              arterial roads weighted by travel time (minutes).
            </p>
          </div>
          {(activeOrigin || activeDestination) && (
            <button
              type="button"
              onClick={handleSyncWithActiveRoute}
              className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 self-start cursor-pointer"
            >
              Sync Active Route Nodes
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Source Vertex (u₀)
            </label>
            <select
              value={sourceId}
              onChange={(e) => setSourceId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-blue-600"
            >
              {MYSURU_GRAPH_NODES.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Destination Vertex (t)
            </label>
            <select
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
            >
              {MYSURU_GRAPH_NODES.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Transport Mode Weighting
            </label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as TravelModeKey)}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-blue-600"
            >
              <option value="car">Car</option>
              <option value="two_wheeler">Two-Wheeler</option>
              <option value="bus">Public Transport / Bus</option>
              <option value="walking">Walking</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Simulated Traffic Density
            </label>
            <select
              value={scenario}
              onChange={(e) => setScenario(e.target.value as TrafficScenario)}
              disabled={mode === 'walking'}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-blue-600 disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="low">Low Congestion (0.92x)</option>
              <option value="moderate">Moderate Congestion (1.12x)</option>
              <option value="heavy">Heavy Congestion (1.45x)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Split: SVG Graph + Execution Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Mysuru Road Graph Visualization */}
        <div className="lg:col-span-7 bg-[#0B1324] border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-white">
              Mysuru Road Network Graph · V = {MYSURU_GRAPH_NODES.length}, E ={' '}
              {MYSURU_GRAPH_EDGES.length}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                Active Node
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
                Visited
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                Relaxed Edge
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Shortest Path
              </span>
            </div>
          </div>

          <div className="p-2 md:p-4">
            <svg
              viewBox="0 0 800 480"
              className="w-full h-auto"
              role="img"
              aria-label="Mysuru Weighted Graph for Dijkstra Algorithm"
            >
              {/* Edges */}
              {MYSURU_GRAPH_EDGES.map((edge) => {
                const u = nodeMap[edge.from];
                const v = nodeMap[edge.to];
                if (!u || !v) return null;
                const weight = dijkstraResult.edgeWeights[edge.id];
                const isFinalPath = isFinished && pathEdgeIds.has(edge.id);
                const isRelaxed = relaxedEdgeIds.has(edge.id);
                const stroke = isFinalPath
                  ? '#10B981'
                  : isRelaxed
                  ? '#F59E0B'
                  : '#334155';
                const strokeWidth = isFinalPath ? 5 : isRelaxed ? 3.5 : 2;
                const midX = (u.svgX + v.svgX) / 2;
                const midY = (u.svgY + v.svgY) / 2;

                return (
                  <g key={edge.id}>
                    <line
                      x1={u.svgX}
                      y1={u.svgY}
                      x2={v.svgX}
                      y2={v.svgY}
                      stroke={stroke}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                    />
                    <rect
                      x={midX - 15}
                      y={midY - 9}
                      width="30"
                      height="17"
                      rx="4"
                      fill={isFinalPath ? '#064E3B' : '#0F172A'}
                      stroke={isFinalPath ? '#10B981' : '#1E293B'}
                      strokeWidth="1"
                    />
                    <text
                      x={midX}
                      y={midY + 3}
                      textAnchor="middle"
                      fill={isFinalPath ? '#A7F3D0' : '#94A3B8'}
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {weight}m
                    </text>
                  </g>
                );
              })}

              {/* Vertices */}
              {MYSURU_GRAPH_NODES.map((node) => {
                const isSource = node.id === sourceId;
                const isTarget = node.id === targetId;
                const isCurrent = currentStep?.currentNodeId === node.id;
                const isVisited = visitedSet.has(node.id);
                const onFinalPath = isFinished && pathNodeIds.has(node.id);
                const distVal = currentStep?.distances[node.id];

                let fill = '#1E293B';
                let stroke = '#64748B';
                if (onFinalPath) {
                  fill = '#059669';
                  stroke = '#6EE7B7';
                } else if (isCurrent) {
                  fill = '#2563EB';
                  stroke = '#93C5FD';
                } else if (isVisited) {
                  fill = '#334155';
                  stroke = '#94A3B8';
                }

                if (isSource) stroke = '#60A5FA';
                if (isTarget) stroke = '#34D399';

                return (
                  <g
                    key={node.id}
                    className="cursor-pointer"
                    onClick={() => setTargetId(node.id)}
                  >
                    <circle
                      cx={node.svgX}
                      cy={node.svgY}
                      r={isCurrent || onFinalPath ? 16 : 13}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isSource || isTarget ? 3 : 2}
                    />
                    <text
                      x={node.svgX}
                      y={node.svgY + 3.5}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="600"
                    >
                      {distVal === undefined || distVal === Infinity
                        ? '∞'
                        : `${distVal}`}
                    </text>
                    <text
                      x={node.svgX}
                      y={node.svgY - 19}
                      textAnchor="middle"
                      fill={
                        onFinalPath || isCurrent ? '#F8FAFC' : '#CBD5E1'
                      }
                      fontSize="10.5"
                      fontFamily="DM Sans, sans-serif"
                      fontWeight={node.isLandmark ? '700' : '500'}
                    >
                      {node.shortName}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Playback Controls Bar */}
          <div className="px-4 py-3 bg-slate-900/90 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx(0);
                }}
                aria-label="Reset steps"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((s) => Math.max(0, s - 1));
                }}
                disabled={stepIdx <= 0}
                aria-label="Previous step"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isFinished) {
                    setStepIdx(0);
                    setIsPlaying(true);
                  } else {
                    setIsPlaying((p) => !p);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>{isFinished ? 'Replay' : 'Auto-Play'}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx((s) =>
                    Math.min(dijkstraResult.steps.length - 1, s + 1)
                  );
                }}
                disabled={isFinished}
                aria-label="Next step"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx(Math.max(0, dijkstraResult.steps.length - 1));
                }}
                disabled={isFinished}
                aria-label="Jump to final step"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs font-mono tabular-nums text-slate-300">
              Step {dijkstraResult.steps.length === 0 ? 0 : stepIdx + 1} /{' '}
              {dijkstraResult.steps.length}
            </div>
          </div>
        </div>

        {/* Right: Step Log, Final Path & Distance Table */}
        <div className="lg:col-span-5 space-y-4">
          {/* Current Step Trace */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Current Iteration Trace
              </h3>
              <span className="text-xs font-mono tabular-nums text-blue-700 font-semibold">
                {currentStep
                  ? `Active: ${nodeMap[currentStep.currentNodeId]?.shortName}`
                  : 'Ready'}
              </span>
            </div>
            <p className="text-sm text-slate-700">
              {currentStep?.summary ?? 'Select nodes to start execution.'}
            </p>

            {currentStep && currentStep.relaxedEdges.length > 0 && (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-3 py-1.5 bg-slate-50 text-[11px] font-semibold text-slate-600 border-b border-slate-200">
                  Edge Relaxations Checked
                </div>
                <div className="divide-y divide-slate-100 max-h-36 overflow-y-auto panel-scroll">
                  {currentStep.relaxedEdges.map((re) => (
                    <div
                      key={re.edgeId}
                      className="px-3 py-2 text-xs flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-800">
                          {nodeMap[re.to]?.shortName}
                        </span>
                        <span className="text-slate-500 ml-1.5">
                          via {re.roadName} (+{re.weight}m)
                        </span>
                      </div>
                      <span
                        className={`font-mono tabular-nums shrink-0 font-semibold ${
                          re.updated ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {re.previousDist === Infinity
                          ? '∞'
                          : re.previousDist}{' '}
                        → {re.newDist === Infinity ? '∞' : re.newDist}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Final Shortest Path Summary */}
          <div className="bg-emerald-950 text-white border border-emerald-900 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-emerald-300">
                Final Shortest Path Result
              </h3>
              <span className="text-xs font-mono tabular-nums text-emerald-200">
                {dijkstraResult.totalTimeMin} min ·{' '}
                {dijkstraResult.totalDistanceKm} km
              </span>
            </div>
            <div className="text-xs leading-relaxed text-emerald-50 font-medium">
              {dijkstraResult.pathIds
                .map((id) => nodeMap[id]?.shortName ?? id)
                .join(' → ')}
            </div>
          </div>

          {/* Distance Array Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-800">
                Vertex Distance Table (dist[] &amp; prev[])
              </h3>
              <span className="text-[11px] font-mono text-slate-500">
                O(V²) Linear Scan
              </span>
            </div>
            <div className="max-h-60 overflow-y-auto panel-scroll">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="py-2 px-3 font-semibold">Vertex</th>
                    <th className="py-2 px-3 font-semibold text-right">
                      dist[v]
                    </th>
                    <th className="py-2 px-3 font-semibold">prev[v]</th>
                    <th className="py-2 px-3 font-semibold text-right">
                      State
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {MYSURU_GRAPH_NODES.map((n) => {
                    const d = currentStep?.distances[n.id];
                    const p = currentStep?.previous[n.id];
                    const isVis = visitedSet.has(n.id);
                    const isCur = currentStep?.currentNodeId === n.id;
                    return (
                      <tr
                        key={n.id}
                        className={isCur ? 'bg-blue-50/70' : undefined}
                      >
                        <td className="py-1.5 px-3 font-medium text-slate-800">
                          {n.shortName}
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono tabular-nums text-slate-900">
                          {d === undefined || d === Infinity
                            ? '∞'
                            : `${d} min`}
                        </td>
                        <td className="py-1.5 px-3 text-slate-600">
                          {p ? nodeMap[p]?.shortName : '—'}
                        </td>
                        <td className="py-1.5 px-3 text-right">
                          <span
                            className={`text-[11px] font-semibold ${
                              isCur
                                ? 'text-blue-700'
                                : isVis
                                ? 'text-emerald-700'
                                : 'text-slate-400'
                            }`}
                          >
                            {isCur
                              ? 'Active'
                              : isVis
                              ? 'Visited'
                              : 'Unvisited'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Complexity Explanation */}
          <div className="bg-slate-900 text-slate-200 border border-slate-800 rounded-2xl p-4 space-y-2">
            <h3 className="text-sm font-bold text-white">
              Time Complexity Analysis: O(V²)
            </h3>
            <p className="text-xs leading-relaxed text-slate-300">
              In this basic implementation, each of the{' '}
              <span className="font-mono text-white">V</span> iterations scans
              all <span className="font-mono text-white">V</span> vertices to
              extract the unvisited node with minimum{' '}
              <span className="font-mono text-white">dist[u]</span>, taking{' '}
              <span className="font-mono text-emerald-400">O(V²)</span> time.
              Edge relaxation across all{' '}
              <span className="font-mono text-white">E</span> edges adds{' '}
              <span className="font-mono text-white">O(E)</span>, yielding total
              complexity <span className="font-mono text-emerald-400">O(V² + E) = O(V²)</span>{' '}
              with <span className="font-mono text-white">O(V + E)</span> space
              for adjacency list storage.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
