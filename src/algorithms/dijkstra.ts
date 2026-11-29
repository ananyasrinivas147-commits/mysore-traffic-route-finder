import {
  MYSURU_GRAPH_EDGES,
  MYSURU_GRAPH_NODES,
  classifyDemoTraffic,
  computeEdgeWeightMinutes,
  type GraphEdge,
  type GraphNode,
  type TrafficScenario,
} from '../data/mysuruGraph';
import type {RouteOption, RouteStep, TravelModeKey} from '../types/routing';

export interface RelaxedEdgeEvent {
  edgeId: string;
  from: string;
  to: string;
  roadName: string;
  weight: number;
  previousDist: number;
  newDist: number;
  updated: boolean;
}

export interface DijkstraStep {
  stepNumber: number;
  currentNodeId: string;
  currentNodeName: string;
  currentDist: number;
  visitedIds: string[];
  distances: Record<string, number>;
  previous: Record<string, string | null>;
  relaxedEdges: RelaxedEdgeEvent[];
  summary: string;
}

export interface DijkstraResult {
  sourceId: string;
  targetId: string;
  pathIds: string[];
  pathEdges: GraphEdge[];
  totalTimeMin: number;
  totalDistanceKm: number;
  steps: DijkstraStep[];
  edgeWeights: Record<string, number>;
}

interface AdjacencyItem {
  to: string;
  edge: GraphEdge;
  weight: number;
}

function buildAdjacencyList(
  mode: TravelModeKey,
  scenario: TrafficScenario,
  penalizedEdgeIds: Set<string> = new Set()
): {
  adj: Record<string, AdjacencyItem[]>;
  edgeWeights: Record<string, number>;
} {
  const adj: Record<string, AdjacencyItem[]> = {};
  const edgeWeights: Record<string, number> = {};

  for (const node of MYSURU_GRAPH_NODES) {
    adj[node.id] = [];
  }

  for (const edge of MYSURU_GRAPH_EDGES) {
    const baseWeight = computeEdgeWeightMinutes(edge, mode, scenario);
    const weight = penalizedEdgeIds.has(edge.id)
      ? Number((baseWeight * 2.6 + 5).toFixed(1))
      : baseWeight;
    edgeWeights[edge.id] = weight;
    adj[edge.from].push({to: edge.to, edge, weight});
    adj[edge.to].push({to: edge.from, edge, weight});
  }

  return {adj, edgeWeights};
}

/**
 * Academic O(V^2) Dijkstra's Shortest Path implementation using linear scan
 * over unvisited vertices for Data Structures demonstration clarity.
 */
export function runDijkstra(
  sourceId: string,
  targetId: string,
  mode: TravelModeKey,
  scenario: TrafficScenario = 'moderate',
  penalizedEdgeIds: Set<string> = new Set()
): DijkstraResult {
  const {adj, edgeWeights} = buildAdjacencyList(mode, scenario, penalizedEdgeIds);
  const nodeMap: Record<string, GraphNode> = {};
  for (const n of MYSURU_GRAPH_NODES) {
    nodeMap[n.id] = n;
  }

  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const prevEdge: Record<string, GraphEdge | null> = {};
  const visited = new Set<string>();

  for (const n of MYSURU_GRAPH_NODES) {
    dist[n.id] = Infinity;
    prev[n.id] = null;
    prevEdge[n.id] = null;
  }
  dist[sourceId] = 0;

  const steps: DijkstraStep[] = [];
  const totalVertices = MYSURU_GRAPH_NODES.length;

  for (let iter = 0; iter < totalVertices; iter++) {
    // O(V) linear minimum-distance extraction -> O(V^2) overall across V iterations
    let u: string | null = null;
    let minD = Infinity;
    for (const n of MYSURU_GRAPH_NODES) {
      if (!visited.has(n.id) && dist[n.id] < minD) {
        minD = dist[n.id];
        u = n.id;
      }
    }

    if (u === null || minD === Infinity) break;

    visited.add(u);
    const relaxedEdges: RelaxedEdgeEvent[] = [];

    for (const neighbor of adj[u] || []) {
      if (visited.has(neighbor.to)) continue;
      const alt = Number((dist[u] + neighbor.weight).toFixed(1));
      const oldDist = dist[neighbor.to];
      const updated = alt < oldDist;
      if (updated) {
        dist[neighbor.to] = alt;
        prev[neighbor.to] = u;
        prevEdge[neighbor.to] = neighbor.edge;
      }
      relaxedEdges.push({
        edgeId: neighbor.edge.id,
        from: u,
        to: neighbor.to,
        roadName: neighbor.edge.roadName,
        weight: neighbor.weight,
        previousDist: oldDist,
        newDist: updated ? alt : oldDist,
        updated,
      });
    }

    const updatedCount = relaxedEdges.filter((e) => e.updated).length;
    const uName = nodeMap[u]?.shortName ?? u;
    const summary =
      u === targetId
        ? `Settled destination ${uName} at ${dist[u].toFixed(1)} min. Shortest path locked.`
        : `Selected ${uName} (${dist[u].toFixed(1)} min) and relaxed ${updatedCount} neighbor ${
            updatedCount === 1 ? 'vertex' : 'vertices'
          }.`;

    steps.push({
      stepNumber: steps.length + 1,
      currentNodeId: u,
      currentNodeName: nodeMap[u]?.name ?? u,
      currentDist: Number(dist[u].toFixed(1)),
      visitedIds: Array.from(visited),
      distances: {...dist},
      previous: {...prev},
      relaxedEdges,
      summary,
    });

    if (u === targetId) break;
  }

  // Reconstruct shortest path
  const pathIds: string[] = [];
  const pathEdges: GraphEdge[] = [];
  let curr: string | null = targetId;

  if (dist[targetId] < Infinity) {
    while (curr !== null) {
      pathIds.unshift(curr);
      const edge = prevEdge[curr];
      if (edge) pathEdges.unshift(edge);
      curr = prev[curr];
    }
  }

  const totalDistanceKm = Number(
    pathEdges.reduce((sum, e) => sum + e.distanceKm, 0).toFixed(2)
  );
  const totalTimeMin =
    dist[targetId] < Infinity ? Number(dist[targetId].toFixed(1)) : 0;

  return {
    sourceId,
    targetId,
    pathIds,
    pathEdges,
    totalTimeMin,
    totalDistanceKm,
    steps,
    edgeWeights,
  };
}

/**
 * Generates fastest + up to 2 alternative routes on the Mysuru graph
 * strictly for Academic Demo Mode when Google Routes API is unavailable or Demo Mode is selected.
 */
export function computeDemoModeRoutes(
  sourceId: string,
  targetId: string,
  mode: TravelModeKey,
  scenario: TrafficScenario = 'moderate'
): RouteOption[] {
  const nodeMap: Record<string, GraphNode> = {};
  for (const n of MYSURU_GRAPH_NODES) nodeMap[n.id] = n;

  const primary = runDijkstra(sourceId, targetId, mode, scenario);
  if (primary.pathIds.length < 2) return [];

  const candidates: {result: DijkstraResult; label: string}[] = [
    {result: primary, label: 'Dijkstra Fastest Path'},
  ];

  // Generate Alternative 1 by penalizing a middle edge of primary
  if (primary.pathEdges.length >= 1) {
    const midIdx = Math.floor(primary.pathEdges.length / 2);
    const alt1 = runDijkstra(
      sourceId,
      targetId,
      mode,
      scenario,
      new Set([primary.pathEdges[midIdx].id])
    );
    if (
      alt1.pathIds.length >= 2 &&
      alt1.pathIds.join('->') !== primary.pathIds.join('->')
    ) {
      candidates.push({result: alt1, label: 'Alternative Route 1'});
    }
  }

  // Generate Alternative 2 by penalizing first + alternative edge
  if (primary.pathEdges.length >= 2) {
    const altSet = new Set<string>([primary.pathEdges[0].id]);
    if (candidates[1]?.result.pathEdges[0]) {
      altSet.add(candidates[1].result.pathEdges[0].id);
    }
    const alt2 = runDijkstra(sourceId, targetId, mode, scenario, altSet);
    const key2 = alt2.pathIds.join('->');
    if (
      alt2.pathIds.length >= 2 &&
      !candidates.some((c) => c.result.pathIds.join('->') === key2)
    ) {
      candidates.push({result: alt2, label: 'Alternative Route 2'});
    }
  }

  // Re-evaluate true unpenalized travel time for alternatives
  const scenarioMult =
    scenario === 'low' ? 0.92 : scenario === 'moderate' ? 1.12 : 1.45;

  const built = candidates.map((item, idx) => {
    const trueMin = item.result.pathEdges.reduce(
      (sum, e) => sum + computeEdgeWeightMinutes(e, mode, scenario),
      0
    );
    const durationMin = Math.max(1, Math.round(trueMin));
    const avgCongestion =
      item.result.pathEdges.reduce(
        (sum, e) => sum + e.baseCongestionFactor * scenarioMult,
        0
      ) / Math.max(1, item.result.pathEdges.length);

    const staticMin = Math.max(
      1,
      Math.round(
        item.result.pathEdges.reduce((sum, e) => sum + e.baseCarMin, 0)
      )
    );

    const viaRoads = item.result.pathEdges
      .map((e) => e.roadName)
      .slice(0, 2)
      .join(' & ');

    const pathCoords = item.result.pathIds.map(
      (id) => nodeMap[id]?.demoCoords ?? {lat: 12.3052, lng: 76.6458}
    );

    const steps: RouteStep[] = item.result.pathEdges.map((edge, stepIdx) => {
      const fromId = item.result.pathIds[stepIdx];
      const toId = item.result.pathIds[stepIdx + 1];
      const toNode = nodeMap[toId];
      return {
        instruction: `Follow ${edge.roadName} toward ${toNode?.name ?? toId}`,
        distanceKm: edge.distanceKm,
        durationMin: Math.max(
          1,
          Math.round(computeEdgeWeightMinutes(edge, mode, scenario))
        ),
        startLocation: nodeMap[fromId]?.demoCoords,
        endLocation: toNode?.demoCoords,
      };
    });

    return {
      id: `demo-route-${idx + 1}`,
      label: item.label,
      isFastest: idx === 0,
      distanceKm: item.result.totalDistanceKm,
      durationMin,
      staticDurationMin: mode === 'car' || mode === 'two_wheeler' ? staticMin : null,
      trafficLevel: classifyDemoTraffic(avgCongestion, mode),
      timeSavedMin: 0,
      viaSummary: viaRoads || 'Mysuru Urban Corridor',
      dataSource: 'demo' as const,
      warnings:
        mode === 'walking' || mode === 'two_wheeler'
          ? [
              'Demo simulation: Walking and two-wheeler routes are illustrative estimates on the academic graph.',
            ]
          : ['Academic Demo Mode: Simulated using Mysuru Dijkstra road graph.'],
      routeLabels: idx === 0 ? ['DIJKSTRA_OPTIMAL'] : ['ALTERNATIVE'],
      path: pathCoords,
      steps,
    };
  });

  built.sort((a, b) => a.durationMin - b.durationMin);
  const fastestDur = built[0].durationMin;
  return built.map((r, idx) => ({
    ...r,
    isFastest: idx === 0,
    label: idx === 0 ? 'Recommended Fastest (Demo)' : `Alternative Route ${idx}`,
    timeSavedMin: idx === 0 ? 0 : Math.max(0, r.durationMin - fastestDur),
  }));
}
