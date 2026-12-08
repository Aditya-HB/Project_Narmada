# Project Narmada — River Conservation & Environmental Intelligence

A technology-driven web platform designed to monitor, identify, and reduce pollution in the **Narmada River (Jabalpur stretch — Bargi Dam to Bhedaghat)**, addressing sewer connection gaps, untreated drain diversions, and citizen-led river conservation.

## Features Implemented

1. **Virtual River Health Dashboard**
   - Live animated circular **Water Quality Index (WQI)** gauge (`0–100`).
   - Downstream river health ribbon (`Bargi Dam → Jamtara → Gwarighat → Tilwaraghat → Lamhetaghat → Bhedaghat`).
   - **Conservation & Drain Treatment Simulator** — interactive sliders for untreated drain diversion, ghat waste interception, and bio-remediation to virtually model river recovery.
2. **Water Quality Visualization (Sample Data)**
   - Seasonal filter (`Post-Monsoon`, `Pre-Monsoon`, `Monsoon`).
   - Interactive **Chart.js** visualizations: Downstream WQI & Dissolved Oxygen Profile, CPCB Benchmark Comparison Bar Chart, and Pollution Source Attribution Doughnut Chart.
   - Complete station-wise water chemistry dataset table (`pH`, `DO`, `BOD`, `Turbidity`, `Fecal Coliform`).
3. **Pollution Hotspot Identification**
   - Interactive **Leaflet.js** geospatial map of Jabalpur's Narmada corridor with river polyline and severity-coded station markers.
   - Priority Remediation Queue highlighting **NGT sewer-gap & untreated drain zones** (Tilwaraghat, Khandari Nala).
4. **River Pollution Reporting**
   - Citizen reporting form with ghat selector, interactive map-click coordinate pinning, category & severity tags, optional photo upload preview, and `localStorage` persistence.
   - Community Watchlist feed with severity filtering, issue confirmation upvotes, and one-click JSON basin report export.
5. **Environmental Awareness Assistant (`Narmada Mitra`)**
   - Data-aware conversational assistant that reads live dashboard telemetry and explains CPCB water quality standards, Jabalpur drain issues, and citizen actions.

---

## Project Structure

```text
project-narmada/
├── index.html          # Main application layout & 5 feature modules
├── vercel.json         # Vercel static deployment & security headers config
├── .gitignore          # Git ignore rules
├── README.md           # Documentation & deployment steps
├── css/
│   └── styles.css      # Glassmorphism Environmental Intelligence UI
└── js/
    ├── data.js         # Jabalpur Narmada sample dataset & WQI formula
    ├── charts.js       # Chart.js river profile, benchmark & source charts
    ├── map.js          # Leaflet.js geospatial hotspot & citizen pin map
    ├── assistant.js    # Narmada Mitra data-aware conservation assistant
    └── app.js          # State management, simulator, reporting & routing
```

---

## Run Locally

Because the app uses ES6 modules (`type="module"`), run it via a local HTTP server:

```bash
# Using Python 3
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

---

## Upload to GitHub

```bash
cd project-narmada
git init
git add .
git commit -m "Initial commit: Project Narmada environmental intelligence app"
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/project-narmada.git
git push -u origin main
```

---

## Deploy to Vercel

### Option A: Vercel Dashboard (Easiest)
1. Push this folder to your GitHub repository.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import `project-narmada`.
3. Leave Framework Preset as **Other** and Build Command empty (static site).
4. Click **Deploy** — live in seconds!

### Option B: Vercel CLI
```bash
npm i -g vercel
vercel
```
Follow the prompts and run `vercel --prod` when ready for production.
