// ==========================================
// IN-MEMORY STADIUM DATABASE STATE (Simulates Firestore)
// ==========================================
export const dbState = {
  users: [],
  crowdSections: [
    { id: 'sec-a', name: 'West Stand (Upper)', capacity: 15000, current: 12750, density: 85, status: 'Dense', coordinates: { x: 30, y: 35 }, type: 'Regular' },
    { id: 'sec-b', name: 'West Stand (Lower)', capacity: 12000, current: 6000, density: 50, status: 'Normal', coordinates: { x: 30, y: 65 }, type: 'Accessibility Friendly' },
    { id: 'sec-c', name: 'North Stand (Fan Zone)', capacity: 18000, current: 17100, density: 95, status: 'Congested', coordinates: { x: 50, y: 20 }, type: 'Regular' },
    { id: 'sec-d', name: 'South Stand (Family Zone)', capacity: 18000, current: 7200, density: 40, status: 'Normal', coordinates: { x: 50, y: 80 }, type: 'Accessibility Friendly' },
    { id: 'sec-e', name: 'East Stand (Upper)', capacity: 15000, current: 10500, density: 70, status: 'Normal', coordinates: { x: 70, y: 35 }, type: 'Regular' },
    { id: 'sec-f', name: 'East Stand (Lower)', capacity: 12000, current: 7200, density: 60, status: 'Normal', coordinates: { x: 70, y: 65 }, type: 'Regular' }
  ],
  foodStalls: [
    { id: 'stall-1', name: 'El Tornado Tacos', category: 'Mexican', waitTime: 15, popular: ['Birria Tacos', 'Churros'], sustainabilityScore: 92, status: 'Active', ecoFeature: 'Biodegradable packaging & zero food waste composting' },
    { id: 'stall-2', name: 'Bratwurst Arena', category: 'German', waitTime: 8, popular: ['Bratwurst Hotdog', 'Craft Beer'], sustainabilityScore: 78, status: 'Active', ecoFeature: 'Composting program for organic waste' },
    { id: 'stall-3', name: 'Al-Daayen Shawarma', category: 'Middle Eastern', waitTime: 22, popular: ['Chicken Shawarma', 'Falafel Wrap'], sustainabilityScore: 85, status: 'Active', ecoFeature: '100% locally sourced organic ingredients' },
    { id: 'stall-4', name: 'Green Goal Bowls', category: 'Vegan', waitTime: 5, popular: ['Açai Bowl', 'Quinoa Protein Bowl'], sustainabilityScore: 98, status: 'Active', ecoFeature: '100% plant-based, strictly plastic-free packaging' }
  ],
  lostAndFound: [
    { id: 'lf-1', item: 'Black leather wallet', category: 'Valuables', description: 'Has cards and ID under the name Harsh. Lost around Section B.', reporterType: 'fan', contact: 'harsh@example.com', location: 'Section B Stand', status: 'Unclaimed', timestamp: new Date(Date.now() - 3600000).toISOString() },
    { id: 'lf-2', item: 'Signed FIFA World Cup 2026 Match Ball', category: 'Memorabilia', description: 'Official ball signed by Lionel Messi. Left behind on a seat in Section C.', reporterType: 'fan', contact: 'fan123@example.com', location: 'Section C Row 14', status: 'Unclaimed', timestamp: new Date(Date.now() - 7200000).toISOString() },
    { id: 'lf-3', item: 'iPhone 15 Pro Max', category: 'Electronics', description: 'Blue Titanium casing with a transparent cover. Lock screen shows World Cup calendar.', reporterType: 'volunteer', contact: 'volunteer_team@stadium.org', location: 'Food Court Area', status: 'Found', timestamp: new Date(Date.now() - 1800000).toISOString() }
  ],
  sustainability: {
    energyUsage: 850, // kW/h
    solarContribution: 38, // %
    waterSaved: 28000, // Liters
    wasteComposted: 450, // kg
    wasteRecycled: 320, // kg
    wasteLandfill: 80, // kg
    smartGridEfficiency: 94 // %
  },
  alerts: [
    { id: 'alert-1', message: 'Heavy fan arrival at Gate 2. Please use Gate 4 or Gate 6 for faster access.', severity: 'info', active: true, timestamp: new Date().toISOString() }
  ]
};
