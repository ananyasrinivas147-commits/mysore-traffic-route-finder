import React, {useEffect, useRef, useState} from 'react';
import {LocateFixed, MapPin, Search, X} from 'lucide-react';
import {useMapsLibContext} from '../context/MapsLibContext';
import {
  MYSURU_GRAPH_NODES,
  POPULAR_MYSURU_QUERIES,
} from '../data/mysuruGraph';
import {useAutocompleteSuggestions} from '../hooks/useAutocompleteSuggestions';
import {resolvePlaceByQuery} from '../services/googleRouting';
import type {PlacePoint, PopularMysuruQuery} from '../types/routing';

interface PlaceSearchInputProps {
  label: string;
  placeholder: string;
  value: PlacePoint | null;
  onSelect: (place: PlacePoint | null) => void;
  isLiveMapsAvailable: boolean;
  isDemoMode: boolean;
  showGpsButton?: boolean;
  onUseGps?: () => void;
  gpsLoading?: boolean;
  accentTone?: 'navy' | 'emerald';
}

export const PlaceSearchInput: React.FC<PlaceSearchInputProps> = ({
  label,
  placeholder,
  value,
  onSelect,
  isLiveMapsAvailable,
  isDemoMode,
  showGpsButton = false,
  onUseGps,
  gpsLoading = false,
  accentTone = 'emerald',
}) => {
  const {placesLib} = useMapsLibContext();
  const [query, setQuery] = useState(value?.name ?? '');
  const [isOpen, setIsOpen] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuery(value?.name ?? '');
  }, [value?.name]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const useGoogleAutocomplete = isLiveMapsAvailable && !isDemoMode;
  const {suggestions, isLoading: autocompleteLoading} =
    useAutocompleteSuggestions(query, useGoogleAutocomplete && isOpen);

  const filteredPresets = POPULAR_MYSURU_QUERIES.filter((p) =>
    query.trim().length === 0
      ? true
      : p.name.toLowerCase().includes(query.trim().toLowerCase()) ||
        p.category.toLowerCase().includes(query.trim().toLowerCase())
  );

  const filteredGraphNodes = MYSURU_GRAPH_NODES.filter(
    (n) =>
      !n.isLandmark &&
      (query.trim().length === 0 ||
        n.name.toLowerCase().includes(query.trim().toLowerCase()) ||
        n.area.toLowerCase().includes(query.trim().toLowerCase()))
  );

  async function handleSelectSuggestion(
    suggestion: google.maps.places.AutocompleteSuggestion
  ) {
    if (!placesLib || !suggestion.placePrediction) return;
    setResolving(true);
    setLocalError(null);
    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location', 'id'],
      });
      if (!place.location) {
        setLocalError('Selected place has no coordinates.');
        return;
      }
      onSelect({
        name:
          place.displayName ||
          suggestion.placePrediction.mainText?.text ||
          'Selected Location',
        address: place.formattedAddress || 'Mysuru, Karnataka',
        location: {
          lat: place.location.lat(),
          lng: place.location.lng(),
        },
        placeId: place.id,
        source: 'places_api',
      });
      setIsOpen(false);
    } catch {
      setLocalError('Unable to load place coordinates. Try a preset below.');
    } finally {
      setResolving(false);
    }
  }

  async function handleSelectPopular(preset: PopularMysuruQuery) {
    setLocalError(null);
    if (useGoogleAutocomplete && placesLib) {
      setResolving(true);
      try {
        const resolved = await resolvePlaceByQuery(
          placesLib,
          preset.name,
          preset.searchQuery
        );
        if (resolved) {
          onSelect(resolved);
          setIsOpen(false);
          setResolving(false);
          return;
        }
      } catch {
        // Fallback below only if graph node lookup is used as manual demo point
      } finally {
        setResolving(false);
      }
    }

    const graphNode = MYSURU_GRAPH_NODES.find(
      (n) => n.id === preset.graphNodeId
    );
    if (graphNode) {
      onSelect({
        name: preset.name,
        address: `${graphNode.area}, Mysuru`,
        location: graphNode.demoCoords,
        source: 'manual_graph',
      });
      setIsOpen(false);
    }
  }

  function handleSelectGraphNode(nodeId: string) {
    const node = MYSURU_GRAPH_NODES.find((n) => n.id === nodeId);
    if (!node) return;
    onSelect({
      name: node.name,
      address: `${node.area}, Mysuru`,
      location: node.demoCoords,
      source: 'manual_graph',
    });
    setIsOpen(false);
  }

  const ringClass =
    accentTone === 'emerald'
      ? 'focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20'
      : 'focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/20';

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-semibold tracking-wide text-slate-600">
          {label}
        </label>
        {showGpsButton && onUseGps && (
          <button
            type="button"
            onClick={onUseGps}
            disabled={gpsLoading}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>{gpsLoading ? 'Detecting GPS...' : 'Use Current GPS'}</span>
          </button>
        )}
      </div>

      <div
        className={`flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 min-h-[44px] transition-colors ${ringClass}`}
      >
        <MapPin
          className={`w-4 h-4 shrink-0 ${
            accentTone === 'emerald' ? 'text-emerald-600' : 'text-blue-700'
          }`}
        />
        <input
          type="text"
          value={query}
          placeholder={placeholder}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setLocalError(null);
          }}
          className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none py-2"
        />
        {query && (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => {
              setQuery('');
              onSelect(null);
              setIsOpen(true);
            }}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {localError && (
        <p className="mt-1 text-xs text-rose-600">{localError}</p>
      )}

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-40 max-h-72 overflow-y-auto panel-scroll">
          {resolving && (
            <div className="px-3.5 py-2.5 text-xs text-slate-500 border-b border-slate-100">
              Resolving Mysuru coordinates...
            </div>
          )}

          {useGoogleAutocomplete && query.trim().length >= 2 && (
            <div className="border-b border-slate-100">
              <div className="px-3.5 py-2 text-[11px] font-semibold text-slate-500 bg-slate-50 flex items-center justify-between">
                <span>Google Places Results</span>
                {autocompleteLoading && <span>Searching...</span>}
              </div>
              {suggestions.length === 0 && !autocompleteLoading && (
                <div className="px-3.5 py-2.5 text-xs text-slate-500">
                  No matching Google Places found for "{query}".
                </div>
              )}
              {suggestions.map((s, idx) => {
                const main =
                  s.placePrediction?.mainText?.text ||
                  s.placePrediction?.text.text ||
                  'Unknown Place';
                const secondary = s.placePrediction?.secondaryText?.text || '';
                return (
                  <button
                    key={s.placePrediction?.placeId || idx}
                    type="button"
                    onClick={() => void handleSelectSuggestion(s)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 flex items-start gap-2.5 transition-colors border-t border-slate-100 first:border-t-0 cursor-pointer"
                  >
                    <Search className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {main}
                      </div>
                      {secondary && (
                        <div className="text-xs text-slate-500 truncate">
                          {secondary}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div>
            <div className="px-3.5 py-2 text-[11px] font-semibold text-slate-500 bg-slate-50">
              Popular Mysuru Locations
            </div>
            {filteredPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => void handleSelectPopular(preset)}
                className="w-full text-left px-3.5 py-2.5 hover:bg-emerald-50/60 flex items-center justify-between gap-2 border-t border-slate-100 transition-colors cursor-pointer"
              >
                <span className="text-sm font-medium text-slate-800 truncate">
                  {preset.name}
                </span>
                <span className="text-xs text-slate-500 shrink-0">
                  {preset.category}
                </span>
              </button>
            ))}

            {isDemoMode && filteredGraphNodes.length > 0 && (
              <>
                <div className="px-3.5 py-2 text-[11px] font-semibold text-slate-500 bg-slate-50 border-t border-slate-100">
                  Mysuru Road Junctions (Graph Nodes)
                </div>
                {filteredGraphNodes.map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => handleSelectGraphNode(node.id)}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-50 flex items-center justify-between gap-2 border-t border-slate-100 cursor-pointer"
                  >
                    <span className="text-sm text-slate-800 truncate">
                      {node.name}
                    </span>
                    <span className="text-xs text-slate-500 shrink-0">
                      {node.area}
                    </span>
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
