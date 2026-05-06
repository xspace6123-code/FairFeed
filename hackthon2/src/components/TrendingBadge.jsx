import React from 'react';
import { Flame, Zap, Scale } from 'lucide-react';
import { cn } from '../lib/utils';

export default function TrendingBadge({ type, className }) {
    if (type === 'trending') {
        return (
            <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-[#F59E0B] border border-amber-500/20", className)}>
                <Flame className="w-3.5 h-3.5 mr-1 animate-pulse" />
                Trending
            </span>
        );
    }

    if (type === 'rising') {
        return (
            <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-500/10 text-cyan-400 border border-cyan-500/20", className)}>
                <Zap className="w-3.5 h-3.5 mr-1" />
                Rising
            </span>
        );
    }

    if (type === 'boosted') {
        return (
            <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-[#10B981] border border-emerald-500/20", className)}>
                <Scale className="w-3.5 h-3.5 mr-1" />
                Boosted
            </span>
        );
    }

    return null;
}