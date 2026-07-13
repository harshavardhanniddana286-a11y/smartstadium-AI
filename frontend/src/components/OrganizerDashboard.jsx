import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ShieldAlert, Users, Trash2, Radio, BellRing, Settings } from 'lucide-react';

const OrganizerDashboard = () => {
  const {
    crowdSections,
    alerts,
    broadcastAlert,
    clearAlerts,
    updateSectionOccupancy
  } = useApp();

  const [alertMessage, setAlertMessage] = useState('');
  const [severity, setSeverity] = useState('info');

  const handleBroadcast = (e) => {
    e.preventDefault();
    if (!alertMessage.trim()) return;
    broadcastAlert(alertMessage, severity);
    setAlertMessage('');
  };

  // Calculate global statistics
  const totalCapacity = crowdSections.reduce((sum, s) => sum + s.capacity, 0);
  const currentOccupancy = crowdSections.reduce((sum, s) => sum + s.current, 0);
  const averageDensity = Math.round((currentOccupancy / totalCapacity) * 100);

  return (
    <div className="glass-panel rounded-2xl p-6 border border-slate-800 flex flex-col h-full">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Settings className="text-[#00F2FE]" size={22} />
            Organizer Operations Panel
          </h2>
          <p className="text-xs text-slate-400">Broadcaster systems, crowd simulations & sensor gates</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
        {/* Left Side: Broadcast System */}
        <div className="space-y-4">
          <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-4">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Radio className="text-[#FF416C] animate-pulse" size={16} />
              Emergency Broadcast Center
            </h3>

            <form onSubmit={handleBroadcast} className="space-y-3">
              <div>
                <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Broadcast Message</label>
                <textarea
                  value={alertMessage}
                  onChange={(e) => setAlertMessage(e.target.value)}
                  placeholder="e.g. Gate 2 experiencing heavy congestion. Please route fans to Gate 4."
                  rows={2}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-100 placeholder-slate-600 outline-none focus:border-[#FF416C]/50 transition resize-none"
                />
              </div>

              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Severity Level</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-300 outline-none cursor-pointer"
                  >
                    <option value="info">Info (Blue)</option>
                    <option value="warning">Warning (Yellow)</option>
                    <option value="danger">Danger (Red/Evac)</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="self-end px-4 py-2 rounded-lg bg-gradient-to-r from-[#FF416C] to-[#FF4B2B] text-white text-xs font-bold hover:shadow-[0_0_15px_rgba(255,65,108,0.4)] transition h-[34px]"
                >
                  Send Alert
                </button>
              </div>
            </form>
          </div>

          {/* Active Alerts List */}
          <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-4 flex-1">
            <div className="flex justify-between items-center mb-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <BellRing size={14} className="text-amber-400" />
                Active Alerts Log ({alerts.length})
              </h4>
              {alerts.length > 0 && (
                <button
                  onClick={clearAlerts}
                  className="text-[10px] text-red-400 hover:text-red-300 flex items-center gap-1 font-semibold"
                >
                  <Trash2 size={12} /> Clear Broadcasts
                </button>
              )}
            </div>

            <div className="space-y-2 overflow-y-auto max-h-[140px] pr-1">
              {alerts.length === 0 ? (
                <div className="text-center py-4 text-xs text-slate-500 italic">No broadcast alerts currently active.</div>
              ) : (
                alerts.map(alert => (
                  <div
                    key={alert.id}
                    className={`p-2.5 rounded-lg border text-xs flex gap-2 items-start ${
                      alert.severity === 'danger'
                        ? 'bg-red-500/10 border-red-500/30 text-red-300'
                        : alert.severity === 'warning'
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                        : 'bg-[#00F2FE]/10 border-[#00F2FE]/30 text-sky-300'
                    }`}
                  >
                    <ShieldAlert size={14} className="flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-semibold leading-normal">{alert.message}</p>
                      <span className="text-[9px] text-slate-500 mt-1 block">
                        Broadcasted: {new Date(alert.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Sensor Data Simulation sliders */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-2">
              <Users className="text-[#00F2FE]" size={16} />
              Gate Sensor & Occupancy Overrides
            </h3>
            <p className="text-[11px] text-slate-400 mb-4">
              Simulate high arrivals by dragging sliders. Crowd heatmap changes instantly.
            </p>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto max-h-[220px] pr-1 mb-4">
            {crowdSections.map(section => (
              <div key={section.id} className="text-xs">
                <div className="flex justify-between font-medium text-slate-300 mb-1">
                  <span>{section.name}</span>
                  <span className={`font-bold ${section.density > 90 ? 'text-red-400' : section.density > 75 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {section.current.toLocaleString()} / {section.capacity.toLocaleString()} ({section.density}%)
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={section.capacity}
                  value={section.current}
                  onChange={(e) => updateSectionOccupancy(section.id, parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-[#00F2FE]"
                />
              </div>
            ))}
          </div>

          {/* Aggregate metrics */}
          <div className="border-t border-slate-800/80 pt-3 flex justify-between text-xs text-slate-400">
            <div>
              Total Attendance: <span className="font-semibold text-slate-200">{currentOccupancy.toLocaleString()}</span>
            </div>
            <div>
              Avg Density: <span className="font-semibold text-[#00F2FE]">{averageDensity}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrganizerDashboard;
