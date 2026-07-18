import React, { createContext, useState, useEffect, useContext, useCallback, useMemo } from 'react';

const AppContext = createContext();

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const ORGANIZER_API_KEY = import.meta.env.VITE_ORGANIZER_API_KEY || 'dev-admin-secret';

export const AppProvider = ({ children }) => {
  const [activeTab, setActiveTab] = useState('fan'); // 'fan' | 'organizer'
  const [crowdSections, setCrowdSections] = useState([]);
  const [foodStalls, setFoodStalls] = useState([]);
  const [lostFound, setLostFound] = useState([]);
  const [sustainability, setSustainability] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dataStatus, setDataStatus] = useState('live');
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('smartstadium-auth-token') || '');
  const [currentUser, setCurrentUser] = useState(() => {
    const savedUser = localStorage.getItem('smartstadium-current-user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [authError, setAuthError] = useState(null);

  // App Settings
  const [language, setLanguage] = useState('English');
  const [accessibilityMode, setAccessibilityMode] = useState({
    highContrast: false,
    largeText: false,
    audioGuidance: false
  });

  // Navigation State
  const [navRoute, setNavRoute] = useState({
    startGate: 'Gate 4',
    destination: 'sec-c',
    pathPoints: [],
    mode: 'safe' // 'safe' (avoid crowd) | 'fastest' | 'accessibility'
  });

  // Chat History State
  const [chatHistory, setChatHistory] = useState([
    { role: 'model', text: 'Hello! Welcome to FIFA World Cup 2026 SmartStadium AI. I can assist with translation, finding food stalls, lost & found items, navigating the stadium, and emergency pathways. How can I help you today?' }
  ]);

  useEffect(() => {
    if (authToken) {
      localStorage.setItem('smartstadium-auth-token', authToken);
    } else {
      localStorage.removeItem('smartstadium-auth-token');
    }
  }, [authToken]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('smartstadium-current-user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('smartstadium-current-user');
    }
  }, [currentUser]);

  const buildAuthHeaders = useCallback((includeBody = false) => {
    const headers = includeBody ? { 'Content-Type': 'application/json' } : {};
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    return headers;
  }, [authToken]);

  const requestJson = useCallback(async (url, options = {}) => {
    const response = await fetch(url, options);
    const contentType = response.headers.get('content-type') || '';

    if (!response.ok) {
      const errorBody = contentType.includes('application/json')
        ? await response.json()
        : await response.text();

      throw new Error(typeof errorBody === 'string' ? errorBody : errorBody?.error || 'Request failed');
    }

    return contentType.includes('application/json') ? response.json() : response.text();
  }, []);

  // Initial Fetch Data
  const fetchData = useCallback(async (force = false) => {
    // Optimization: Skip fetching when document is not visible/active
    if (!force && document.visibilityState !== 'visible') {
      return;
    }

    try {
      if (force) setLoading(true);

      const [crowdResult, foodResult, lfResult, sustainResult, alertsResult] = await Promise.allSettled([
        requestJson(`${API_BASE}/stadium/crowd`),
        requestJson(`${API_BASE}/stadium/food-stalls`),
        requestJson(`${API_BASE}/stadium/lost-found`),
        requestJson(`${API_BASE}/stadium/sustainability`),
        requestJson(`${API_BASE}/stadium/alerts`)
      ]);

      const hasAnyFailure = crowdResult.status === 'rejected' || foodResult.status === 'rejected' || lfResult.status === 'rejected' || sustainResult.status === 'rejected' || alertsResult.status === 'rejected';

      if (crowdResult.status === 'fulfilled') setCrowdSections(crowdResult.value);
      if (foodResult.status === 'fulfilled') setFoodStalls(foodResult.value);
      if (lfResult.status === 'fulfilled') setLostFound(lfResult.value);
      if (sustainResult.status === 'fulfilled') setSustainability(sustainResult.value);
      if (alertsResult.status === 'fulfilled') setAlerts(alertsResult.value);

      if (hasAnyFailure) {
        setDataStatus('degraded');
        setError('Live backend is temporarily unavailable. Showing the latest known data.');
      } else {
        setDataStatus('live');
        setError(null);
      }
    } catch (err) {
      console.error('API Error during live refresh:', err);
      setDataStatus('degraded');
      setError('Live backend is temporarily unavailable. Showing the latest known data.');
    } finally {
      setLoading(false);
    }
  }, [requestJson]);

  useEffect(() => {
    fetchData(true);
    // Poll updates every 6 seconds to simulate real-time sensors
    const interval = setInterval(() => fetchData(false), 6000);

    // Fetch immediately when tab becomes visible again
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchData(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const login = useCallback(async (email, password) => {
    try {
      const data = await requestJson(`${API_BASE.replace('/api', '')}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      setAuthToken(data.token);
      setCurrentUser(data.user);
      setAuthError(null);
      return true;
    } catch (e) {
      setAuthError(e.message || 'Backend authentication unavailable');
      return false;
    }
  }, [requestJson]);

  const register = useCallback(async (payload) => {
    try {
      const data = await requestJson(`${API_BASE.replace('/api', '')}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      setAuthToken(data.token);
      setCurrentUser(data.user);
      setAuthError(null);
      return true;
    } catch (e) {
      setAuthError(e.message || 'Backend authentication unavailable');
      return false;
    }
  }, [requestJson]);

  const logout = useCallback(() => {
    setAuthToken('');
    setCurrentUser(null);
    setAuthError(null);
  }, []);

  // Post new lost item
  const reportLostFound = useCallback(async (item) => {
    try {
      await requestJson(`${API_BASE}/stadium/lost-found`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item)
      });
      await fetchData(true);
      return true;
    } catch (e) {
      console.warn('Backend offline, saving locally to mock db');
    }
    // Fallback save local
    const newItem = {
      id: `lf-${Date.now()}`,
      ...item,
      timestamp: new Date().toISOString()
    };
    setLostFound(prev => [newItem, ...prev]);
    return true;
  }, [fetchData, requestJson]);

  // Match lost item using AI
  const matchLostItem = useCallback(async (description) => {
    try {
      return await requestJson(`${API_BASE}/ai/lost-found/match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemDescription: description })
      });
    } catch (e) {
      console.warn('Backend matching offline, running local mock matcher');
    }
    return runLocalMockMatcher(description);
  }, [requestJson]);

  // Broadcast Organizer Emergency Alert - Authorized
  const broadcastAlert = useCallback(async (message, severity) => {
    try {
      await requestJson(`${API_BASE}/stadium/alerts/broadcast`, {
        method: 'POST',
        headers: buildAuthHeaders(true),
        body: JSON.stringify({ message, severity })
      });
      await fetchData(true);
      return true;
    } catch (e) {
      console.warn('Backend offline, broadcasting locally');
    }
    const newAlert = {
      id: `alert-${Date.now()}`,
      message,
      severity,
      active: true,
      timestamp: new Date().toISOString()
    };
    setAlerts(prev => [newAlert, ...prev]);
    return true;
  }, [buildAuthHeaders, fetchData, requestJson]);

  // Clear Organizer alerts - Authorized
  const clearAlerts = useCallback(async () => {
    try {
      await requestJson(`${API_BASE}/stadium/alerts/clear`, {
        method: 'POST',
        headers: buildAuthHeaders(false)
      });
      await fetchData(true);
    } catch (e) {
      setAlerts([]);
    }
  }, [buildAuthHeaders, fetchData, requestJson]);

  // Update Section Occupancy from Organizer panel - Authorized
  const updateSectionOccupancy = useCallback(async (id, current) => {
    try {
      await requestJson(`${API_BASE}/stadium/crowd/update`, {
        method: 'POST',
        headers: buildAuthHeaders(true),
        body: JSON.stringify({ id, current })
      });
      await fetchData(false);
      return true;
    } catch (e) {
      // Local fallback
      setCrowdSections(prev => prev.map(s => {
        if (s.id === id) {
          const density = Math.round((current / s.capacity) * 100);
          return {
            ...s,
            current,
            density,
            status: density > 90 ? 'Congested' : density > 75 ? 'Dense' : 'Normal'
          };
        }
        return s;
      }));
    }
    return true;
  }, [buildAuthHeaders, fetchData, requestJson]);

  // Post AI Chat Query
  const sendChatMessage = useCallback(async (msgText) => {
    const userMsg = { role: 'user', text: msgText };
    setChatHistory(prev => [...prev, userMsg]);

    try {
      const data = await requestJson(`${API_BASE}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msgText,
          history: chatHistory.slice(-6), // Send last 6 messages
          language: language
        })
      });

      setChatHistory(prev => [...prev, { role: 'model', text: data.reply }]);
      return data.reply;
    } catch (e) {
      console.warn('AI Chat server error, using client simulation');
    }

    // Local fallback chat simulation
    const replyText = runLocalMockChatEngine(msgText, language, crowdSections, foodStalls, alerts, lostFound, sustainability);
    setChatHistory(prev => [...prev, { role: 'model', text: replyText }]);
    return replyText;
  }, [alerts, chatHistory, crowdSections, foodStalls, language, lostFound, requestJson, sustainability]);

  const providerValue = useMemo(() => ({
    activeTab,
    setActiveTab,
    crowdSections,
    foodStalls,
    lostFound,
    sustainability,
    alerts,
    loading,
    error,
    dataStatus,
    language,
    setLanguage,
    accessibilityMode,
    setAccessibilityMode,
    navRoute,
    setNavRoute,
    chatHistory,
    setChatHistory,
    authToken,
    currentUser,
    authError,
    login,
    register,
    logout,
    reportLostFound,
    matchLostItem,
    broadcastAlert,
    clearAlerts,
    updateSectionOccupancy,
    sendChatMessage,
    refreshData: fetchData
  }), [activeTab, alerts, authError, authToken, broadcastAlert, chatHistory, clearAlerts, crowdSections, currentUser, dataStatus, error, fetchData, foodStalls, language, loading, login, logout, lostFound, matchLostItem, navRoute, accessibilityMode, register, reportLostFound, sendChatMessage, setActiveTab, setAccessibilityMode, setChatHistory, setLanguage, setNavRoute, sustainability, updateSectionOccupancy]);

  return (
    <AppContext.Provider value={providerValue}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);

// ==========================================
// MOCK DATA GENERATORS (Client-Side Fallbacks)
// ==========================================

function getMockCrowd() {
  return [
    { id: 'sec-a', name: 'West Stand (Upper)', capacity: 15000, current: 12750, density: 85, status: 'Dense', coordinates: { x: 30, y: 35 }, type: 'Regular' },
    { id: 'sec-b', name: 'West Stand (Lower)', capacity: 12000, current: 6000, density: 50, status: 'Normal', coordinates: { x: 30, y: 65 }, type: 'Accessibility Friendly' },
    { id: 'sec-c', name: 'North Stand (Fan Zone)', capacity: 18000, current: 17100, density: 95, status: 'Congested', coordinates: { x: 50, y: 20 }, type: 'Regular' },
    { id: 'sec-d', name: 'South Stand (Family Zone)', capacity: 18000, current: 7200, density: 40, status: 'Normal', coordinates: { x: 50, y: 80 }, type: 'Accessibility Friendly' },
    { id: 'sec-e', name: 'East Stand (Upper)', capacity: 15000, current: 10500, density: 70, status: 'Normal', coordinates: { x: 70, y: 35 }, type: 'Regular' },
    { id: 'sec-f', name: 'East Stand (Lower)', capacity: 12000, current: 7200, density: 60, status: 'Normal', coordinates: { x: 70, y: 65 }, type: 'Regular' }
  ];
}

function getMockFood() {
  return [
    { id: 'stall-1', name: 'El Tornado Tacos', category: 'Mexican', waitTime: 15, popular: ['Birria Tacos', 'Churros'], sustainabilityScore: 92, status: 'Active', ecoFeature: 'Biodegradable packaging & zero food waste composting' },
    { id: 'stall-2', name: 'Bratwurst Arena', category: 'German', waitTime: 8, popular: ['Bratwurst Hotdog', 'Craft Beer'], sustainabilityScore: 78, status: 'Active', ecoFeature: 'Composting program for organic waste' },
    { id: 'stall-3', name: 'Al-Daayen Shawarma', category: 'Middle Eastern', waitTime: 22, popular: ['Chicken Shawarma', 'Falafel Wrap'], sustainabilityScore: 85, status: 'Active', ecoFeature: '100% locally sourced organic ingredients' },
    { id: 'stall-4', name: 'Green Goal Bowls', category: 'Vegan', waitTime: 5, popular: ['Açai Bowl', 'Quinoa Protein Bowl'], sustainabilityScore: 98, status: 'Active', ecoFeature: '100% plant-based, strictly plastic-free packaging' }
  ];
}

function getMockLostFound() {
  return [
    { id: 'lf-1', item: 'Black leather wallet', category: 'Valuables', description: 'Has cards and ID under the name Harsh. Lost around Section B.', reporterType: 'fan', contact: 'harsh@example.com', location: 'Section B Stand', status: 'Unclaimed', timestamp: new Date(Date.now() - 3600000).toISOString() },
    { id: 'lf-2', item: 'Signed FIFA World Cup 2026 Match Ball', category: 'Memorabilia', description: 'Official ball signed by Lionel Messi. Left behind on a seat in Section C.', reporterType: 'fan', contact: 'fan123@example.com', location: 'Section C Row 14', status: 'Unclaimed', timestamp: new Date(Date.now() - 7200000).toISOString() },
    { id: 'lf-3', item: 'iPhone 15 Pro Max', category: 'Electronics', description: 'Blue Titanium casing with a transparent cover. Lock screen shows World Cup calendar.', reporterType: 'volunteer', contact: 'volunteer_team@stadium.org', location: 'Food Court Area', status: 'Found', timestamp: new Date(Date.now() - 1800000).toISOString() }
  ];
}

function getMockSustainability() {
  return {
    energyUsage: 850,
    solarContribution: 38,
    waterSaved: 28000,
    wasteComposted: 450,
    wasteRecycled: 320,
    wasteLandfill: 80,
    smartGridEfficiency: 94
  };
}

function getMockAlerts() {
  return [
    { id: 'alert-1', message: 'Heavy fan arrival at Gate 2. Please use Gate 4 or Gate 6 for faster access.', severity: 'info', active: true, timestamp: new Date().toISOString() }
  ];
}

function runLocalMockMatcher(description) {
  const desc = description.toLowerCase();
  const foundItems = getMockLostFound().filter(i => i.status === 'Found' || i.status === 'Unclaimed');
  
  const matches = foundItems.map(item => {
    let confidence = 0;
    let reason = 'No clear match';
    const itemTitle = item.item.toLowerCase();
    const itemDesc = item.description.toLowerCase();

    if (desc.includes('iphone') || desc.includes('phone') || desc.includes('mobile')) {
      if (itemTitle.includes('iphone') || itemDesc.includes('iphone') || itemTitle.includes('electronics')) {
        confidence = 85;
        reason = 'Matches mobile device category';
      }
    } else if (desc.includes('wallet') || desc.includes('card') || desc.includes('cash')) {
      if (itemTitle.includes('wallet') || itemDesc.includes('wallet')) {
        confidence = 90;
        reason = 'Matches wallet keywords';
      }
    } else if (desc.includes('ball') || desc.includes('football') || desc.includes('soccer')) {
      if (itemTitle.includes('ball') || itemDesc.includes('ball')) {
        confidence = 95;
        reason = 'Matches FIFA souvenir ball';
      }
    }
    return {
      id: item.id,
      item: item.item,
      location: item.location,
      status: item.status,
      matchConfidence: confidence,
      matchReason: reason
    };
  }).filter(m => m.matchConfidence > 0);

  return matches.length > 0 ? matches : [{ item: 'No exact match found in database yet', matchConfidence: 0, matchReason: 'Our volunteers are searching the stadium.' }];
}

function runLocalMockChatEngine(message, language, crowd, food, alerts, lostItems, sustainability) {
  const msg = message.toLowerCase();
  const alertStr = alerts.filter(a => a.active).map(a => `⚠️ ${a.message}`).join('\n');
  const alertPrefix = alertStr ? `CURRENT STADIUM ALERT:\n${alertStr}\n\n` : '';

  let reply = '';
  
  if (msg.includes('navigate') || msg.includes('route') || msg.includes('map') || msg.includes('get to')) {
    reply = `${alertPrefix}**Stadium Navigation Guide:**
- **General Route**: We recommend taking the **East Stand pathway** right now. The North Stand Fan Zone is currently experiencing heavy congestion (${crowd.find(s => s.id === 'sec-c')?.density || 95}% capacity).
- **Accessibility Route**: If you are traveling with physical/visual assistance, use the **Lower West Stand Route (Gate 4)**. It features zero-step access, ramps, tactile flooring, and audio beacons.
- **Evacuation/Safety**: In case of alert, follow the illuminated green exit signs toward Gates 4 and 6.`;
  } else if (msg.includes('crowd') || msg.includes('congest') || msg.includes('heatmap') || msg.includes('dense')) {
    const denseSect = crowd.find(s => s.density > 80) || { name: 'North Stand', density: 95 };
    reply = `Stadium Crowd Update:
- **Congested Area**: The **${denseSect.name}** is highly congested at **${denseSect.density}% occupancy**. We advise delaying entry to this area or taking alternate lateral walkways.
- **Comfortable Zone**: The **South Stand (Family Zone)** is at just **${crowd.find(s => s.id === 'sec-d')?.density || 40}% capacity** and is perfect for relaxed moving.`;
  } else if (msg.includes('food') || msg.includes('eat') || msg.includes('hungry') || msg.includes('stall') || msg.includes('wait')) {
    const minWaitStall = food.reduce((min, p) => p.waitTime < min.waitTime ? p : min, food[0] || { name: 'Green Goal Bowls', waitTime: 5 });
    reply = `Food & Dining Insights:
- **Fastest Option**: **${minWaitStall.name}** has only a **${minWaitStall.waitTime}-minute wait time**.
- **Most Eco-Friendly**: **Green Goal Bowls** has a **98% Green Sustainability Score**! They serve delicious plant-based food and use zero single-use plastics.
- **Popular Treat**: **Al-Daayen Shawarma** (Chicken Shawarma, 22m wait).`;
  } else if (msg.includes('lost') || msg.includes('found') || msg.includes('wallet') || msg.includes('ball') || msg.includes('phone')) {
    reply = `Lost & Found Assistant:
I can help search our database. I see a couple of items registered recently:
1. A **Black leather wallet** reported near the West Stand (Unclaimed).
2. A **Signed FIFA World Cup 2026 Match Ball** (Unclaimed).
3. An **iPhone 15 Pro Max** found by a volunteer at the Food Court (Claimable at Gate 1 office).

If you lost something else, type "Lost: [Item description]" and I will file it and alert volunteers!`;
  } else if (msg.includes('sustain') || msg.includes('solar') || msg.includes('energy') || msg.includes('waste')) {
    reply = `🏟️ **Sustainability Stats (Lusail Stadium 2026)**:
- **Clean Energy**: **${sustainability?.solarContribution || 38}%** of the stadium's real-time electricity is generated by our rooftop solar array.
- **Water Saved**: **${(sustainability?.waterSaved || 28000).toLocaleString()} Liters** of gray water recycled today for cooling and lawns.
- **Waste Recycling**: **${sustainability?.wasteComposted || 450}kg** composted, **${sustainability?.wasteRecycled || 320}kg** recycled. Only **${sustainability?.wasteLandfill || 80}kg** landfill waste (Eco Score: 89%).`;
  } else {
    reply = `Welcome to **SmartStadium AI**! 🏆

How can I help you today?
- Ask me for **stadium navigation** or **accessibility routes**.
- Check **live crowd congestion** sections.
- Get **food stall wait times** and green scores.
- Register or search for **lost items**.
- Check stadium **sustainability metrics** and active operations logs.

*Note: You are currently chatting with SmartStadium AI. Support is available in over 50 languages. Please let me know if you would like me to translate.*`;
  }

  if (language && language !== 'English') {
    reply = `*[Translated to ${language}]*\n\n` + reply + `\n\n*(This translation is simulated. In production, the Gemini API translates all responses natively.)*`;
  }

  return reply;
}
