import React, { useState } from 'react';
import { useApp } from '../context/useApp.js';
import { Compass, AlertCircle, Accessibility, Droplets, HeartPulse, Info, Soup, Toilet, Cross } from 'lucide-react';

const MapViewer = () => {
  const { crowdSections, navRoute, setNavRoute, alerts, facilityRoute, setFacilityRoute } = useApp();
  const [hoveredSection, setHoveredSection] = useState(null);
  const [hoveredFacility, setHoveredFacility] = useState(null);
  const [mapMode, setMapMode] = useState('heatmap'); // 'heatmap' | 'routing' | 'evacuation'
  const [facilityFilter, setFacilityFilter] = useState('all');
  const [facilitySearch, setFacilitySearch] = useState('');

  const facilityTypes = {
    restroom: { label: 'Restrooms', color: '#4FACFE', short: 'WC', Icon: Toilet },
    medical: { label: 'First Aid', color: '#FF416C', short: '+', Icon: HeartPulse },
    food: { label: 'Food Court', color: '#FAD961', short: 'F', Icon: Soup },
    information: { label: 'Information', color: '#00F2FE', short: 'i', Icon: Info },
    accessibility: { label: 'Accessible Entry', color: '#38EF7D', short: 'A', Icon: Accessibility },
    water: { label: 'Water Refill', color: '#4FACFE', short: 'W', Icon: Droplets },
    prayer: { label: 'Prayer Room', color: '#A78BFA', short: 'P', Icon: Cross }
  };

  const facilities = [
    { id: 'info-desk', type: 'information', name: 'Information Desk', detail: 'Ticketing, guest support, and translation help.', x: 100, y: 16 },
    { id: 'first-aid', type: 'medical', name: 'First Aid Station', detail: 'Medical support and emergency response point.', x: 100, y: 56 },
    { id: 'west-restroom', type: 'restroom', name: 'West Concourse Restrooms', detail: 'Accessible toilets and baby-change facilities.', x: 38, y: 103 },
    { id: 'food-court', type: 'food', name: 'East Food Court', detail: 'Food stalls, seating, and waste-recycling point.', x: 163, y: 122 },
    { id: 'access-entry', type: 'accessibility', name: 'Accessible Entry', detail: 'Step-free access, lifts, and tactile guidance.', x: 27, y: 116 },
    { id: 'water-refill', type: 'water', name: 'Water Refill Station', detail: 'Free drinking-water refill point.', x: 160, y: 95 },
    { id: 'prayer-room', type: 'prayer', name: 'Prayer Room', detail: 'Quiet prayer and reflection space.', x: 100, y: 181 }
  ];

  // Coordinates mapping for paths
  const nodes = {
    'Gate 2': { x: 100, y: 15, label: 'Gate 2 (North)' },
    'Gate 4': { x: 25, y: 100, label: 'Gate 4 (West - Accessibility)' },
    'Gate 6': { x: 175, y: 100, label: 'Gate 6 (East)' },
    'Gate 8': { x: 100, y: 185, label: 'Gate 8 (South)' },
    
    // Stands coordinates
    'sec-c': { x: 100, y: 40, name: 'North Stand' },
    'sec-a': { x: 50, y: 70, name: 'West Stand Upper' },
    'sec-b': { x: 60, y: 110, name: 'West Stand Lower' },
    'sec-d': { x: 100, y: 160, name: 'South Stand' },
    'sec-e': { x: 150, y: 70, name: 'East Stand Upper' },
    'sec-f': { x: 140, y: 110, name: 'East Stand Lower' },
  };

  const activeAlert = alerts.length > 0;
  const visibleFacilities = facilities.filter((facility) => {
    const matchesFilter = facilityFilter === 'all' || facility.type === facilityFilter;
    const searchText = `${facility.name} ${facility.detail} ${facilityTypes[facility.type].label}`.toLowerCase();
    return matchesFilter && searchText.includes(facilitySearch.trim().toLowerCase());
  });
  const selectedFacility = facilities.find((facility) => facility.id === facilityRoute?.id);

  // Path coordinates builder
  const getPathDValue = () => {
    const start = nodes[navRoute.startGate];
    const end = nodes[navRoute.destination];
    if (!start || !end) return '';

    // Simulate direct, accessibility, or safe/congested path curves
    if (navRoute.mode === 'accessibility') {
      // Accessibility route has smooth horizontal/vertical pathways with ramps
      return `M ${start.x} ${start.y} L ${start.x + 15} ${start.y} Q ${start.x + 15} ${end.y} ${end.x} ${end.y}`;
    } else if (navRoute.mode === 'safe') {
      // Safe route bends around Section C (North Congested Area)
      const midX = start.x > end.x ? start.x - 25 : start.x + 25;
      return `M ${start.x} ${start.y} Q ${midX} 140 ${end.x} ${end.y}`;
    } else {
      // Fastest path is a direct cubic curve
      return `M ${start.x} ${start.y} C ${start.x} ${(start.y + end.y)/2}, ${end.x} ${(start.y + end.y)/2}, ${end.x} ${end.y}`;
    }
  };

  const getFacilityPathDValue = () => {
    const start = nodes[navRoute.startGate];
    if (!start || !selectedFacility) return '';
    return `M ${start.x} ${start.y} Q ${(start.x + selectedFacility.x) / 2} ${Math.min(start.y, selectedFacility.y) - 20} ${selectedFacility.x} ${selectedFacility.y}`;
  };

  // Determine section status color
  const getSectionColor = (density, isHovered) => {
    if (isHovered) return 'fill-indigo-500 stroke-indigo-300';
    if (density > 90) return 'fill-red-600/80 stroke-red-400';
    if (density > 75) return 'fill-amber-500/80 stroke-amber-300';
    return 'fill-emerald-500/80 stroke-emerald-300';
  };

  return (
    <div className="glass-panel rounded-2xl p-6 relative overflow-hidden flex flex-col h-full border border-slate-800">
      <div className="flex flex-wrap justify-between items-center mb-4 gap-2">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Compass className="text-[#00F2FE]" size={22} />
            Interactive Stadium Map
          </h2>
          <p className="text-xs text-slate-400">Live tracker & pathfinding routes</p>
        </div>
        <div className="flex bg-slate-900/80 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setMapMode('heatmap')}
            className={`px-3 py-1 text-xs rounded transition ${mapMode === 'heatmap' ? 'bg-[#00F2FE] text-slate-900 font-semibold' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Crowd Heatmap
          </button>
          <button
            onClick={() => setMapMode('routing')}
            className={`px-3 py-1 text-xs rounded transition ${mapMode === 'routing' ? 'bg-[#00F2FE] text-slate-900 font-semibold' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Route Finder
          </button>
          {activeAlert && (
            <button
              onClick={() => setMapMode('evacuation')}
              className={`px-3 py-1 text-xs rounded transition ${mapMode === 'evacuation' ? 'bg-red-500 text-slate-950 font-bold animate-pulse' : 'text-red-400 hover:text-red-200'}`}
            >
              Evac Routes
            </button>
          )}
        </div>
      </div>
      <div className="space-y-2 mb-4">
        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500" htmlFor="facility-search">Find a facility</label>
        <input id="facility-search" type="search" value={facilitySearch} onChange={(event) => setFacilitySearch(event.target.value)} placeholder="Search restrooms, medical, water..." className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-[#00F2FE]/60" />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Stadium facility filters">
          <button type="button" onClick={() => setFacilityFilter('all')} className={`px-2 py-1 rounded-md text-[10px] font-bold transition ${facilityFilter === 'all' ? 'bg-slate-200 text-slate-950' : 'bg-slate-900 text-slate-400 hover:text-slate-200'}`}>All facilities</button>
          {Object.entries(facilityTypes).map(([type, { label, Icon }]) => (
            <button type="button" key={type} onClick={() => setFacilityFilter(type)} className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition ${facilityFilter === type ? 'bg-[#00F2FE] text-slate-950' : 'bg-slate-900 text-slate-400 hover:text-slate-200'}`}>
              <Icon size={11} /> {label}
            </button>
          ))}
        </div>
        {visibleFacilities.length === 0 && <p className="text-[11px] text-amber-400">No facilities match this search.</p>}
      </div>

      {/* SVG Canvas Map */}
      <div className="flex-1 flex items-center justify-center min-h-[300px] relative bg-slate-950/40 rounded-xl border border-slate-900/60 p-4">
        <svg
          viewBox="0 0 200 200"
          className="w-full max-w-[340px] h-auto drop-shadow-[0_0_20px_rgba(0,0,0,0.6)]"
        >
          {/* Inner Football Pitch */}
          <rect x="75" y="70" width="50" height="60" rx="3" fill="#142B24" stroke="#1D4A3D" strokeWidth="1" />
          <circle cx="100" cy="100" r="10" fill="none" stroke="#1D4A3D" strokeWidth="0.8" />
          <line x1="75" y1="100" x2="125" y2="100" stroke="#1D4A3D" strokeWidth="0.8" />
          
          {/* Outer Stadium Track / Perimeter */}
          <circle cx="100" cy="100" r="90" fill="none" stroke="#1E293B" strokeWidth="2" strokeDasharray="3,3" />

          {/* Crowd sections / Stands */}
          {crowdSections.map((section) => {
            const isHovered = hoveredSection === section.id;
            const colorClass = getSectionColor(section.density, isHovered);

            // Shape path based on stadium location
            let dPath = '';
            if (section.id === 'sec-c') {
              // North Stand Arc
              dPath = 'M 40 45 A 80 80 0 0 1 160 45 L 145 60 A 60 60 0 0 0 55 60 Z';
            } else if (section.id === 'sec-d') {
              // South Stand Arc
              dPath = 'M 40 155 A 80 80 0 0 0 160 155 L 145 140 A 60 60 0 0 1 55 140 Z';
            } else if (section.id === 'sec-a') {
              // West Upper
              dPath = 'M 35 50 A 80 80 0 0 0 35 150 L 50 135 A 60 60 0 0 1 50 65 Z';
            } else if (section.id === 'sec-b') {
              // West Lower (inside West Upper)
              dPath = 'M 53 70 A 55 55 0 0 0 53 130 L 68 120 A 38 38 0 0 1 68 80 Z';
            } else if (section.id === 'sec-e') {
              // East Upper
              dPath = 'M 165 50 A 80 80 0 0 1 165 150 L 150 135 A 60 60 0 0 0 150 65 Z';
            } else if (section.id === 'sec-f') {
              // East Lower
              dPath = 'M 147 70 A 55 55 0 0 1 147 130 L 132 120 A 38 38 0 0 0 132 80 Z';
            }

            return (
              <g key={section.id} className="cursor-pointer">
                <path
                  d={dPath}
                  className={`transition-all duration-300 ${mapMode === 'heatmap' || mapMode === 'evacuation' ? colorClass : 'fill-slate-800/80 stroke-slate-700'} stroke-[0.8]`}
                  onMouseEnter={() => setHoveredSection(section.id)}
                  onMouseLeave={() => setHoveredSection(null)}
                  onClick={() => {
                    setNavRoute(prev => ({ ...prev, destination: section.id }));
                    if (mapMode === 'heatmap') setMapMode('routing');
                  }}
                />
              </g>
            );
          })}

          {/* Interactive Gate Markers */}
          {Object.entries(nodes)
            .filter(([key]) => key.startsWith('Gate'))
            .map(([gateName, node]) => {
              const isSelected = navRoute.startGate === gateName;
              return (
                <g key={gateName} className="cursor-pointer" onClick={() => setNavRoute(prev => ({ ...prev, startGate: gateName }))}>
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isSelected ? 6 : 4}
                    className={`transition-all ${isSelected ? 'fill-[#00F2FE] stroke-white stroke-1 animate-pulse' : 'fill-slate-800 stroke-slate-400 hover:fill-slate-600'}`}
                  />
                  <text
                    x={node.x}
                    y={node.y - (isSelected ? 8 : 6)}
                    textAnchor="middle"
                    className="fill-slate-300 font-bold font-sans"
                    fontSize="5"
                  >
                    {gateName}
                  </text>
                </g>
              );
            })}

          {visibleFacilities.map((facility) => {
            const type = facilityTypes[facility.type];
            const isHovered = hoveredFacility === facility.id;
            return (
              <g key={facility.id} className="cursor-pointer" onMouseEnter={() => setHoveredFacility(facility.id)} onMouseLeave={() => setHoveredFacility(null)} onClick={() => { setFacilityRoute({ id: facility.id, name: facility.name, detail: facility.detail, type: facility.type }); setMapMode('routing'); }}>
                <circle cx={facility.x} cy={facility.y} r={isHovered ? 6 : 4.5} fill={type.color} stroke="#F8FAFC" strokeWidth="1" className="transition-all" />
                <text x={facility.x} y={facility.y + 1.8} textAnchor="middle" fill="#07111F" fontSize={type.short === 'WC' ? '3.2' : '4.5'} fontWeight="800">{type.short}</text>
              </g>
            );
          })}

          {selectedFacility && getFacilityPathDValue() && (
            <>
              <path d={getFacilityPathDValue()} fill="none" stroke={facilityTypes[selectedFacility.type].color} strokeWidth="2.5" strokeLinecap="round" strokeDasharray="6,4" className="animate-[dash_8s_linear_infinite]" style={{ strokeDashoffset: 100, filter: `drop-shadow(0 0 4px ${facilityTypes[selectedFacility.type].color})` }} />
              <circle cx={selectedFacility.x} cy={selectedFacility.y} r="7" fill="none" stroke={facilityTypes[selectedFacility.type].color} strokeWidth="1.5" className="animate-ping" />
            </>
          )}

          {/* Draw Route Line in Routing Mode */}
          {mapMode === 'routing' && getPathDValue() && (
            <>
              {/* Pulsing neon path */}
              <path
                d={getPathDValue()}
                fill="none"
                stroke={navRoute.mode === 'accessibility' ? '#38EF7D' : '#00F2FE'}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="6,4"
                className="animate-[dash_8s_linear_infinite]"
                style={{
                  strokeDashoffset: 100,
                  filter: `drop-shadow(0 0 4px ${navRoute.mode === 'accessibility' ? '#38EF7D' : '#00F2FE'})`
                }}
              />
              <circle cx={nodes[navRoute.destination]?.x} cy={nodes[navRoute.destination]?.y} r="3" fill="#FFF" className="animate-ping" />
            </>
          )}

          {/* Draw Evacuation Route Line in Evacuation Mode */}
          {mapMode === 'evacuation' && (
            <>
              {/* Evac routes from high capacity stands to safety gates (Gate 4 & Gate 6) */}
              <path
                d="M 100 40 Q 60 40 25 100"
                fill="none"
                stroke="#FF416C"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="5,5"
                className="animate-pulse"
                style={{ filter: 'drop-shadow(0 0 6px #FF416C)' }}
              />
              <path
                d="M 100 160 Q 140 160 175 100"
                fill="none"
                stroke="#FF416C"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="5,5"
                className="animate-pulse"
                style={{ filter: 'drop-shadow(0 0 6px #FF416C)' }}
              />
              <circle cx="25" cy="100" r="5" fill="#FF416C" />
              <circle cx="175" cy="100" r="5" fill="#FF416C" />
            </>
          )}
        </svg>

        {/* Hover info tooltip card */}
        {hoveredSection && (
          <div className="absolute top-2 left-2 bg-slate-900/90 border border-slate-700/80 p-3 rounded-lg text-xs w-48 shadow-xl pointer-events-none z-10 animate-fade-in">
            {crowdSections.filter(s => s.id === hoveredSection).map(s => (
              <div key={s.id}>
                <div className="font-bold text-slate-100 flex items-center justify-between">
                  <span>{s.name}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] ${s.status === 'Congested' ? 'bg-red-500/20 text-red-400' : s.status === 'Dense' ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                    {s.status}
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-2 gap-1 text-[11px] text-slate-300">
                  <span>Capacity:</span>
                  <span className="text-right font-semibold">{s.capacity.toLocaleString()}</span>
                  <span>Occupied:</span>
                  <span className="text-right font-semibold">{s.current.toLocaleString()}</span>
                  <span>Density:</span>
                  <span className="text-right text-[#00F2FE] font-bold">{s.density}%</span>
                </div>
                <div className="mt-2 text-[10px] text-indigo-300 flex items-center gap-1 font-semibold">
                  <Compass size={11} /> Click to set as Destination
                </div>
              </div>
            ))}
          </div>
        )}

        {hoveredFacility && (
          <div className="absolute top-2 left-2 bg-slate-900/95 border border-slate-700/80 p-3 rounded-lg text-xs w-52 shadow-xl pointer-events-none z-10 animate-fade-in">
            {facilities.filter((facility) => facility.id === hoveredFacility).map((facility) => {
              const type = facilityTypes[facility.type];
              const Icon = type.Icon;
              return <div key={facility.id}><div className="font-bold text-slate-100 flex items-center gap-2"><Icon size={14} style={{ color: type.color }} />{facility.name}</div><p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">{facility.detail}</p></div>;
            })}
          </div>
        )}

        {/* Emergency Alert indicator */}
        {activeAlert && mapMode !== 'evacuation' && (
          <div className="absolute bottom-2 right-2 bg-red-600/90 border border-red-500 p-2 rounded-lg text-slate-100 text-[10px] flex items-center gap-2 cursor-pointer glow-red animate-pulse" onClick={() => setMapMode('evacuation')}>
            <AlertCircle size={14} />
            <span className="font-bold">EVACUATION ROUTES ACTIVE</span>
          </div>
        )}
      </div>

      {/* Map Legend */}
      <div className="mt-4 border-t border-slate-800/80 pt-3 text-[11px] text-slate-400 flex flex-wrap justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-emerald-500/80 block"></span>
            <span>Normal (&lt;75%)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-amber-500/80 block"></span>
            <span>Dense (75-90%)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-red-600/80 block"></span>
            <span>Congested (&gt;90%)</span>
          </div>
        </div>
        <div className="text-[#00F2FE] font-semibold flex items-center gap-1">
          <Compass size={12} className="animate-bounce" />
          <span>Interactive Map 2.0</span>
        </div>
      </div>
      <div className="mt-3 pt-3 border-t border-slate-800/80 text-[10px] text-slate-400">
        <p className="mb-2 font-bold uppercase tracking-wider text-slate-500">Facility colour key</p>
        <div className="flex flex-wrap gap-x-3 gap-y-2">
          {Object.entries(facilityTypes).map(([type, { label, color, Icon }]) => (
            <div key={type} className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full border border-slate-100/80 flex items-center justify-center" style={{ backgroundColor: color }}><Icon size={8} className="text-slate-950" /></span>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 pt-3 border-t border-slate-800/80">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">Facility quick access</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {visibleFacilities.map((facility) => {
            const type = facilityTypes[facility.type];
            const Icon = type.Icon;
            return (
              <button
                key={facility.id}
                type="button"
                onClick={() => { setFacilityRoute({ id: facility.id, name: facility.name, detail: facility.detail, type: facility.type }); setMapMode('routing'); }}
                className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-2 text-left text-xs text-slate-200 transition hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-[#00F2FE]"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: type.color }}><Icon size={13} className="text-slate-950" /></span>
                <span className="min-w-0"><span className="block truncate font-bold">{facility.name}</span><span className="block truncate text-[10px] text-slate-400">Route from {navRoute.startGate}</span></span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default MapViewer;
