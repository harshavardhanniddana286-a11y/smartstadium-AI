import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env.js';
import { dbState } from '../db.js';

let genAI = null;
const geminiKey = env.GEMINI_API_KEY;

if (geminiKey && geminiKey !== 'YOUR_GEMINI_API_KEY') {
  try {
    genAI = new GoogleGenerativeAI(geminiKey);
    console.log('Gemini AI successfully initialized with API key.');
  } catch (err) {
    console.error('Failed to initialize Gemini AI SDK:', err);
  }
} else {
  console.log('Gemini API key missing or default. Running AI in simulated mode.');
}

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

export const chatWithAI = async (message, history, language) => {
  if (genAI) {
    try {
      const systemInstructions = buildSystemPrompt();
      const model = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        systemInstruction: systemInstructions
      });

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
      return result.response.text();
    } catch (error) {
      console.error('Gemini API call failed, falling back to smart simulation:', error);
      return runFallbackChatEngine(message, language);
    }
  } else {
    return runFallbackChatEngine(message, language);
  }
};

export const matchLostFoundWithAI = async (itemDescription) => {
  const prompt = `Here is a report of a lost item: "${itemDescription}".
Analyze the following found items database and find potential matches: ${JSON.stringify(dbState.lostAndFound.filter(i => i.status === 'Found' || i.status === 'Unclaimed'))}.
Format your response as a JSON array of matching items with a matchConfidence score (0-100) and matchReason. Return ONLY the valid JSON array without markdown blocks.`;

  if (genAI) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent(prompt);
      let text = result.response.text();
      // Clean potential markdown wrap
      text = text.replace(/```json/gi, '').replace(/```/gi, '').trim();
      return JSON.parse(text);
    } catch (e) {
      console.error('Gemini match failed, running regex fallback matcher:', e);
      return runFallbackMatcher(itemDescription);
    }
  } else {
    return runFallbackMatcher(itemDescription);
  }
};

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
    const northSec = dbState.crowdSections.find(s => s.id === 'sec-c');
    reply = `${alertPrefix}**Stadium Navigation Guide:**
- **General Route**: We recommend taking the **East Stand pathway** right now. The North Stand Fan Zone is currently experiencing heavy congestion (${northSec ? northSec.density : 95}% capacity).
- **Accessibility Route**: If you are traveling with physical/visual assistance, use the **Lower West Stand Route (Gate 4)**. It features zero-step access, ramps, tactile flooring, and audio beacons.
- **Evacuation/Safety**: In case of alert, follow the illuminated green exit signs toward Gates 4 and 6.`;
  } else if (msg.includes('crowd') || msg.includes('congest') || msg.includes('heatmap') || msg.includes('dense')) {
    const denseSect = dbState.crowdSections.find(s => s.density > 80) || { name: 'West Stand (Upper)', density: 85 };
    const familySect = dbState.crowdSections.find(s => s.id === 'sec-d') || { density: 40 };
    reply = `Stadium Crowd Update:
- **Congested Area**: The **${denseSect.name}** is highly congested at **${denseSect.density}% occupancy**. We advise delaying entry to this area or taking alternate lateral walkways.
- **Comfortable Zone**: The **South Stand (Family Zone)** is at just **${familySect.density}% capacity** and is perfect for relaxed moving.`;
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

  if (language && language !== 'English') {
    reply = `*[Translated to ${language}]*\n\n` + reply + `\n\n*(This translation is simulated. In production, the Gemini API translates all responses natively.)*`;
  }

  return reply;
}
