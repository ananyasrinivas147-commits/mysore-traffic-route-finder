import React from 'react';
import {
  BookOpen,
  Cpu,
  Database,
  Globe,
  KeyRound,
  Layers,
  Target,
} from 'lucide-react';

export const AboutProjectScreen: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
      {/* Hero Summary */}
      <section className="bg-slate-900 text-white rounded-2xl p-6 md:p-8 border border-slate-800">
        <div className="text-xs font-semibold text-emerald-400 mb-2">
          Data Structures Mini-Project · Mysuru Smart Mobility
        </div>
        <h2 className="text-2xl md:text-3xl font-bold text-white text-balance">
          Mysuru Smart Traffic Route Finder
        </h2>
        <p className="text-sm md:text-base text-slate-300 mt-3 max-w-3xl leading-relaxed">
          An intelligent navigation web application built for Mysuru, Karnataka
          that upgrades the classic academic Dijkstra shortest-path graph
          problem into a real-world, GPS-enabled, traffic-aware multi-modal
          route finder powered by Google Maps Platform and Gemini AI.
        </p>
      </section>

      {/* Problem & Objectives */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-slate-900">
            <BookOpen className="w-5 h-5 text-blue-700 shrink-0" />
            <h3 className="text-base font-bold">Problem Statement</h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Static shortest-distance routing assumes fixed edge weights and
            ignores live traffic congestion, transportation mode differences
            (two-wheelers vs. cars vs. public buses vs. walking), and dynamic
            GPS origin detection. Commuters in growing heritage cities like
            Mysuru need real-time travel-time optimization paired with clear
            route reasoning.
          </p>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-slate-900">
            <Target className="w-5 h-5 text-emerald-600 shrink-0" />
            <h3 className="text-base font-bold">Project Objectives</h3>
          </div>
          <ul className="text-sm text-slate-600 space-y-2 list-disc pl-5">
            <li>
              Detect current GPS coordinates via Browser Geolocation with manual
              Mysuru place search fallback.
            </li>
            <li>
              Fetch live traffic-aware routes and alternatives across Car,
              Two-Wheeler, Bus, and Walking modes.
            </li>
            <li>
              Recommend the fastest route transparently with distance, duration,
              congestion level, and time saved.
            </li>
            <li>
              Demonstrate Dijkstra&apos;s{' '}
              <span className="font-mono text-slate-900">O(V²)</span> shortest
              path execution step-by-step on a Mysuru road graph.
            </li>
          </ul>
        </section>
      </div>

      {/* Data Structures, Algorithm, APIs, Tech */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-slate-900">
            <Database className="w-5 h-5 text-blue-700 shrink-0" />
            <h3 className="text-base font-bold">Data Structures Used</h3>
          </div>
          <ul className="text-sm text-slate-600 space-y-2">
            <li>
              <strong className="text-slate-900">
                Weighted Graph G = (V, E):
              </strong>{' '}
              14 Mysuru junctions &amp; landmarks as vertices, 25 bidirectional
              arterial roads as edges.
            </li>
            <li>
              <strong className="text-slate-900">Adjacency List:</strong> Maps
              each vertex to incident road edges and dynamic travel-time weights.
            </li>
            <li>
              <strong className="text-slate-900">
                Distance &amp; Predecessor Arrays:
              </strong>{' '}
              <span className="font-mono text-xs">dist[]</span> tracks minimum
              accumulated minutes; <span className="font-mono text-xs">prev[]</span>{' '}
              reconstructs the optimal path.
            </li>
            <li>
              <strong className="text-slate-900">Visited Set:</strong> Tracks
              settled vertices whose optimal travel time is finalized.
            </li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-slate-900">
            <Cpu className="w-5 h-5 text-emerald-600 shrink-0" />
            <h3 className="text-base font-bold">Algorithm &amp; Complexity</h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Uses <strong className="text-slate-900">Dijkstra&apos;s Algorithm</strong>{' '}
            with travel time (minutes) as non-negative edge weights. On each of{' '}
            <span className="font-mono">V</span> iterations, the unvisited
            vertex with minimum <span className="font-mono">dist[u]</span> is
            selected and all outgoing edges are relaxed. Basic array scan time
            complexity is{' '}
            <span className="font-mono font-semibold text-emerald-700">
              O(V²)
            </span>
            , with{' '}
            <span className="font-mono font-semibold text-slate-800">
              O(V + E)
            </span>{' '}
            space complexity.
          </p>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-slate-900">
            <Globe className="w-5 h-5 text-blue-700 shrink-0" />
            <h3 className="text-base font-bold">API Integrations</h3>
          </div>
          <ul className="text-sm text-slate-600 space-y-2">
            <li>
              <strong className="text-slate-900">
                Google Maps JavaScript API:
              </strong>{' '}
              Interactive map rendering,{' '}
              <span className="font-mono text-xs">AdvancedMarkerElement</span>,
              and route polylines via{' '}
              <span className="font-mono text-xs">@vis.gl/react-google-maps</span>.
            </li>
            <li>
              <strong className="text-slate-900">Google Routes API:</strong>{' '}
              Traffic-aware routing (<span className="font-mono text-xs">TRAFFIC_AWARE_OPTIMAL</span>),
              alternative routes, and mode-specific travel times.
            </li>
            <li>
              <strong className="text-slate-900">
                Google Places API (New):
              </strong>{' '}
              Session-tokenized <span className="font-mono text-xs">AutocompleteSuggestion</span>{' '}
              and text search biased to Mysuru.
            </li>
            <li>
              <strong className="text-slate-900">Gemini AI (@google/genai):</strong>{' '}
              Server-side natural-language route comparison grounded strictly in
              actual API results.
            </li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-slate-900">
            <Layers className="w-5 h-5 text-emerald-600 shrink-0" />
            <h3 className="text-base font-bold">Technologies Used</h3>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm text-slate-700">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              React 19 + TypeScript
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              Tailwind CSS v4
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              Express + Node.js API
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              Vite Build Tooling
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              HTML5 Geolocation API
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              Gemini 4 Hydrogen SDK
            </div>
          </div>
        </section>
      </div>

      {/* API Key & Local Setup Guide */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-slate-900">
          <KeyRound className="w-5 h-5 text-blue-700 shrink-0" />
          <h3 className="text-base font-bold">
            API Key &amp; Local Setup Guide
          </h3>
        </div>
        <ol className="text-sm text-slate-600 space-y-2.5 list-decimal pl-5 leading-relaxed">
          <li>
            Enable <strong className="text-slate-900">Maps JavaScript API</strong>,{' '}
            <strong className="text-slate-900">Places API (New)</strong>, and{' '}
            <strong className="text-slate-900">Routes API</strong> in your
            Google Cloud project, and restrict your browser key by HTTP referrer
            and designated APIs.
          </li>
          <li>
            Copy <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">.env.example</span>{' '}
            to <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">.env</span>{' '}
            and set{' '}
            <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              VITE_GOOGLE_MAPS_API_KEY
            </span>{' '}
            and server-side{' '}
            <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              GEMINI_API_KEY
            </span>{' '}
            (never commit secret keys to version control).
          </li>
          <li>
            Install dependencies and start the full-stack server with{' '}
            <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              npm install &amp;&amp; npm run dev
            </span>{' '}
            on port 3000.
          </li>
          <li>
            For college presentations without live API keys or internet access,
            toggle <strong className="text-slate-900">Demo Mode</strong> in the
            planner to run Dijkstra&apos;s algorithm directly on the Mysuru road
            graph.
          </li>
        </ol>
      </section>
    </div>
  );
};
