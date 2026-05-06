import React from 'react';

export default function ScoreBreakdown({ scores, isBoosted = false }) {
  // scores = { quality: 40.0, recency: 22.4, fairness: 11.8, total: 74.2 }
  
  const renderBar = (label, value, colorClass, isTotal = false) => {
    // For visual representation, we pretend the bar's max is roughly 50, but let's cap the width visual at 100%
    const widthPercentage = Math.min(100, Math.max(0, value * 2)); 
    
    return (
      <div className="flex flex-col mb-3">
        <div className="flex justify-between text-sm mb-1">
          <span className="text-[#64748B]">{label}</span>
          <span className="font-mono text-[#EEF2FF]">{value?.toFixed(1) || '0.0'}</span>
        </div>
        {!isTotal && (
          <div className="w-full bg-[#161E2E] rounded-full h-1.5">
            <div 
              className={`h-1.5 rounded-full ${colorClass}`}
              style={{ width: `${widthPercentage}%` }}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-[#0F1623] border border-[#1E2A3D] rounded-xl p-5 w-80 shadow-2xl z-50">
      <h4 className="text-[#EEF2FF] font-semibold mb-4 flex items-center">
        <span className="mr-2">📊</span> FairScore Breakdown
      </h4>
      
      <div className="space-y-1">
        {renderBar('Quality Score', scores?.quality || 0, 'bg-[#4F8EF7]')}
        {renderBar('Recency Score', scores?.recency || 0, 'bg-cyan-400')}
        {renderBar('Fairness Boost', scores?.fairness || 0, 'bg-[#10B981]')}
      </div>
      
      <div className="border-t border-[#1E2A3D] mt-4 pt-3 flex justify-between items-center">
        <span className="text-[#EEF2FF] font-medium">Total FairScore</span>
        <span className="font-mono text-[#00E5BE] text-lg shadow-[0_0_12px_rgba(0,229,190,0.3)]">{scores?.total?.toFixed(1) || '0.0'}</span>
      </div>

      {isBoosted && (
        <div className="mt-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3 text-xs text-[#10B981] leading-relaxed">
          <span className="font-bold mr-1">⚖️ Fairness boost applied</span>— under-exposed vs cohort peers.
        </div>
      )}
    </div>
  );
}
