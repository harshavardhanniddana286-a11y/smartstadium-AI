import React from 'react';
import { useApp } from '../context/AppContext';
import { Leaf, Sun, Droplets, Trash2, Zap } from 'lucide-react';

const SustainabilityDashboard = () => {
  const { sustainability } = useApp();

  if (!sustainability) {
    return (
      <div className="glass-panel rounded-2xl p-6 border border-slate-800 flex items-center justify-center h-full">
        <div className="text-slate-400 text-xs animate-pulse">Loading stadium sustainability metrics...</div>
      </div>
    );
  }

  const {
    energyUsage,
    solarContribution,
    waterSaved,
    wasteComposted,
    wasteRecycled,
    wasteLandfill,
    smartGridEfficiency
  } = sustainability;

  const totalWaste = wasteComposted + wasteRecycled + wasteLandfill;
  const compostPct = Math.round((wasteComposted / totalWaste) * 100);
  const recyclePct = Math.round((wasteRecycled / totalWaste) * 100);
  const landfillPct = Math.round((wasteLandfill / totalWaste) * 100);

  return (
    <div className="glass-panel rounded-2xl p-6 border border-slate-800 flex flex-col h-full">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Leaf className="text-emerald-400" size={22} />
            Sustainability Dashboard
          </h2>
          <p className="text-xs text-slate-400">Green goals, energy, and zero-waste metrics</p>
        </div>
        <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase">
          Lusail Stadium Active
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
        {/* Energy Card */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex justify-between items-start mb-2">
            <div className="flex items-center gap-2">
              <Zap className="text-[#00F2FE]" size={18} />
              <span className="text-xs font-bold text-slate-200">Power Grid Optimization</span>
            </div>
            <Sun className="text-amber-400 animate-spin [animation-duration:15s]" size={18} />
          </div>

          <div className="flex items-center gap-4 my-2">
            {/* Circular progress dial */}
            <div className="relative w-16 h-16 flex-shrink-0">
              <svg className="w-full h-full" viewBox="0 0 36 36">
                <path
                  className="text-slate-800"
                  strokeWidth="3.5"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-emerald-400 transition-all duration-500"
                  strokeWidth="3.5"
                  strokeDasharray={`${solarContribution}, 100`}
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xs font-extrabold text-slate-100">{solarContribution}%</span>
              </div>
            </div>
            <div className="text-xs space-y-1">
              <p className="text-slate-400">Total Load: <span className="font-semibold text-slate-200">{energyUsage} kW/h</span></p>
              <p className="text-emerald-400 font-semibold">{solarContribution}% Clean Solar Power</p>
              <p className="text-[10px] text-slate-400">Smart Grid Efficiency: {smartGridEfficiency}%</p>
            </div>
          </div>
        </div>

        {/* Water Saved Card */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex justify-between items-start mb-2">
            <div className="flex items-center gap-2">
              <Droplets className="text-sky-400" size={18} />
              <span className="text-xs font-bold text-slate-200">Water Preservation</span>
            </div>
            <span className="text-[10px] font-bold text-sky-400">Graywater Recycled</span>
          </div>

          <div className="my-2">
            <div className="text-2xl font-extrabold text-slate-100 tracking-tight">
              {waterSaved.toLocaleString()} L
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
               GRAY WATER recycled today for lawn cooling systems and zero-waste flush utilities.
            </p>
          </div>
        </div>

        {/* Waste Management Card */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-4 col-span-1 md:col-span-2">
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center gap-2">
              <Trash2 className="text-amber-400" size={18} />
              <span className="text-xs font-bold text-slate-200">Zero Landfill Circular Waste</span>
            </div>
            <span className="text-xs font-semibold text-emerald-400">Total: {totalWaste} kg</span>
          </div>

          {/* Bar Chart representation */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                <span>Organic Composting</span>
                <span className="text-emerald-400 font-bold">{wasteComposted} kg ({compostPct}%)</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-emerald-400 h-full rounded-full transition-all" style={{ width: `${compostPct}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                <span>Plastic/Paper Recycling</span>
                <span className="text-[#00F2FE] font-bold">{wasteRecycled} kg ({recyclePct}%)</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-[#00F2FE] h-full rounded-full transition-all" style={{ width: `${recyclePct}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                <span>Residual Landfill</span>
                <span className="text-red-400 font-bold">{wasteLandfill} kg ({landfillPct}%)</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-red-400/80 h-full rounded-full transition-all" style={{ width: `${landfillPct}%` }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 border-t border-slate-800/80 pt-3 text-[11px] text-slate-400 flex items-center gap-2">
        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></div>
        <span>AI sustainability tip: Dynamic stadium lights scheduled to dim by 10% during halftime.</span>
      </div>
    </div>
  );
};

export default SustainabilityDashboard;
