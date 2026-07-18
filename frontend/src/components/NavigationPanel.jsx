import React from 'react';
import { useApp } from '../context/useApp.js';
import { Compass, Accessibility, ShieldCheck, Flame, AlertCircle } from 'lucide-react';

const NavigationPanel = () => {
  const { navRoute, setNavRoute, crowdSections, facilityRoute, setFacilityRoute } = useApp();

  const handleStartChange = (e) => {
    setNavRoute(prev => ({ ...prev, startGate: e.target.value }));
  };

  const handleDestChange = (e) => {
    setFacilityRoute(null);
    setNavRoute(prev => ({ ...prev, destination: e.target.value }));
  };

  const handleModeChange = (mode) => {
    setNavRoute(prev => ({ ...prev, mode }));
  };

  // Get active selected section info
  const selectedSection = crowdSections.find(s => s.id === navRoute.destination) || {};

  // Generate customized turn-by-turn text instructions based on selection
  const getDirections = () => {
    const start = navRoute.startGate;
    if (facilityRoute) {
      return [
        { text: `Enter through ${start} and follow the highlighted facility route.`, detail: 'The map is showing the shortest marked concourse connection.' },
        { text: `Continue to ${facilityRoute.name}.`, detail: facilityRoute.detail },
        { text: 'Follow venue signs and staff directions if crowd conditions change.', detail: 'Use the map colour key to identify the facility marker.' }
      ];
    }
    const dest = selectedSection.name || 'Target Section';
    const density = selectedSection.density || 0;

    const steps = [];

    if (navRoute.mode === 'accessibility') {
      steps.push({
        text: `Enter through ${start} (designed for wheelchair access and tactile guides).`,
        detail: 'Ramp grade <5%, tactile ground indicators present.'
      });
      steps.push({
        text: 'Follow the green illuminated accessibility corridor A-West.',
        detail: 'Wide pathways with automatic doors, clear of crowd standing.'
      });
      steps.push({
        text: `Take Elevators 2 or 3 near Gate 4 directly to ${dest}.`,
        detail: 'Elevators feature Braille pads, audio voice status, and low-level buttons.'
      });
    } else if (navRoute.mode === 'safe') {
      if (density > 80) {
        steps.push({
          text: `Enter via ${start} and take the outer ring lateral bypass walkway.`,
          detail: 'Main corridors are highly congested (avoiding central North corridors).'
        });
        steps.push({
          text: 'Wait for Volunteer Marshal direction signals at the ramp junctions.',
          detail: 'Staged crowd releasing in action.'
        });
        steps.push({
          text: `Enter ${dest} through the lower side gates to avoid stair bottlenecks.`,
          detail: '50% less foot traffic expected on side stairs.'
        });
      } else {
        steps.push({
          text: `Enter through ${start} and follow the blue lateral pathway.`,
          detail: 'Clear path, normal foot traffic flow.'
        });
        steps.push({
          text: `Access ${dest} directly via Ramp F-3.`,
          detail: 'Walking time: approx 6 minutes.'
        });
      }
    } else {
      // Fastest Route
      steps.push({
        text: `Enter via ${start} and proceed directly up the central escalator corridor.`,
        detail: 'Standard pedestrian route.'
      });
      steps.push({
        text: `Enter ${dest} via Main Tunnel Entrance.`,
        detail: 'Expect standard queue times of 3-5 minutes.'
      });
    }

    return steps;
  };

  return (
    <div className="glass-panel rounded-2xl p-6 border border-slate-800 flex flex-col h-full">
      <h2 className="text-xl font-bold flex items-center gap-2 mb-1">
        <Compass className="text-[#00F2FE]" size={22} />
        AI Pathfinding
      </h2>
      <p className="text-xs text-slate-400 mb-4">Select optimal entry and routing modes</p>

      {facilityRoute && (
        <div className="mb-4 p-3 rounded-xl bg-[#00F2FE]/10 border border-[#00F2FE]/30 text-xs">
          <div className="flex items-center justify-between gap-3">
            <div><p className="font-bold text-[#00F2FE]">Facility route: {facilityRoute.name}</p><p className="text-slate-400 mt-1">{facilityRoute.detail}</p></div>
            <button type="button" onClick={() => setFacilityRoute(null)} className="text-[10px] text-slate-300 hover:text-white underline">Clear</button>
          </div>
        </div>
      )}

      {/* Selectors */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Start Gate</label>
          <select
            value={navRoute.startGate}
            onChange={handleStartChange}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:border-[#00F2FE]/50 outline-none cursor-pointer"
          >
            <option value="Gate 2">Gate 2 (North)</option>
            <option value="Gate 4">Gate 4 (West - Access)</option>
            <option value="Gate 6">Gate 6 (East)</option>
            <option value="Gate 8">Gate 8 (South)</option>
          </select>
        </div>

        <div>
          <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Destination</label>
          <select
            value={navRoute.destination}
            onChange={handleDestChange}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:border-[#00F2FE]/50 outline-none cursor-pointer"
          >
            {crowdSections.map(s => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.density}%)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Route Mode Toggles */}
      <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Route Optimisation</label>
      <div className="grid grid-cols-3 gap-2 mb-4">
        <button
          onClick={() => handleModeChange('safe')}
          className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition ${
            navRoute.mode === 'safe'
              ? 'bg-[#00F2FE]/10 border-[#00F2FE] text-[#00F2FE]'
              : 'border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
          }`}
        >
          <ShieldCheck size={16} className="mb-1" />
          <span className="text-[10px] font-semibold">Safer Route</span>
        </button>

        <button
          onClick={() => handleModeChange('fastest')}
          className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition ${
            navRoute.mode === 'fastest'
              ? 'bg-amber-500/10 border-amber-500 text-amber-500'
              : 'border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
          }`}
        >
          <Flame size={16} className="mb-1" />
          <span className="text-[10px] font-semibold">Fastest Route</span>
        </button>

        <button
          onClick={() => handleModeChange('accessibility')}
          className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition ${
            navRoute.mode === 'accessibility'
              ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
              : 'border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
          }`}
        >
          <Accessibility size={16} className="mb-1" />
          <span className="text-[10px] font-semibold">Accessibility</span>
        </button>
      </div>

      {/* Target Section Overview */}
      {selectedSection.id && (
        <div className={`p-3 rounded-xl mb-4 border ${
          selectedSection.density > 90 ? 'bg-red-500/5 border-red-500/20' : selectedSection.density > 75 ? 'bg-amber-500/5 border-amber-500/20' : 'bg-emerald-500/5 border-emerald-500/20'
        }`}>
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-slate-200">{selectedSection.name}</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
              selectedSection.density > 90 ? 'bg-red-500/20 text-red-400' : selectedSection.density > 75 ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
            }`}>
              {selectedSection.status} ({selectedSection.density}% Full)
            </span>
          </div>
          {selectedSection.density > 80 && navRoute.mode !== 'accessibility' && (
            <div className="flex gap-1.5 mt-2 text-[10px] text-amber-400 items-start">
              <AlertCircle size={12} className="mt-0.5 flex-shrink-0" />
              <span>Warning: This section is congested. We suggest enabling <b>Safer Route</b> or taking outer side stairwells.</span>
            </div>
          )}
        </div>
      )}

      {/* Instructions list */}
      <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[220px] pr-1">
        {getDirections().map((step, idx) => (
          <div key={idx} className="flex gap-3 items-start bg-slate-900/40 border border-slate-800/80 rounded-xl p-3">
            <div className="w-5 h-5 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] text-[#00F2FE] font-bold flex-shrink-0">
              {idx + 1}
            </div>
            <div className="text-xs">
              <p className="text-slate-200 font-medium">{step.text}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">{step.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NavigationPanel;
