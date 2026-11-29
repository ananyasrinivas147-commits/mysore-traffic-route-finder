import React, {useEffect, useState} from 'react';
import {Bot, RefreshCw, Send} from 'lucide-react';
import {formatTravelModeLabel} from '../services/googleRouting';
import type {DataSourceType, RouteOption, TravelModeKey} from '../types/routing';

interface RouteAssistantCardProps {
  originName: string;
  destinationName: string;
  travelMode: TravelModeKey;
  dataSource: DataSourceType;
  routes: RouteOption[];
}

export const RouteAssistantCard: React.FC<RouteAssistantCardProps> = ({
  originName,
  destinationName,
  travelMode,
  dataSource,
  routes,
}) => {
  const [explanation, setExplanation] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [question, setQuestion] = useState('');

  const routeSignature = routes
    .map((r) => `${r.id}:${r.distanceKm}:${r.durationMin}:${r.trafficLevel}`)
    .join('|');

  async function fetchExplanation(customQuestion?: string) {
    if (routes.length === 0) return;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/ai-route-analysis', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          originName,
          destinationName,
          travelMode: formatTravelModeLabel(travelMode),
          dataSource,
          question: customQuestion,
          routes: routes.map((r) => ({
            id: r.id,
            label: r.label,
            isFastest: r.isFastest,
            distanceKm: r.distanceKm,
            durationMin: r.durationMin,
            staticDurationMin: r.staticDurationMin,
            trafficLevel: r.trafficLevel,
            viaSummary: r.viaSummary,
            timeSavedMin: r.timeSavedMin,
          })),
        }),
      });

      const data = (await response.json()) as {
        explanation?: string;
        error?: string;
      };

      if (!response.ok || !data.explanation) {
        setError(
          data.error ||
            'AI route assistant could not analyze these routes right now.'
        );
        return;
      }

      setExplanation(data.explanation);
    } catch {
      setError('Network error while contacting the AI route assistant.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setExplanation('');
    setError(null);
    if (routes.length > 0) {
      void fetchExplanation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeSignature, originName, destinationName, travelMode, dataSource]);

  function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;
    void fetchExplanation(trimmed);
    setQuestion('');
  }

  if (routes.length === 0) return null;

  return (
    <section className="bg-slate-900 text-white rounded-2xl p-4 border border-slate-800">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">
              AI Route Assistant
            </h3>
            <p className="text-[11px] text-slate-400">
              Grounded strictly in computed route telemetry
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void fetchExplanation()}
          disabled={loading}
          title="Regenerate AI explanation"
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && (
        <div className="space-y-2 py-1">
          <div className="h-3.5 bg-slate-800 rounded w-11/12 animate-pulse" />
          <div className="h-3.5 bg-slate-800 rounded w-4/5 animate-pulse" />
        </div>
      )}

      {!loading && error && (
        <div className="text-xs text-amber-300 bg-amber-950/40 border border-amber-800/50 rounded-xl p-3">
          {error}
        </div>
      )}

      {!loading && !error && explanation && (
        <p className="text-sm leading-relaxed text-slate-200">{explanation}</p>
      )}

      <div className="mt-3 pt-3 border-t border-slate-800">
        <div className="flex flex-wrap gap-1.5 mb-2.5">
          {[
            'Why is this fastest?',
            'Compare traffic impact',
            'Summarize time saved',
          ].map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => void fetchExplanation(prompt)}
              className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form onSubmit={handleAsk} className="flex items-center gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about these routes..."
            className="flex-1 bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 min-h-[40px]"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            aria-label="Ask AI assistant"
            className="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </section>
  );
};
