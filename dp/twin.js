/**
 * Feature 2: Narmada Digital Twin
 * Interactive 2D / 2.5D Isometric River Model with real-time flowing water,
 * pollution plume dispersion, station selection, and clean-up scenario simulation.
 */
(function (global) {
  let viewMode = "3d"; // "2d" | "3d"
  let selectedStationId = "tilwaraghat-drain";
  let animFrameId = null;
  let currentStations = [];
  let cleanupScenarios = {
    tilwaraIntercept: false,
    khandariBio: false,
    gwarighatBarriers: false,
    bargiBoost: false
  };

  // Normalized river spine points (0..1 space)
  const SPINE = [
    { x: 0.08, y: 0.72, id: "bargi-dam" },
    { x: 0.23, y: 0.62, id: "jamtara-ghat" },
    { x: 0.40, y: 0.48, id: "gwarighat" },
    { x: 0.52, y: 0.25, id: "khandari-nala", tributary: true },
    { x: 0.58, y: 0.52, id: "tilwaraghat-drain" },
    { x: 0.75, y: 0.43, id: "lamhetaghat" },
    { x: 0.91, y: 0.34, id: "bhedaghat" }
  ];

  // Main flow path (excluding tributary node)
  const MAIN_FLOW = SPINE.filter((p) => !p.tributary);

  const waterParticles = Array.from({ length: 130 }, () => ({
    t: Math.random(),
    offset: (Math.random() - 0.5) * 26,
    speed: 0.0014 + Math.random() * 0.0014
  }));

  const plumeParticles = Array.from({ length: 110 }, () => ({
    sourceIdx: Math.floor(Math.random() * 3), // Gwarighat, Khandari, Tilwara
    progress: Math.random(),
    spread: (Math.random() - 0.5) * 18,
    size: 2.2 + Math.random() * 3.5
  }));

  function projectPoint(nx, ny, w, h) {
    const px = nx * w;
    const py = ny * h;
    if (viewMode === "2d") return { x: px, y: py };

    // 2.5D Isometric perspective tilt
    const cx = w * 0.5;
    const isoX = cx + (px - cx) * (0.76 + ny * 0.36);
    const isoY = h * 0.14 + py * 0.72;
    return { x: isoX, y: isoY };
  }

  function sampleRiverSpline(t) {
    const n = MAIN_FLOW.length - 1;
    const scaled = Math.max(0, Math.min(n - 0.0001, t * n));
    const idx = Math.floor(scaled);
    const frac = scaled - idx;
    const p0 = MAIN_FLOW[idx];
    const p1 = MAIN_FLOW[idx + 1];
    return {
      nx: p0.x + (p1.x - p0.x) * frac,
      ny: p0.y + (p1.y - p0.y) * frac
    };
  }

  function getAdjustedTwinStations(baseStations) {
    const { computeWQI } = global.NarmadaData;
    return baseStations.map((st) => {
      let bod = st.bod;
      let doVal = st.do;
      let turb = st.turbidity;
      let coli = st.coliform;

      if (cleanupScenarios.tilwaraIntercept && (st.id === "tilwaraghat-drain" || st.id === "lamhetaghat")) {
        const strength = st.id === "tilwaraghat-drain" ? 0.62 : 0.35;
        bod *= 1 - strength;
        coli *= 1 - strength * 1.1;
        turb *= 1 - strength * 0.5;
        doVal += strength * 3.2;
      }
      if (cleanupScenarios.khandariBio && (st.id === "khandari-nala" || st.id === "tilwaraghat-drain")) {
        const strength = st.id === "khandari-nala" ? 0.65 : 0.25;
        bod *= 1 - strength;
        coli *= 1 - strength;
        doVal += strength * 3.0;
      }
      if (cleanupScenarios.gwarighatBarriers && st.id === "gwarighat") {
        bod *= 0.68;
        turb *= 0.62;
        doVal += 1.0;
      }
      if (cleanupScenarios.bargiBoost) {
        bod *= 0.84;
        turb *= 0.88;
        doVal += 0.65;
      }

      const updated = {
        ...st,
        bod: Number(Math.max(0.9, bod).toFixed(2)),
        do: Number(Math.min(9.5, doVal).toFixed(2)),
        turbidity: Number(Math.max(2.0, turb).toFixed(1)),
        coliform: Math.round(Math.max(35, coli))
      };
      updated.wqi = computeWQI(updated);
      return updated;
    });
  }

  function updateInspector(stations) {
    const inspector = document.getElementById("twinStationInspector");
    const pillsEl = document.getElementById("twinStationPills");
    const st = stations.find((s) => s.id === selectedStationId) || stations[0];
    if (!st) return;

    const cat = global.NarmadaData.getHealthCategory(st.wqi);
    const plumeLoad = Math.max(4, Math.min(98, Math.round((st.bod / 10) * 100)));

    if (inspector) {
      inspector.innerHTML = `
        <div class="twin-inspector-head">
          <div>
            <span class="eyebrow">Selected Twin Node · Km ${st.riverKm}</span>
            <h3>${st.name}</h3>
          </div>
          <span class="status-pill ${cat.className}">WQI ${st.wqi}</span>
        </div>
        <div class="twin-metrics-grid">
          <div><span>Dissolved O₂</span><strong>${st.do} mg/L</strong></div>
          <div><span>BOD Load</span><strong>${st.bod} mg/L</strong></div>
          <div><span>Turbidity</span><strong>${st.turbidity} NTU</strong></div>
          <div><span>Plume Density</span><strong style="color:${cat.color}">${plumeLoad}%</strong></div>
        </div>
        <p class="twin-issue">${st.primaryIssue}</p>
        <div class="hotspot-action">Twin Recommendation: ${st.recommendedAction}</div>
      `;
    }

    if (pillsEl) {
      pillsEl.innerHTML = stations
        .map((s) => {
          const active = s.id === st.id ? "active" : "";
          const c = global.NarmadaData.getHealthCategory(s.wqi);
          return `<button class="twin-node-pill ${active}" data-twin-station="${s.id}"><i style="background:${c.color}"></i>${s.shortName}</button>`;
        })
        .join("");
    }
  }

  function drawFrame() {
    const canvas = document.getElementById("digitalTwinCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      animFrameId = requestAnimationFrame(drawFrame);
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = rect.width;
    const h = rect.height;

    // Background terrain
    ctx.fillStyle = "#061120";
    ctx.fillRect(0, 0, w, h);

    // Subtle topographic grid
    ctx.strokeStyle = "rgba(56, 189, 248, 0.06)";
    ctx.lineWidth = 1;
    for (let gx = 0; gx < w; gx += 42) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = 0; gy < h; gy += 42) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    const twinStations = getAdjustedTwinStations(currentStations);
    const stationMap = Object.fromEntries(twinStations.map((s) => [s.id, s]));

    // Draw 3D shadow bank in 3D mode
    if (viewMode === "3d") {
      ctx.beginPath();
      MAIN_FLOW.forEach((p, i) => {
        const pt = projectPoint(p.x, p.y, w, h);
        if (i === 0) ctx.moveTo(pt.x, pt.y + 16);
        else ctx.lineTo(pt.x, pt.y + 16);
      });
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(3, 10, 20, 0.9)";
      ctx.lineWidth = 48;
      ctx.stroke();
    }

    // Outer riparian bank glow
    ctx.beginPath();
    MAIN_FLOW.forEach((p, i) => {
      const pt = projectPoint(p.x, p.y, w, h);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(16, 185, 129, 0.14)";
    ctx.lineWidth = 54;
    ctx.stroke();

    // River water channel
    const riverGrad = ctx.createLinearGradient(0, 0, w, 0);
    riverGrad.addColorStop(0, "#0e7490");
    riverGrad.addColorStop(0.55, "#0369a1");
    riverGrad.addColorStop(1, "#0891b2");
    ctx.strokeStyle = riverGrad;
    ctx.lineWidth = 34;
    ctx.stroke();

    // Tributary drain line (Khandari Nala -> Tilwaraghat corridor)
    const khandariPt = projectPoint(0.52, 0.25, w, h);
    const tilwaraPt = projectPoint(0.58, 0.52, w, h);
    const khandariSt = stationMap["khandari-nala"];
    const khandariCol = khandariSt ? global.NarmadaData.getHealthCategory(khandariSt.wqi).color : "#ef4444";

    ctx.beginPath();
    ctx.moveTo(khandariPt.x, khandariPt.y);
    ctx.lineTo(tilwaraPt.x, tilwaraPt.y);
    ctx.strokeStyle = khandariCol;
    ctx.lineWidth = 9;
    ctx.stroke();

    // Flowing water particles
    const flowBoost = cleanupScenarios.bargiBoost ? 1.45 : 1.0;
    waterParticles.forEach((p) => {
      p.t = (p.t + p.speed * flowBoost) % 1;
      const sample = sampleRiverSpline(p.t);
      const pt = projectPoint(sample.nx, sample.ny, w, h);
      ctx.fillStyle = "rgba(165, 243, 252, 0.55)";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y + p.offset * 0.45, 1.7, 0, Math.PI * 2);
      ctx.fill();
    });

    // Pollution dispersion plumes from Gwarighat, Khandari, Tilwaraghat
    const plumeSources = [
      { stId: "gwarighat", startT: 0.48, endT: 0.66 },
      { stId: "khandari-nala", startT: 0.58, endT: 0.80 },
      { stId: "tilwaraghat-drain", startT: 0.60, endT: 0.88 }
    ];

    plumeParticles.forEach((pp) => {
      const src = plumeSources[pp.sourceIdx];
      const st = stationMap[src.stId];
      if (!st) return;

      const intensity = Math.max(0.08, Math.min(1, (st.bod - 1.5) / 7.5));
      pp.progress = (pp.progress + 0.0045 * flowBoost) % 1;

      if (Math.random() > intensity && pp.progress < 0.1) return;

      const t = src.startT + pp.progress * (src.endT - src.startT);
      const sample = sampleRiverSpline(t);
      const pt = projectPoint(sample.nx, sample.ny, w, h);
      const fade = 1 - pp.progress;
      const color = st.wqi < 50 ? `rgba(239, 68, 68, ${0.58 * fade * intensity})` : st.wqi < 75 ? `rgba(245, 158, 11, ${0.48 * fade * intensity})` : `rgba(34, 211, 238, ${0.25 * fade})`;

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y + pp.spread * (0.5 + pp.progress * 0.7), pp.size * (1 + pp.progress), 0, Math.PI * 2);
      ctx.fill();
    });

    // Station pylons / nodes
    SPINE.forEach((node) => {
      const st = stationMap[node.id];
      if (!st) return;
      const pt = projectPoint(node.x, node.y, w, h);
      const cat = global.NarmadaData.getHealthCategory(st.wqi);
      const isSelected = st.id === selectedStationId;

      if (viewMode === "3d") {
        const barH = 14 + (st.wqi / 100) * 26;
        ctx.strokeStyle = cat.color;
        ctx.lineWidth = isSelected ? 5 : 3;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x, pt.y - barH);
        ctx.stroke();

        ctx.fillStyle = cat.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y - barH, isSelected ? 8 : 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = cat.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isSelected ? 10 : 7.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (isSelected) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pt.x, viewMode === "3d" ? pt.y - (14 + (st.wqi / 100) * 26) : pt.y, 13, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Label
      ctx.font = isSelected ? "700 12px 'Plus Jakarta Sans', sans-serif" : "600 11px 'Plus Jakarta Sans', sans-serif";
      ctx.fillStyle = "#eef6ff";
      ctx.textAlign = "center";
      const labelY = viewMode === "3d" ? pt.y + 28 : pt.y + 24;
      ctx.fillText(`${st.shortName} (${st.wqi})`, pt.x, labelY);
    });

    animFrameId = requestAnimationFrame(drawFrame);
  }

  function renderDigitalTwin(stations) {
    currentStations = stations;
    const adjusted = getAdjustedTwinStations(stations);
    updateInspector(adjusted);

    if (!animFrameId) {
      animFrameId = requestAnimationFrame(drawFrame);
    }
  }

  function setupDigitalTwinControls(getStationsFn) {
    const canvas = document.getElementById("digitalTwinCanvas");
    if (canvas) {
      canvas.addEventListener("click", (e) => {
        const rect = canvas.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;

        let closest = null;
        let minDist = 42;
        SPINE.forEach((node) => {
          const pt = projectPoint(node.x, node.y, rect.width, rect.height);
          const dist = Math.hypot(cx - pt.x, cy - pt.y);
          if (dist < minDist) {
            minDist = dist;
            closest = node.id;
          }
        });

        if (closest) {
          selectedStationId = closest;
          updateInspector(getAdjustedTwinStations(getStationsFn()));
        }
      });
    }

    document.querySelectorAll("[data-twin-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        viewMode = btn.dataset.twinView;
        document.querySelectorAll("[data-twin-view]").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    const pillsContainer = document.getElementById("twinStationPills");
    if (pillsContainer) {
      pillsContainer.addEventListener("click", (e) => {
        const pill = e.target.closest("[data-twin-station]");
        if (!pill) return;
        selectedStationId = pill.dataset.twinStation;
        updateInspector(getAdjustedTwinStations(getStationsFn()));
      });
    }

    const scenarioIds = [
      ["twinTilwaraToggle", "tilwaraIntercept"],
      ["twinKhandariToggle", "khandariBio"],
      ["twinGwarighatToggle", "gwarighatBarriers"],
      ["twinBargiToggle", "bargiBoost"]
    ];

    scenarioIds.forEach(([elId, key]) => {
      const el = document.getElementById(elId);
      if (el) {
        el.addEventListener("change", () => {
          cleanupScenarios[key] = el.checked;
          updateInspector(getAdjustedTwinStations(getStationsFn()));
        });
      }
    });
  }

  global.NarmadaTwin = { renderDigitalTwin, setupDigitalTwinControls };
})(window);
