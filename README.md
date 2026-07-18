# SmartStadium AI 🏆 (FIFA World Cup 2026™)

SmartStadium AI is a state-of-the-art Generative AI web application designed to support fans, volunteers, and tournament organizers of the **FIFA World Cup 2026**. 

Using a futuristic dark neon UI with premium glassmorphic accents, the system leverages the **Gemini AI API** to automate stadium navigation, crowd congestion routing, multilingual voice assistance (50+ languages), accessibility help, lost-and-found matching, food zone wait times, and organizer operations broadcasts.

---

## 🏗️ Project Architecture & Components

The application is structured as a full-stack monorepo:
1. **Frontend (`/frontend`)**: A React + Vite SPA built using **Tailwind CSS v3**, **Lucide Icons**, and custom SVG analytics gauges. It runs a modular state machine loaded from a central context (`AppContext.jsx`) with live API integrations and an auth-aware session layer.
2. **Backend (`/backend`)**: A Node.js + Express API server that coordinates with the **Google Gemini SDK** (`@google/generative-ai`), exposes a JWT-based authentication layer, and persists stadium data through a repository abstraction that supports MongoDB when configured and safely falls back to the in-memory demo store when needed.

```mermaid
graph TD
  User([User / Fan / Organizer]) -->|HTTP / WebSpeech| FE[Vite + React Frontend]
  FE -->|API Requests| BE[Express Node.js Backend]
  BE -->|AI Queries & Embeds| Gemini[Gemini API v1.5 Flash]
  BE -->|JWT Auth & Stadium Repository| DB[(MongoDB / In-Memory Fallback)]
  DB -->|Real-Time Status| BE
  BE -->|JSON Response| FE
```

---

## 📂 Folder Structure

```
HACK2SKILL/
├── backend/
│   ├── src/
│   │   └── index.js           # Express server, controllers, Gemini routes, and mock DB
│   ├── .env.example           # Port and Gemini API key templates
│   └── package.json           # Node configuration & dependencies
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── MapViewer.jsx               # Interactive SVG stadium heatmap & route tracker
│   │   │   ├── VoiceAssistant.jsx          # Voice copilot with speech recognition/synthesis
│   │   │   ├── NavigationPanel.jsx         # Walkthrough directions generator & safety overrides
│   │   │   ├── FanServices.jsx             # Food stalls list and AI Lost & Found matching
│   │   │   ├── SustainabilityDashboard.jsx  # Energy load dials, greywater, and circular waste
│   │   │   └── OrganizerDashboard.jsx      # Sensor inputs overrides & alert broadcasters
│   │   ├── context/
│   │   │   └── AppContext.jsx              # Global React Context, polling loop, and simulation engine
│   │   ├── App.jsx            # Main view layer, layout headers, and accessibility widgets
│   │   ├── index.css          # Styling layout, custom scrollbars, and keyframe animations
│   │   └── main.jsx           # Render hook wrapped in AppProvider
│   ├── tailwind.config.js     # Custom neon palette tokens
│   ├── postcss.config.js      # PostCSS Tailwind wrapper
│   ├── index.html             # Document metadata & Google Font loader
│   ├── .env.example           # Environment template
│   └── package.json           # Frontend configs & scripts
└── README.md                  # Comprehensive Documentation
```

---

## 💾 Data Model & Persistence

The app operates on five distinct stadium collections and now supports a repository layer that reads and writes through MongoDB when `MONGO_URI` is configured, while remaining resilient with the in-memory fallback during local or demo runs.
*   **`crowd_data` (Stands)**:
    *   `id`: Section ID (e.g. `sec-a`)
    *   `name`: Stand location title
    *   `capacity`: Total maximum spectators
    *   `current`: Current live occupancy count
    *   `density`: Percentage full (automatically computed)
    *   `status`: Congestion level (`Normal` | `Dense` | `Congested`)
    *   `type`: Access properties (`Regular` | `Accessibility Friendly`)
*   **`food_stalls`**:
    *   `id`: Stall ID
    *   `name`: Vendor name
    *   `category`: Food type (e.g. `Vegan`, `Mexican`)
    *   `waitTime`: Queue length (minutes)
    *   `popular`: Popular items (array)
    *   `sustainabilityScore`: Green compliance metric (0-100)
    *   `ecoFeature`: Description of biodegradable/sourcing details
*   **`lost_found`**:
    *   `id`: Record ID
    *   `item`: Found or lost item name
    *   `category`: Type (`Valuables`, `Electronics`, `Memorabilia`)
    *   `description`: Description of colors, tags, cases, name inscriptions
    *   `reporterType`: Reporter origin (`fan` | `volunteer`)
    *   `contact`: Phone/email details
    *   `location`: Registered stand location
    *   `status`: Status (`Unclaimed` | `Found`)
*   **`sustainability_metrics`**:
    *   `energyUsage`: Total kW/h load
    *   `solarContribution`: Percentage offsets
    *   `waterSaved`: Liters greywater recycled
    *   `wasteComposted` / `wasteRecycled` / `wasteLandfill`: Solid waste mass (kg)
*   **`emergency_alerts`**:
    *   `id`: Alert UUID
    *   `message`: Text description of alert
    *   `severity`: Level (`info` | `warning` | `danger`)
    *   `active`: Status boolean

---

## 🚀 Setup & Launch Steps

### 1. Prerequisite Setup
*   Ensure **Node.js** (v18+) is installed.
*   Make sure you are in the workspace root directory `c:\Users\harsh\OneDrive\Desktop\HACK2SKILL`.

### 2. Configure Environment Variables
Copy and set up keys for backend:
```bash
cp backend/.env.example backend/.env
```
Inside `backend/.env`, add your runtime configuration:
```env
PORT=5000
GEMINI_API_KEY=YOUR_GEMINI_API_KEY_HERE
JWT_SECRET=your-long-secure-jwt-secret
JWT_EXPIRES_IN=1h
MONGO_URI=mongodb://127.0.0.1:27017/smartstadium
MONGO_DB_NAME=smartstadium
```
*Note: If the Gemini key is not set or left default, the system gracefully falls back to a smart simulated AI engine so you can demo the application instantly. If Mongo is not configured, the repository layer continues in a safe in-memory mode.*

### 3. Launch Backend API Server
Navigate to the `/backend` folder and run the start script:
```bash
cd backend
npm install
npm run dev
```
The server will boot on `http://localhost:5000`.

### 4. Launch Frontend Dev Server
In a separate terminal, navigate to the `/frontend` folder and run the dev script:
```bash
cd frontend
npm install
npm run dev
```
Open the provided local URL (typically `http://localhost:5173`) in your browser.

---

## 🎨 UI/UX Features & Accessibility

1.  **Glassmorphism Theme**: Uses a premium, dark layout (`bg-[#060A13]`) with cyan (`#00F2FE`), green (`#38EF7D`), and gold glowing neon accents.
2.  **Voice & Accessibility Engine**:
    *   *Speech-to-Text*: Click the microphone icon to record verbal navigation queries.
    *   *Text-to-Speech*: Generates auditory guide readings of AI instructions (perfect for visually impaired fans).
    *   *High Contrast Mode*: Swaps the dark interface into a high-visibility black-and-yellow layout with strong border markers.
    *   *Large Text Size*: Scale-up letters by clicking the `A+` trigger.
3.  **Simulation Controls (Organizer Panel)**:
    *   Drag live occupancy sliders on any stand to see section colors instantly change from Emerald Green (Normal) to Red (Congested).
    *   Broadcast a `Danger` alert to trigger global top-screen warnings and lock the SVG map into evacuation layout showing blinking evacuation lanes.
