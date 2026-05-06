import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, ReferenceArea } from 'recharts';
import { Settings, Play, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import PolicySliders from '../components/PolicySliders';

// Dummy data for the distribution preview
const initialDistribution = [
  { bucket: '0-20', before: 120, after: 120 },
  { bucket: '21-40', before: 200, after: 200 },
  { bucket: '41-60', before: 150, after: 150 },
  { bucket: '61-80', before: 80, after: 80 },
  { bucket: '81-100', before: 30, after: 30 },
];

export default function Simulate() {
  useEffect(() => {
    toast.success('Admin mode enabled');
  }, []);

  const [data, setData] = useState(initialDistribution);
  const [activePreset, setActivePreset] = useState('Default');
  const [isSimulating, setIsSimulating] = useState(false);
  const [stats, setStats] = useState({
    fairnessIndex: '82.1%',
    boostedPosts: 0,
    giniChange: '0.00',
    midTierIncrease: '+18%',
    lowScoreDecrease: '-12%'
  });

  const presets = [
    { name: 'Default', alpha: 0.4, beta: 0.35, gamma: 0.25 },
    { name: 'Quality First', alpha: 0.7, beta: 0.2, gamma: 0.1 },
    { name: 'Fair Only', alpha: 0.2, beta: 0.1, gamma: 0.7 },
  ];

  // When sliders change, we update the "preview" ghost bar and the stats instantly
  const handlePolicyChange = (policy) => {
    const shift = policy.gamma * 100;
    
    setData(prevData => prevData.map((item, index) => {
      const base = item.before;
      let previewValue;
      if (index === 0) previewValue = Math.max(20, base - shift);
      else if (index === 1) previewValue = Math.max(50, base - shift * 0.5);
      else if (index === 2) previewValue = base + shift * 0.8;
      else if (index === 3) previewValue = base + shift * 1.2;
      else previewValue = base + shift * 0.5;
      
      return { ...item, preview: previewValue };
    }));

    setStats({
      fairnessIndex: `${(82.1 + policy.gamma * 20).toFixed(1)}%`,
      boostedPosts: Math.round(policy.gamma * 500),
      giniChange: `-${(policy.gamma * 0.5).toFixed(2)}`,
      midTierIncrease: `+${Math.round(policy.gamma * 40 + 5)}%`,
      lowScoreDecrease: `-${Math.round(policy.gamma * 30 + 2)}%`
    });
  };

  const handleSimulate = () => {
    setIsSimulating(true);
    
    // Simulate API call / calculation
    setTimeout(() => {
      setData(prevData => prevData.map(item => ({
        ...item,
        after: item.preview !== undefined ? item.preview : item.after,
        preview: undefined
      })));
      setIsSimulating(false);
      toast.success('Simulation complete');
    }, 800);
  };

  const handleActivate = (policy) => {
    toast.success('New policy activated across the feed');
  };

  const handleSavePreset = (policy) => {
    toast.success('Preset saved to your library');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-[#161E2E] rounded-xl text-[#4F8EF7]">
              <Settings className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-display font-bold text-[#EEF2FF]">Simulation Dashboard</h1>
          </div>
          <p className="text-[#64748B] text-lg max-w-2xl">
            Tune the algorithm. Watch fairness happen. Preview the impact of weight changes on the global feed before deploying.
          </p>
        </div>
        
        <div className="flex items-center gap-2 bg-[#10B981]/10 text-[#10B981] px-4 py-2 rounded-full border border-[#10B981]/20">
          <div className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse"></div>
          <span className="text-sm font-medium">Live Connection</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Controls */}
        <div className="lg:col-span-4 space-y-6">
          <PolicySliders 
            initialPolicy={presets.find(p => p.name === activePreset)}
            onSave={handleSavePreset}
            onActivate={handleActivate}
            onChange={handlePolicyChange}
          />
          
          <div className="bg-[#0F1623] border border-[#1E2A3D] rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-[#EEF2FF] mb-4">Presets</h3>
            <div className="space-y-3">
              {presets.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => {
                    setActivePreset(preset.name);
                    setTimeout(() => handleSimulate(), 600);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition ${
                    activePreset === preset.name 
                      ? 'bg-[#161E2E] border-[#4F8EF7] text-[#EEF2FF]' 
                      : 'border-[#1E2A3D] text-[#64748B] hover:border-[#4F8EF7]/50 hover:text-[#EEF2FF]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${activePreset === preset.name ? 'bg-[#4F8EF7]' : 'bg-[#1E2A3D]'}`}></div>
                    <span className="font-medium">{preset.name}</span>
                  </div>
                  {activePreset === preset.name && <CheckCircle className="w-4 h-4 text-[#4F8EF7]" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Preview */}
        <div className="lg:col-span-8 space-y-6">
          {/* Chart Card */}
          <div className="bg-[#0F1623] border border-[#1E2A3D] rounded-2xl p-6 relative overflow-hidden">
            {isSimulating && (
              <div className="absolute inset-0 bg-[#0F1623]/80 backdrop-blur-sm z-10 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4 text-[#4F8EF7]">
                  <div className="w-8 h-8 border-4 border-[#4F8EF7]/30 border-t-[#4F8EF7] rounded-full animate-spin"></div>
                  <span className="font-mono animate-pulse">Running Simulation...</span>
                </div>
              </div>
            )}
            
            <div className="flex justify-between items-center mb-8">
              <div>
                <h3 className="text-lg font-semibold text-[#EEF2FF] flex items-center gap-3">
                  Distribution Preview
                  {data.some(d => d.preview !== undefined) && !isSimulating && (
                    <span className="flex items-center gap-2 text-[#00E5BE] text-xs font-medium bg-[#00E5BE]/10 px-2 py-1 rounded-full border border-[#00E5BE]/20 animate-pulse">
                      <Settings className="w-3 h-3 animate-spin" style={{ animationDuration: '3s' }} />
                      Preview updating...
                    </span>
                  )}
                </h3>
                <p className="text-[#64748B] text-sm mt-1">Impact of policy changes on FairScore distribution</p>
              </div>
              <button 
                onClick={() => handleSimulate()}
                className="flex items-center gap-2 px-4 py-2 bg-[#161E2E] text-[#EEF2FF] border border-[#1E2A3D] rounded-lg hover:border-[#4F8EF7] transition group"
              >
                <Play className="w-4 h-4 text-[#4F8EF7] group-hover:scale-110 transition-transform" />
                <span className="font-medium text-sm">Run Simulation</span>
              </button>
            </div>

            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 bg-[#161E2E]/50 px-3 py-1.5 rounded-lg border border-[#1E2A3D]/50">
                <span className="text-xs font-mono text-[#64748B]">
                  Baseline: Active Feed Policy (α=0.4 β=0.35 γ=0.25)
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-[#10B981]"></div>
                <span className="text-xs font-medium text-[#10B981]">
                  ⚖️ Boosted Region (under-exposed posts)
                </span>
              </div>
            </div>

            <div className="h-[300px] w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data}
                  margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E2A3D" vertical={false} />
                  <ReferenceArea 
                    x1="41-60" 
                    x2="81-100" 
                    fill="#10B981" 
                    fillOpacity={0.05} 
                    stroke="#10B981"
                    strokeOpacity={0.2}
                  />
                  <XAxis 
                    dataKey="bucket" 
                    stroke="#64748B" 
                    tick={{ fill: '#64748B', fontSize: 12 }}
                    tickLine={false}
                    axisLine={{ stroke: '#1E2A3D' }}
                  />
                  <YAxis 
                    stroke="#64748B" 
                    tick={{ fill: '#64748B', fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <RechartsTooltip 
                    cursor={{ fill: '#161E2E' }}
                    contentStyle={{ 
                      backgroundColor: '#161E2E', 
                      border: '1px solid #1E2A3D',
                      borderRadius: '8px',
                      color: '#EEF2FF'
                    }}
                  />
                  <Legend 
                    wrapperStyle={{ paddingTop: '20px' }}
                    iconType="circle"
                  />
                  <Bar dataKey="before" name="Before" fill={data.some(d => d.preview !== undefined) ? "#1E2A3D80" : "#1E2A3D"} radius={[4, 4, 0, 0]} />
                  {data.some(d => d.preview !== undefined) && (
                    <Bar dataKey="preview" name="Previewing..." fill="#00E5BE" opacity={0.6} radius={[4, 4, 0, 0]} />
                  )}
                  <Bar dataKey="after" name="After" fill="#4F8EF7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-[#0F1623] border border-[#1E2A3D] rounded-2xl p-6">
              <p className="text-[#64748B] text-sm font-medium mb-2">Fairness Index</p>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-display font-bold text-[#EEF2FF]">{stats.fairnessIndex}</span>
              </div>
            </div>
            
            <div className="bg-[#0F1623] border border-[#1E2A3D] rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Settings className="w-16 h-16" />
              </div>
              <p className="text-[#64748B] text-sm font-medium mb-2">Boosted Posts</p>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-display font-bold text-[#EEF2FF]">{stats.boostedPosts}</span>
                <span className="text-[#10B981] text-sm font-medium flex items-center">
                  ↗ Projected
                </span>
              </div>
            </div>
            
            <div className="bg-[#0F1623] border border-[#1E2A3D] rounded-2xl p-6">
              <p className="text-[#64748B] text-sm font-medium mb-2">Gini Change</p>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-display font-bold text-[#EEF2FF]">{stats.giniChange}</span>
                <span className="text-[#10B981] text-sm font-medium flex items-center">
                  Better
                </span>
              </div>
            </div>
          </div>

          {/* Impact Summary */}
          <div className="bg-[#0F1623] border border-[#1E2A3D] rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-[#EEF2FF] mb-4 flex items-center gap-2">
              <span>⚖️</span> Impact Summary
            </h3>
            <ul className="space-y-3 text-[#EEF2FF]">
              <li className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-[#10B981]"></div>
                <span>Mid-tier posts (40–70) increased by <span className="text-[#10B981] font-semibold">{stats.midTierIncrease}</span></span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-[#4F8EF7]"></div>
                <span>Low-score posts decreased by <span className="text-[#4F8EF7] font-semibold">{stats.lowScoreDecrease}</span></span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]"></div>
                <span>Fairness boosts redistributed visibility across new creators</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
