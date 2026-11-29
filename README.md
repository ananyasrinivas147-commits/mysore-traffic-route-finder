# Mysuru Smart Traffic Route Finder

An AI-powered, mobile-friendly intelligent navigation web application built for **Mysuru, Karnataka, India**. It upgrades the classic Data Structures shortest-path mini-project (Dijkstra's Algorithm) into a real-world GPS and traffic-aware multi-modal route finder.

## Key Features

- **GPS & Place Search:** Detects current browser GPS coordinates with manual fallback and live Google Places API (New) autocomplete biased to Mysuru, plus quick-pick popular Mysuru landmarks (Mysuru Railway Station, City Bus Stand, Mysore Palace, Mysore Zoo, KR Circle, VVCE College, Kuvempunagar, Mall of Mysore).
- **Multi-Modal Routing:** Supports **Car**, **Two-Wheeler**, **Public Transport / Bus**, and **Walking**, dynamically updating route paths, distances (km), durations (min), and traffic conditions.
- **Live Traffic & Intelligent Comparison:** Integrates Google Maps Platform Routes API (`TRAFFIC_AWARE_OPTIMAL`) to rank the fastest route, show up to two alternatives, classify traffic (`Low`, `Moderate`, `Heavy`, `Very Heavy`), and compute time saved.
- **AI Route Assistant:** Server-side Gemini AI (`@google/genai`) explains why the recommended route is fastest using only verified routing metrics.
- **Live Navigation:** Displays remaining distance, IST estimated arrival time, live GPS tracking, route refresh, and turn-by-turn maneuvers.
- **Dijkstra's Algorithm Demonstration:** Interactive **O(V²)** step-by-step visualizer over a 14-vertex, 25-edge Mysuru road network graph with live `dist[]` and `prev[]` tables.
- **Demo Mode:** Built-in academic simulation mode for offline or college presentations when API keys are unavailable.

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, `@vis.gl/react-google-maps`, Lucide Icons
- **Backend:** Node.js, Express, `@google/genai`
- **APIs:** Google Maps JavaScript API, Routes API, Places API (New), HTML5 Geolocation API, Gemini API

## Local Setup Guide

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and add your keys (never commit `.env` to GitHub):
   ```bash
   cp .env.example .env
   ```
   - `VITE_GOOGLE_MAPS_API_KEY`: Browser key with **Maps JavaScript API**, **Places API (New)**, and **Routes API** enabled (restricted by HTTP referrer in Google Cloud Console).
   - `GEMINI_API_KEY`: Server-side API key for the AI Route Assistant.

3. **Run in development**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

4. **Build for production**
   ```bash
   npm run build
   npm start
   ```
