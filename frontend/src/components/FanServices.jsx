import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Utensils, Search, PackageOpen, HelpCircle, Leaf, Clock, Plus, Tag } from 'lucide-react';

const FanServices = () => {
  const { foodStalls, lostFound, reportLostFound, matchLostItem } = useApp();
  const [activeSubTab, setActiveSubTab] = useState('food'); // 'food' | 'lostfound'
  
  // Lost item form states
  const [lostItemName, setLostItemName] = useState('');
  const [lostCategory, setLostCategory] = useState('Valuables');
  const [lostDesc, setLostDesc] = useState('');
  const [lostContact, setLostContact] = useState('');
  const [lostLoc, setLostLoc] = useState('');
  
  // AI Matcher states
  const [searchDesc, setSearchDesc] = useState('');
  const [aiMatches, setAiMatches] = useState([]);
  const [isMatching, setIsMatching] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const handleLostSubmit = async (e) => {
    e.preventDefault();
    if (!lostItemName || !lostDesc) return;
    
    const newReport = {
      item: lostItemName,
      category: lostCategory,
      description: lostDesc,
      reporterType: 'fan',
      contact: lostContact,
      location: lostLoc,
      status: 'Unclaimed'
    };

    const success = await reportLostFound(newReport);
    if (success) {
      setSubmitSuccess(true);
      setLostItemName('');
      setLostDesc('');
      setLostContact('');
      setLostLoc('');
      setTimeout(() => setSubmitSuccess(false), 3000);
    }
  };

  const handleAIMatch = async () => {
    if (!searchDesc.trim()) return;
    setIsMatching(true);
    const results = await matchLostItem(searchDesc);
    setAiMatches(results);
    setIsMatching(false);
  };

  // Sort food stalls: fastest wait times first
  const sortedStalls = [...foodStalls].sort((a, b) => a.waitTime - b.waitTime);

  return (
    <div className="glass-panel rounded-2xl p-6 border border-slate-800 flex flex-col h-[520px] relative overflow-hidden">
      {/* Sub tabs */}
      <div className="flex border-b border-slate-800/80 mb-4 pb-1">
        <button
          onClick={() => setActiveSubTab('food')}
          className={`flex-1 pb-2 text-sm font-bold flex items-center justify-center gap-2 transition ${
            activeSubTab === 'food'
              ? 'text-[#00F2FE] border-b-2 border-[#00F2FE]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Utensils size={16} /> Food Stalls Wait Times
        </button>
        <button
          onClick={() => setActiveSubTab('lostfound')}
          className={`flex-1 pb-2 text-sm font-bold flex items-center justify-center gap-2 transition ${
            activeSubTab === 'lostfound'
              ? 'text-[#00F2FE] border-b-2 border-[#00F2FE]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <HelpCircle size={16} /> AI Lost & Found
        </button>
      </div>

      {/* Content wrapper */}
      <div className="flex-1 overflow-y-auto pr-1">
        
        {/* FOOD STALL TAB */}
        {activeSubTab === 'food' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-400">Estimated queues & eco-sustainability grading at Lusail food zones.</p>
            {sortedStalls.map(stall => (
              <div key={stall.id} className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-3.5 hover:border-[#00F2FE]/30 transition duration-300">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-sm text-slate-200">{stall.name}</h4>
                    <span className="text-[10px] text-slate-400 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-full inline-block mt-1">
                      {stall.category}
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 text-xs">
                    <span className={`flex items-center gap-1 font-bold ${stall.waitTime < 10 ? 'text-emerald-400' : stall.waitTime < 20 ? 'text-amber-400' : 'text-red-400'}`}>
                      <Clock size={13} /> {stall.waitTime} mins
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                      <Leaf size={11} /> {stall.sustainabilityScore}% Green
                    </span>
                  </div>
                </div>
                <div className="mt-2.5 border-t border-slate-800/60 pt-2 flex flex-wrap justify-between items-center text-[10px] text-slate-400 gap-2">
                  <div>
                    <span className="font-semibold text-slate-300">Popular: </span>
                    {stall.popular.join(', ')}
                  </div>
                  <div className="italic text-emerald-400/80">{stall.ecoFeature}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* LOST AND FOUND TAB */}
        {activeSubTab === 'lostfound' && (
          <div className="space-y-4">
            {/* Split layout: AI Matcher vs File Report */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Box 1: Search and AI Comparison */}
              <div className="bg-slate-900/30 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-xs text-slate-200 flex items-center gap-1.5 mb-1.5">
                    <Search size={14} className="text-[#00F2FE]" />
                    AI Instant Match Finder
                  </h4>
                  <p className="text-[10px] text-slate-400 mb-3">
                    Type a description of your lost item. Gemini will scan all volunteer-found logs to locate it.
                  </p>
                  <input
                    type="text"
                    value={searchDesc}
                    onChange={(e) => setSearchDesc(e.target.value)}
                    placeholder="e.g. black leather cardholder wallet"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-100 placeholder-slate-600 outline-none focus:border-[#00F2FE]/50 transition"
                  />
                </div>
                <button
                  onClick={handleAIMatch}
                  disabled={isMatching}
                  className="mt-3 w-full py-2.5 rounded-lg bg-gradient-to-r from-[#00F2FE] to-[#00C6FF] text-slate-950 font-bold hover:shadow-[0_0_12px_rgba(0,242,254,0.3)] transition text-xs flex items-center justify-center gap-1.5"
                >
                  {isMatching ? 'Searching Logs...' : 'Scan Found Database'}
                </button>
              </div>

              {/* Box 2: Report Lost Item */}
              <div className="bg-slate-900/30 border border-slate-800/80 rounded-xl p-4">
                <h4 className="font-bold text-xs text-slate-200 flex items-center gap-1.5 mb-1.5">
                  <Plus size={14} className="text-emerald-400" />
                  File a Lost Report
                </h4>
                <form onSubmit={handleLostSubmit} className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={lostItemName}
                      onChange={(e) => setLostItemName(e.target.value)}
                      placeholder="Item name (e.g. Keys)"
                      className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-[10px] text-slate-100 outline-none w-full"
                      required
                    />
                    <select
                      value={lostCategory}
                      onChange={(e) => setLostCategory(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-[10px] text-slate-300 outline-none w-full"
                    >
                      <option value="Valuables">Valuables</option>
                      <option value="Electronics">Electronics</option>
                      <option value="Memorabilia">Memorabilia</option>
                      <option value="Keys/Cards">Keys/Cards</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    value={lostLoc}
                    onChange={(e) => setLostLoc(e.target.value)}
                    placeholder="Location lost (e.g. Near Section B Gate)"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-[10px] text-slate-100 outline-none"
                  />
                  <input
                    type="text"
                    value={lostContact}
                    onChange={(e) => setLostContact(e.target.value)}
                    placeholder="Contact Email/Phone"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-[10px] text-slate-100 outline-none"
                  />
                  <textarea
                    value={lostDesc}
                    onChange={(e) => setLostDesc(e.target.value)}
                    placeholder="Describe item features (color, brand, case, etc.)..."
                    rows={1}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-[10px] text-slate-100 outline-none resize-none"
                    required
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold transition text-xs"
                  >
                    Submit Report
                  </button>
                  {submitSuccess && (
                    <p className="text-[10px] text-emerald-400 font-semibold text-center animate-fade-in">Report registered successfully!</p>
                  )}
                </form>
              </div>

            </div>

            {/* AI Results Block */}
            {aiMatches.length > 0 && (
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 animate-fade-in">
                <h4 className="text-xs font-bold text-[#00F2FE] mb-2 uppercase tracking-wide flex items-center gap-1.5">
                  <PackageOpen size={14} />
                  AI Matching Analysis
                </h4>
                <div className="space-y-2 max-h-[140px] overflow-y-auto">
                  {aiMatches.map((match, idx) => (
                    <div key={idx} className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80 text-[11px] flex justify-between gap-3">
                      <div className="space-y-1">
                        <p className="font-bold text-slate-200">{match.item}</p>
                        <p className="text-slate-400 text-[10px]">Location: {match.location}</p>
                        <p className="text-[#00F2FE] text-[10px] italic">Confidence rationale: {match.matchReason}</p>
                      </div>
                      <div className="text-right flex flex-col justify-center items-end">
                        <span className={`px-2 py-0.5 rounded-full font-extrabold text-[9px] ${match.matchConfidence > 75 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                          {match.matchConfidence}% Match
                        </span>
                        {match.matchConfidence > 0 && (
                          <span className="text-[9px] text-slate-500 mt-1 block">Visit Gate 1 office</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default FanServices;
