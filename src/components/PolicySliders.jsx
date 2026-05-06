import React, { useState, useEffect } from 'react';

export default function PolicySliders({ initialPolicy, onSave, onActivate, onChange }) {
  const [alpha, setAlpha] = useState(initialPolicy?.alpha ?? 0.4);
  const [beta, setBeta] = useState(initialPolicy?.beta ?? 0.35);
  const [gamma, setGamma] = useState(initialPolicy?.gamma ?? 0.25);
  const [decayRate, setDecayRate] = useState(initialPolicy?.decay_rate ?? 0.10);
  
  useEffect(() => {
    if (initialPolicy && (initialPolicy.alpha !== alpha || initialPolicy.beta !== beta || initialPolicy.gamma !== gamma)) {
      const startAlpha = alpha;
      const startBeta = beta;
      const startGamma = gamma;
      const targetAlpha = initialPolicy.alpha;
      const targetBeta = initialPolicy.beta;
      const targetGamma = initialPolicy.gamma;
      
      const startTime = performance.now();
      const duration = 500;
      
      const animate = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // easeOutCubic
        const easeProgress = 1 - Math.pow(1 - progress, 3);
        
        setAlpha(startAlpha + (targetAlpha - startAlpha) * easeProgress);
        setBeta(startBeta + (targetBeta - startBeta) * easeProgress);
        setGamma(startGamma + (targetGamma - startGamma) * easeProgress);
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };
      
      requestAnimationFrame(animate);
    }
  }, [initialPolicy]);

  useEffect(() => {
    if (onChange) {
      onChange({ alpha, beta, gamma, decay_rate: decayRate });
    }
  }, [alpha, beta, gamma, decayRate]);
  
  // Normalize α + β + γ = 1.0 when one changes
  const handleSliderChange = (type, value) => {
    let newAlpha = alpha;
    let newBeta = beta;
    let newGamma = gamma;
    
    if (type === 'alpha') {
      newAlpha = value;
      const rem = 1 - newAlpha;
      const oldRem = beta + gamma;
      if (oldRem > 0) {
        newBeta = (beta / oldRem) * rem;
        newGamma = (gamma / oldRem) * rem;
      } else {
        newBeta = rem / 2;
        newGamma = rem / 2;
      }
    } else if (type === 'beta') {
      newBeta = value;
      const rem = 1 - newBeta;
      const oldRem = alpha + gamma;
      if (oldRem > 0) {
        newAlpha = (alpha / oldRem) * rem;
        newGamma = (gamma / oldRem) * rem;
      } else {
        newAlpha = rem / 2;
        newGamma = rem / 2;
      }
    } else if (type === 'gamma') {
      newGamma = value;
      const rem = 1 - newGamma;
      const oldRem = alpha + beta;
      if (oldRem > 0) {
        newAlpha = (alpha / oldRem) * rem;
        newBeta = (beta / oldRem) * rem;
      } else {
        newAlpha = rem / 2;
        newBeta = rem / 2;
      }
    }
    
    setAlpha(newAlpha);
    setBeta(newBeta);
    setGamma(newGamma);
  };
  
  const sum = (alpha + beta + gamma).toFixed(2);
  const isNormalized = sum === "1.00";

  const renderSlider = (label, symbol, value, onChange, isPercentage = true, max = 1, step = 0.01) => (
    <div className="mb-6">
      <div className="flex justify-between items-center mb-2">
        <span className="text-[#EEF2FF] font-medium">{label} <span className="text-[#64748B] ml-2 font-serif italic">{symbol}</span></span>
        <span className="text-[#EEF2FF] font-mono">{isPercentage ? Math.round(value * 100) + '%' : value.toFixed(2)}</span>
      </div>
      <input 
        type="range" 
        min="0" 
        max={max} 
        step={step} 
        value={value} 
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 bg-[#161E2E] rounded-lg appearance-none cursor-pointer accent-[#4F8EF7]"
      />
    </div>
  );

  return (
    <div className="bg-[#0F1623] border border-[#1E2A3D] rounded-2xl p-6">
      <h3 className="text-lg font-semibold text-[#EEF2FF] mb-6">Algorithm Tuning</h3>
      
      {renderSlider('Quality Weight', 'α', alpha, (v) => handleSliderChange('alpha', v))}
      {renderSlider('Recency Weight', 'β', beta, (v) => handleSliderChange('beta', v))}
      {renderSlider('Fairness Weight', 'γ', gamma, (v) => handleSliderChange('gamma', v))}
      
      <div className="mb-6 mt-8">
        <div className="flex justify-between items-center mb-2 text-sm text-[#64748B]">
          <span>{`α + β + γ = ${sum}`}</span>
          {isNormalized ? <span className="text-[#10B981] font-bold">✅ Normalized</span> : <span className="text-[#EF4444] font-bold">❌ Error</span>}
        </div>
      </div>
      
      <div className="border-t border-[#1E2A3D] pt-6 mb-6">
        {renderSlider('Decay Rate', 'λ', decayRate, setDecayRate, false, 0.5, 0.01)}
      </div>
      
      <div className="flex space-x-3 mt-8">
        <button className="px-4 py-2 bg-[#161E2E] text-[#EEF2FF] border border-[#1E2A3D] rounded-lg hover:bg-[#161E2E]/80 transition flex-1 font-medium">
          Preview
        </button>
        <button 
          onClick={() => onSave?.({ alpha, beta, gamma, decay_rate: decayRate })}
          className="px-4 py-2 bg-[#161E2E] text-[#EEF2FF] border border-[#1E2A3D] rounded-lg hover:bg-[#161E2E]/80 transition flex-1 font-medium"
        >
          Save Preset
        </button>
        <button 
          onClick={() => onActivate?.({ alpha, beta, gamma, decay_rate: decayRate })}
          className="px-4 py-2 bg-[#4F8EF7] text-white rounded-lg hover:bg-[#4F8EF7]/90 transition flex-1 font-medium shadow-[0_0_15px_rgba(79,142,247,0.3)]"
        >
          Activate →
        </button>
      </div>
    </div>
  );
}
