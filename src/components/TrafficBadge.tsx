import React from 'react';
import {AlertTriangle, CheckCircle2, Info, OctagonAlert} from 'lucide-react';
import type {TrafficLevel} from '../types/routing';

interface TrafficBadgeProps {
  level: TrafficLevel;
}

export const TrafficBadge: React.FC<TrafficBadgeProps> = ({level}) => {
  switch (level) {
    case 'Low':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Low Traffic</span>
        </span>
      );
    case 'Moderate':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>Moderate Traffic</span>
        </span>
      );
    case 'Heavy':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>Heavy Traffic</span>
        </span>
      );
    case 'Very Heavy':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 whitespace-nowrap">
          <OctagonAlert className="w-3.5 h-3.5 shrink-0" />
          <span>Very Heavy Traffic</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>Schedule / Path Estimate</span>
        </span>
      );
  }
};
