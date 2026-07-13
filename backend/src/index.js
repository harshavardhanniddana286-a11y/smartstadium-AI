import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Initialize Gemini API
const geminiKey = process.env.GEMINI_API_KEY;
let genAI = null;
if (geminiKey && geminiKey !== 'YOUR_GEMINI_API_KEY') {
  genAI = new GoogleGenerativeAI(geminiKey);
  console.log('Gemini AI successfully initialized with API key.');
} else {
  console.log('Gemini API key missing or default. Running AI in simulated mode.');
}

// ==========================================
// IN-MEMORY STADIUM DATABASE STATE (Simulates Firestore)
// ==========================================
let dbState = {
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

// ==========================================
// REST ENDPOINTS
// ==========================================

// Crowd Data
app.get('/api/stadium/crowd', (req, res) => {
  res.json(dbState.crowdSections);
});

// Update crowd density (simulated sensor data / organizer modification)
app.post('/api/stadium/crowd/update', (req, res) => {
  const { id, current } = req.body;
  const section = dbState.crowdSections.find(s => s.id === id);
  if (section) {
    section.current = current;
    section.density = Math.round((current / section.capacity) * 100);
    if (section.density > 90) section.status = 'Congested';
    else if (section.density > 75) section.status = 'Dense';
    else section.status = 'Normal';
    res.json({ success: true, section });
  } else {
    res.status(404).json({ error: 'Section not found' });
  }
});

// Food Stalls
app.get('/api/stadium/food-stalls', (req, res) => {
  res.json(dbState.foodStalls);
});

// Lost & Found
app.get('/api/stadium/lost-found', (req, res) => {
  res.json(dbState.lostAndFound);
});

app.post('/api/stadium/lost-found', (req, res) => {
  const { item, category, description, reporterType, contact, location, status } = req.body;
  if (!item || !category || !description) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const newItem = {
    id: `lf-${Date.now()}`,
    item,
    category,
    description,
    reporterType: reporterType || 'fan',
    contact: contact || 'unknown',
    location: location || 'Stadium Perimeter',
    status: status || 'Unclaimed',
    timestamp: new Date().toISOString()
  };
  dbState.lostAndFound.push(newItem);
  res.status(201).json({ success: true, item: newItem });
});

// Sustainability metrics
app.get('/api/stadium/sustainability', (req, res) => {
  res.json(dbState.sustainability);
});

// Emergency Alerts
app.get('/api/stadium/alerts', (req, res) => {
  res.json(dbState.alerts.filter(a => a.active));
});

app.post('/api/stadium/alerts/broadcast', (req, res) => {
  const { message, severity } = req.body;
  if (!message || !severity) {
    return res.status(400).json({ error: 'Message and severity are required' });
  }
  const newAlert = {
    id: `alert-${Date.now()}`,
    message,
    severity, // 'info', 'warning', 'danger'
    active: true,
    timestamp: new Date().toISOString()
  };
  dbState.alerts.push(newAlert);
  res.status(201).json({ success: true, alert: newAlert });
});

// Evacuate / Clear alerts
app.post('/api/stadium/alerts/clear', (req, res) => {
  dbState.alerts = dbState.alerts.map(a => ({ ...a, active: false }));
  res.json({ success: true, message: 'All active emergency alerts cleared.' });
});

// ==========================================
// AI / GEMINI CHAT INTEGRATION
// ==========================================

const buildSystemPrompt = () => {
  return `You are SmartStadium AI, the official intelligent assistant for the FIFA World Cup 2026. 
You support tournament fans, volunteers, and stadium operations staff.
You have real-time access to the stadium database. Here is the current stadium state:
- Crowd Density Sections: ${JSON.stringify(dbState.crowdSections)}
- Food Stalls (Wait Times & Sustainability): ${JSON.stringify(dbState.foodStalls)}
- Active Emergency Alerts: ${JSON.stringify(dbState.alerts.filter(a => a.active))}
- Lost & Found Database: ${JSON.stringify(dbState.lostAndFound)}
- Sustainability Metrics: ${JSON.stringify(dbState.sustainability)}

Use the following guidelines:
1. Provide stadium navigation directions, recommending SAFER or less congested routes when crowd density is high.
2. Recommend accessibility-friendly routes for physically challenged fans (recommend West Stand Lower or South Stand).
3. Recommend food stalls based on shorter wait times, popular items, or their high eco-friendly green score.
4. Assist with Lost & Found matching. If a user lost an item, check if something similar is listed in the Found logs.
5. Answer questions in the user's input language. Be warm, enthusiastic, concise, and helpful (support over 50 languages!).
6. If an active emergency alert exists, prioritize informing the user immediately and direct them to safe evacuation pathways.
7. Keep responses concise, screen-reader friendly, and formatted in markdown.`;
};

app.post('/api/ai/chat', async (req, res) => {
  const { message, history, language } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const systemInstructions = buildSystemPrompt();

  if (genAI) {
    try {
      // Use Gemini API SDK (v2.5 Flash / v1.5 Flash compatible model)
      const modelName = 'gemini-1.5-flash'; 
      const model = genAI.getGenerativeModel({ 
        model: modelName,
        systemInstruction: systemInstructions
      });

      // Construct history matching the SDK's schema
      const chat = model.startChat({
        history: (history || []).map(h => ({
          role: h.role === 'user' ? 'user' : 'model',
          parts: [{ text: h.text }]
        })),
        generationConfig: {
          maxOutputTokens: 800,
          temperature: 0.7,
        }
      });

      const promptText = language ? `[User prefers response in: ${language}] ${message}` : message;
      const result = await chat.sendMessage(promptText);
      const responseText = result.response.text();

      res.json({ reply: responseText });
    } catch (error) {
      console.error('Gemini API call failed, falling back to smart simulation:', error);
      const fallbackReply = runFallbackChatEngine(message, language);
      res.json({ reply: fallbackReply });
    }
  } else {
    // Return high-quality, simulated responses mapping to the database state
    const fallbackReply = runFallbackChatEngine(message, language);
    res.json({ reply: fallbackReply });
  }
});

// Lost and Found matching endpoint
app.post('/api/ai/lost-found/match', async (req, res) => {
  const { itemDescription } = req.body;
  if (!itemDescription) {
    return res.status(400).json({ error: 'Item description is required' });
  }

  const prompt = `Here is a report of a lost item: "${itemDescription}".
Analyze the following found items database and find potential matches: ${JSON.stringify(dbState.lostAndFound.filter(i => i.status === 'Found'))}.
Format your response as a JSON array of matching items with a matchConfidence score (0-100) and matchReason. Return ONLY the valid JSON array without markdown blocks.`;

  if (genAI) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent(prompt);
      let text = result.response.text();
      // Clean potential markdown wrap
      text = text.replace(/```json/gi, '').replace(/```/gi, '').trim();
      const matches = JSON.parse(text);
      res.json(matches);
    } catch (e) {
      console.error('Gemini match failed, running regex fallback matcher:', e);
      res.json(runFallbackMatcher(itemDescription));
    }
  } else {
    res.json(runFallbackMatcher(itemDescription));
  }
});

// Helper for regex lost-found matching
function runFallbackMatcher(description) {
  const desc = description.toLowerCase();
  const matches = dbState.lostAndFound
    .filter(i => i.status === 'Found' || i.status === 'Unclaimed')
    .map(item => {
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
    })
    .filter(m => m.matchConfidence > 0);

  return matches.length > 0 ? matches : [{ item: 'No exact match found in database yet', matchConfidence: 0, matchReason: 'Our volunteers are searching the stadium.' }];
}

// Fallback chat responder based on query matching
function runFallbackChatEngine(message, language = 'English') {
  const msg = message.toLowerCase();
  const alertStr = dbState.alerts.filter(a => a.active).map(a => `⚠️ ${a.message}`).join('\n');
  const alertPrefix = alertStr ? `CURRENT STADIUM ALERT:\n${alertStr}\n\n` : '';

  let reply = '';
  
  if (msg.includes('navigate') || msg.includes('route') || msg.includes('map') || msg.includes('get to')) {
    reply = `${alertPrefix}**Stadium Navigation Guide:**
- **General Route**: We recommend taking the **East Stand pathway** right now. The North Stand Fan Zone is currently experiencing heavy congestion (${dbState.crowdSections.find(s => s.id === 'sec-c').density}% capacity).
- **Accessibility Route**: If you are traveling with physical/visual assistance, use the **Lower West Stand Route (Gate 4)**. It features zero-step access, ramps, tactile flooring, and audio beacons.
- **Evacuation/Safety**: In case of alert, follow the illuminated green exit signs toward Gates 4 and 6.`;
  } else if (msg.includes('crowd') || msg.includes('congest') || msg.includes('heatmap') || msg.includes('dense')) {
    const denseSect = dbState.crowdSections.find(s => s.density > 80);
    reply = `Stadium Crowd Update:
- **Congested Area**: The **${denseSect.name}** is highly congested at **${denseSect.density}% occupancy**. We advise delaying entry to this area or taking alternate lateral walkways.
- **Comfortable Zone**: The **South Stand (Family Zone)** is at just **${dbState.crowdSections.find(s => s.id === 'sec-d').density}% capacity** and is perfect for relaxed moving.`;
  } else if (msg.includes('food') || msg.includes('eat') || msg.includes('hungry') || msg.includes('stall') || msg.includes('wait')) {
    const minWaitStall = dbState.foodStalls.reduce((min, p) => p.waitTime < min.waitTime ? p : min, dbState.foodStalls[0]);
    reply = `Food & Dining Insights:
- **Fastest Option**: **${minWaitStall.name}** (${minWaitStall.category}) has only a **${minWaitStall.waitTime}-minute wait time**.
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
- **Clean Energy**: **${dbState.sustainability.solarContribution}%** of the stadium's real-time electricity is generated by our rooftop solar array.
- **Water Saved**: **${dbState.sustainability.waterSaved.toLocaleString()} Liters** of gray water recycled today for cooling and lawns.
- **Waste Recycling**: **${dbState.sustainability.wasteComposted}kg** composted, **${dbState.sustainability.wasteRecycled}kg** recycled. Only **${dbState.sustainability.wasteLandfill}kg** landfill waste (Eco Score: 89%).`;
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

  // Very basic language modifier simulation
  if (language && language !== 'English') {
    reply = `*[Translated to ${language}]*\n\n` + reply + `\n\n*(This translation is simulated. In production, the Gemini API translates all responses natively.)*`;
  }

  return reply;
}

// Start Server
app.listen(PORT, () => {
  console.log(`SmartStadium AI backend listening on port ${PORT}`);
});
