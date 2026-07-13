import React from 'react';
import { useApp } from './context/AppContext';
import MapViewer from './components/MapViewer';
import VoiceAssistant from './components/VoiceAssistant';
import NavigationPanel from './components/NavigationPanel';
import FanServices from './components/FanServices';
import OrganizerDashboard from './components/OrganizerDashboard';
import SustainabilityDashboard from './components/SustainabilityDashboard';
import { Eye, ShieldAlert, Accessibility, Calendar, Users, MapPin, CheckCircle2 } from 'lucide-react';

const App = () => {
  const {
    activeTab,
    setActiveTab,
    alerts,
    crowdSections,
    accessibilityMode,
    setAccessibilityMode
  } = useApp();

  // Handle accessibility variables
  const containerClass = `min-h-screen pb-12 transition-all duration-300 ${
    accessibilityMode.highContrast ? 'bg-black text-yellow-300 border-yellow-400' : 'bg-[#060A13] text-slate-100'
  } ${accessibilityMode.largeText ? 'text-lg' : 'text-base'}`;

  const currentOccupancy = crowdSections.reduce((sum, s) => sum + s.current, 0);

  return (
    <div className={containerClass}>
      {/* Top Banner Emergency Alerts broadcasted globally */}
      {alerts.length > 0 && (
        <div className="bg-gradient-to-r from-red-600 to-red-500 text-white px-4 py-2 text-xs font-bold text-center flex items-center justify-center gap-2 glow-red z-50 sticky top-0">
          <ShieldAlert size={15} className="animate-bounce" />
          <span>
            [FIFA OPERATIONS WARNING]: {alerts[alerts.length - 1].message}
          </span>
        </div>
      )}

      {/* Main Header Layout */}
      <header className={`border-b ${accessibilityMode.highContrast ? 'border-yellow-400' : 'border-slate-800/80'} bg-slate-950/70 backdrop-blur-md px-6 py-4 sticky top-0 z-40`}>
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-4">
          
          {/* Logo Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00F2FE] to-[#4FACFE] flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <span className="text-slate-950 font-black text-lg">SS</span>
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight flex items-center gap-2">
                SmartStadium AI
                <span className="text-[10px] bg-slate-800 text-[#00F2FE] border border-slate-700 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">
                  FIFA 2026™
                </span>
              </h1>
              <p className="text-[10px] text-slate-400 flex items-center gap-1.5">
                <MapPin size={11} className="text-emerald-400" />
                Lusail Iconic Stadium, Qatar Operations hub
              </p>
            </div>
          </div>

          {/* Quick tournament live match info */}
          <div className="hidden md:flex items-center gap-4 text-xs bg-slate-900/60 border border-slate-800/80 px-3.5 py-1.5 rounded-xl">
            <div className="flex items-center gap-1.5 text-slate-300">
              <Calendar size={13} className="text-[#00F2FE]" />
              <span className="font-semibold">Match #48: Argentina vs USA</span>
            </div>
            <span className="text-slate-700">|</span>
            <div className="flex items-center gap-1.5 text-slate-300">
              <Users size={13} className="text-[#00F2FE]" />
              <span>Attendance: <b className="text-slate-100">{currentOccupancy.toLocaleString()}</b></span>
            </div>
            <span className="text-slate-700">|</span>
            <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded">
              <CheckCircle2 size={10} /> Live Simulation
            </span>
          </div>

          {/* Portal Switch & Accessibility controls */}
          <div className="flex items-center gap-3">
            
            {/* Accessibility Buttons Bar */}
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-0.5 rounded-lg">
              <button
                onClick={() => setAccessibilityMode(prev => ({ ...prev, highContrast: !prev.highContrast }))}
                className={`p-1.5 rounded transition ${accessibilityMode.highContrast ? 'bg-yellow-400 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                title="Toggle High Contrast Mode"
              >
                <Eye size={14} />
              </button>
              <button
                onClick={() => setAccessibilityMode(prev => ({ ...prev, largeText: !prev.largeText }))}
                className={`p-1.5 rounded transition text-xs font-bold ${accessibilityMode.largeText ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}
                title="Toggle Large Text Size"
              >
                A+
              </button>
            </div>

            {/* Portal Tab Switches */}
            <div className="flex bg-slate-900 p-0.5 rounded-xl border border-slate-800">
              <button
                onClick={() => setActiveTab('fan')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${activeTab === 'fan' ? 'bg-gradient-to-r from-[#00F2FE] to-[#00C6FF] text-slate-950 shadow-md' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Fan Portal
              </button>
              <button
                onClick={() => setActiveTab('organizer')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${activeTab === 'organizer' ? 'bg-gradient-to-r from-[#00F2FE] to-[#00C6FF] text-slate-950 shadow-md' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Organizer Desk
              </button>
            </div>

          </div>

        </div>
      </header>

      {/* Main Dashboard Layout Area */}
      <main className="max-w-7xl mx-auto px-6 mt-6">
        
        {/* FAN PORTAL VIEW */}
        {activeTab === 'fan' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Map occupies left columns */}
              <div className="lg:col-span-8 h-full">
                <MapViewer />
              </div>

              {/* Navigation panel occupies right columns */}
              <div className="lg:col-span-4 h-full">
                <NavigationPanel />
              </div>

            </div>

            {/* AI Voice Assistant and Stall/Lost-Found below */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <VoiceAssistant />
              <FanServices />
            </div>
          </div>
        )}

        {/* ORGANIZER PORTAL VIEW */}
        {activeTab === 'organizer' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6">
              <OrganizerDashboard />
              <SustainabilityDashboard />
            </div>
          </div>
        )}

      </main>
    </div>
  );
};

export default App;
