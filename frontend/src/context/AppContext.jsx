import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { runLocalMockChatEngine, runLocalMockMatcher } from './mockData.js';
import { AppContext } from './context.js';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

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
  const [facilityRoute, setFacilityRoute] = useState(null);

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

    const interval = setInterval(() => fetchData(false), 6000);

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
  }, [fetchData]);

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
    } catch (error) {
      setAuthError(error.message || 'Backend authentication unavailable');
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
    } catch (error) {
      setAuthError(error.message || 'Backend authentication unavailable');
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
    } catch (error) {
      console.warn('Backend offline, saving locally to mock db', error);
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
    } catch (error) {
      console.warn('Backend matching offline, running local mock matcher', error);
    }
    return runLocalMockMatcher(description);
  }, [requestJson]);

  const recommendSeats = useCallback(async (preferences) => {
    const response = await requestJson(`${API_BASE}/ai/seat-recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(preferences)
    });
    return response;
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
    } catch (error) {
      console.warn('Backend offline, broadcasting locally', error);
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
    } catch (error) {
      console.warn('Unable to clear alerts via backend, clearing locally', error);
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
    } catch (error) {
      console.warn('Backend occupancy update failed, applying local fallback', error);
      setCrowdSections(prev => prev.map(section => {
        if (section.id === id) {
          const density = Math.round((current / section.capacity) * 100);
          return {
            ...section,
            current,
            density,
            status: density > 90 ? 'Congested' : density > 75 ? 'Dense' : 'Normal'
          };
        }
        return section;
      }));
    }
    return true;
  }, [buildAuthHeaders, fetchData, requestJson]);

  // Post AI Chat Query
  const sendChatMessage = useCallback(async (msgText) => {
    const userMsg = { role: 'user', text: msgText };
    setChatHistory(prev => [...prev, userMsg]);

    const recentHistory = chatHistory.slice(-6);

    try {
      const data = await requestJson(`${API_BASE}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msgText,
          history: recentHistory,
          language
        })
      });

      setChatHistory(prev => [...prev, { role: 'model', text: data.reply }]);
      return data.reply;
    } catch (error) {
      console.warn('AI Chat server error, using client simulation', error);
    }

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
    facilityRoute,
    setFacilityRoute,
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
    recommendSeats,
    broadcastAlert,
    clearAlerts,
    updateSectionOccupancy,
    sendChatMessage,
    refreshData: fetchData
  }), [activeTab, alerts, authError, authToken, broadcastAlert, chatHistory, clearAlerts, crowdSections, currentUser, dataStatus, error, facilityRoute, fetchData, foodStalls, language, loading, login, logout, lostFound, matchLostItem, navRoute, recommendSeats, accessibilityMode, register, reportLostFound, sendChatMessage, setActiveTab, setAccessibilityMode, setChatHistory, setLanguage, setNavRoute, sustainability, updateSectionOccupancy]);

  return (
    <AppContext.Provider value={providerValue}>
      {children}
    </AppContext.Provider>
  );
};

