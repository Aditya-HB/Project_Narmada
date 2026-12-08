/**
 * Project Narmada — Main Application Controller
 */
(function (global) {
  const STORAGE_KEY = "project_narmada_reports_v1";

  const state = {
    season: "post-monsoon",
    selectedParam: "do",
    sim: {
      drainDiversion: 0,
      ritualCleanup: 0,
      bioremediation: 0
    },
    reports: [],
    pendingPhotoDataUrl: null
  };

  function loadReports() {
    const { INITIAL_REPORTS } = global.NarmadaData;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback
    }
    return [...INITIAL_REPORTS];
  }

  function saveReports() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.reports));
    } catch {
      // Ignore storage quota overflow
    }
  }

  function getComputedStations() {
    const { MONITORING_STATIONS, SEASON_MULTIPLIERS, computeWQI } = global.NarmadaData;
    const sMult = SEASON_MULTIPLIERS[state.season];
    const drainFactor = state.sim.drainDiversion / 100;
    const ritualFactor = state.sim.ritualCleanup / 100;
    const bioFactor = state.sim.bioremediation / 100;

    return MONITORING_STATIONS.map((st) => {
      const gapWeight = st.sewerGapRisk === "Critical" ? 1.0 : st.sewerGapRisk === "Medium" ? 0.55 : 0.2;

      let doVal = st.do * sMult.doFactor;
      let bodVal = st.bod * sMult.bodFactor;
      let turbVal = st.turbidity * sMult.turbidityFactor;
      let coliVal = st.coliform * sMult.coliformFactor;
      let phVal = st.ph;

      bodVal *= 1 - (drainFactor * 0.52 * gapWeight + ritualFactor * 0.16 + bioFactor * 0.22);
      coliVal *= 1 - (drainFactor * 0.68 * gapWeight + bioFactor * 0.18);
      turbVal *= 1 - (drainFactor * 0.35 * gapWeight + ritualFactor * 0.28 + bioFactor * 0.15);
      doVal += drainFactor * 2.1 * gapWeight + bioFactor * 1.45 + ritualFactor * 0.35;
      phVal = phVal - (phVal - 7.4) * (drainFactor * 0.45 * gapWeight + bioFactor * 0.25);

      const metrics = {
        ...st,
        ph: Number(Math.max(6.7, Math.min(8.6, phVal)).toFixed(2)),
        do: Number(Math.min(9.4, Math.max(2.5, doVal)).toFixed(2)),
        bod: Number(Math.max(0.9, bodVal).toFixed(2)),
        turbidity: Number(Math.max(2.0, turbVal).toFixed(1)),
        coliform: Math.round(Math.max(30, coliVal))
      };

      metrics.wqi = computeWQI(metrics);
      return metrics;
    });
  }

  function getBaselineWqi() {
    const { MONITORING_STATIONS, SEASON_MULTIPLIERS, computeWQI } = global.NarmadaData;
    const sMult = SEASON_MULTIPLIERS[state.season];
    const total = MONITORING_STATIONS.reduce((acc, st) => {
      return (
        acc +
        computeWQI({
          ph: st.ph,
          do: st.do * sMult.doFactor,
          bod: st.bod * sMult.bodFactor,
          turbidity: st.turbidity * sMult.turbidityFactor,
          coliform: st.coliform * sMult.coliformFactor
        })
      );
    }, 0);
    return Math.round(total / MONITORING_STATIONS.length);
  }

  function renderDashboard(stations) {
    const { getHealthCategory } = global.NarmadaData;
    const avg = (key) => stations.reduce((s, x) => s + x[key], 0) / stations.length;
    const overallWqi = Math.round(avg("wqi"));
    const health = getHealthCategory(overallWqi);

    const circle = document.getElementById("wqiGaugeCircle");
    const circumference = 2 * Math.PI * 74;
    if (circle) {
      circle.style.strokeDashoffset = String(circumference - (overallWqi / 100) * circumference);
      circle.style.stroke = health.color;
    }

    document.getElementById("overallWqiValue").textContent = overallWqi;
    const statusPill = document.getElementById("overallStatusPill");
    statusPill.textContent = health.label;
    statusPill.className = `status-pill ${health.className}`;

    document.getElementById("avgDoValue").textContent = `${avg("do").toFixed(2)} mg/L`;
    document.getElementById("avgBodValue").textContent = `${avg("bod").toFixed(2)} mg/L`;
    document.getElementById("avgPhValue").textContent = avg("ph").toFixed(2);
    document.getElementById("avgColiformValue").textContent = `${Math.round(avg("coliform"))} MPN`;

    const ribbon = document.getElementById("riverRibbon");
    ribbon.innerHTML = stations
      .map((st) => {
        const cat = getHealthCategory(st.wqi);
        return `
          <div class="ribbon-node">
            <span class="ribbon-dot" style="background:${cat.color};box-shadow:0 0 10px ${cat.color};"></span>
            <span class="ribbon-name">${st.shortName}</span>
            <span class="ribbon-wqi">WQI ${st.wqi}</span>
          </div>
        `;
      })
      .join("");

    const baseWqi = getBaselineWqi();
    const delta = overallWqi - baseWqi;
    document.getElementById("simDeltaBadge").textContent = `${delta >= 0 ? "+" : ""}${delta} WQI`;
    const simText = document.getElementById("simOutcomeText");
    if (delta === 0) {
      simText.textContent = "Adjust sliders above to simulate Narmada recovery.";
    } else if (overallWqi >= 75) {
      simText.textContent = `Stretch reaches Healthy Class B status (${overallWqi}/100)! Sewer gap impact minimized.`;
    } else {
      simText.textContent = `Projected WQI rises from ${baseWqi} to ${overallWqi}/100 with fewer critical drains.`;
    }

    const criticalCount = stations.filter((s) => s.wqi < 50).length;
    const moderateCount = stations.filter((s) => s.wqi >= 50 && s.wqi < 75).length;
    const healthyCount = stations.filter((s) => s.wqi >= 75).length;

    document.getElementById("kpiCriticalCount").textContent = criticalCount;
    document.getElementById("kpiModerateCount").textContent = moderateCount;
    document.getElementById("kpiHealthyCount").textContent = healthyCount;
    document.getElementById("kpiReportsCount").textContent = state.reports.length;
    document.getElementById("hotspotBadge").textContent = criticalCount;
    document.getElementById("reportBadge").textContent = state.reports.length;

    const grid = document.getElementById("stationCardsGrid");
    grid.innerHTML = stations
      .map((st) => {
        const cat = getHealthCategory(st.wqi);
        return `
          <article class="station-card">
            <div class="station-top">
              <div>
                <h4>${st.name}</h4>
                <span class="station-zone">${st.zone}</span>
              </div>
              <span class="status-pill ${cat.className}">WQI ${st.wqi}</span>
            </div>
            <div class="station-stats">
              <div><span>DO</span><strong>${st.do}</strong></div>
              <div><span>BOD</span><strong>${st.bod}</strong></div>
              <div><span>pH</span><strong>${st.ph}</strong></div>
            </div>
            <p class="station-issue">${st.primaryIssue}</p>
          </article>
        `;
      })
      .join("");
  }

  function renderDataTable(stations) {
    const { getHealthCategory } = global.NarmadaData;
    const tbody = document.getElementById("sampleDataTableBody");
    tbody.innerHTML = stations
      .map((st) => {
        const cat = getHealthCategory(st.wqi);
        return `
          <tr>
            <td><strong>${st.name}</strong></td>
            <td>${st.ph}</td>
            <td>${st.do}</td>
            <td>${st.bod}</td>
            <td>${st.turbidity}</td>
            <td>${st.coliform}</td>
            <td><strong>${st.wqi}</strong></td>
            <td><span class="status-pill ${cat.className}">${cat.label}</span></td>
          </tr>
        `;
      })
      .join("");
  }

  function renderHotspotList(stations) {
    const { getHealthCategory } = global.NarmadaData;
    const list = document.getElementById("hotspotPriorityList");
    const sorted = [...stations].sort((a, b) => a.wqi - b.wqi);

    list.innerHTML = sorted
      .map((st, idx) => {
        const cat = getHealthCategory(st.wqi);
        return `
          <div class="hotspot-item ${cat.className}">
            <div class="hotspot-item-head">
              <strong>#${idx + 1} · ${st.name}</strong>
              <span class="status-pill ${cat.className}">${cat.label} (${st.wqi})</span>
            </div>
            <p><strong>Sewer Gap Risk:</strong> ${st.sewerGapRisk} — ${st.primaryIssue}</p>
            <div class="hotspot-action">Recommended: ${st.recommendedAction}</div>
          </div>
        `;
      })
      .join("");
  }

  function renderReportsFeed() {
    const filter = document.getElementById("reportFilter").value;
    const feed = document.getElementById("reportsFeed");
    const filtered = filter === "all" ? state.reports : state.reports.filter((r) => r.severity === filter);

    if (filtered.length === 0) {
      feed.innerHTML = `<p style="color:var(--text-secondary);font-size:0.86rem;">No reports match this severity filter.</p>`;
      return;
    }

    feed.innerHTML = filtered
      .map((rep) => {
        const sevClass = rep.severity === "Critical" || rep.severity === "High" ? "critical" : "moderate";
        return `
          <article class="report-card">
            <div class="report-card-head">
              <strong>${rep.locationName}</strong>
              <span class="status-pill ${sevClass}">${rep.severity}</span>
            </div>
            <div class="report-meta">${rep.id} · ${rep.category} · ${rep.timestamp} · By ${rep.reporter}</div>
            <p class="report-desc">${rep.description}</p>
            ${rep.image ? `<img class="report-thumb" src="${rep.image}" alt="Citizen report evidence" />` : ""}
            <div class="report-foot">
              <span style="color:var(--cyan);font-weight:600;">Status: ${rep.status}</span>
              <button class="upvote-btn" data-upvote="${rep.id}">Confirm Issue (${rep.confirmations || 1})</button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function updateAllViews() {
    const stations = getComputedStations();
    renderDashboard(stations);
    if (global.NarmadaCharts) global.NarmadaCharts.renderCharts(stations, state.selectedParam);
    renderDataTable(stations);
    renderHotspotList(stations);
    if (global.NarmadaMap) global.NarmadaMap.updateMapMarkers(stations, state.reports);
    renderReportsFeed();
    if (global.NarmadaPrediction) global.NarmadaPrediction.renderPredictionEngine(stations);
    if (global.NarmadaTwin) global.NarmadaTwin.renderDigitalTwin(stations);
    if (global.NarmadaSatellite) global.NarmadaSatellite.renderSatelliteOverlays();
  }

  function setupNavigation() {
    const navItems = document.querySelectorAll(".nav-item");
    const sections = document.querySelectorAll(".content-section");
    const pageTitle = document.getElementById("pageTitle");
    const sidebar = document.getElementById("sidebar");

    function switchTo(targetId) {
      navItems.forEach((btn) => {
        const active = btn.dataset.target === targetId;
        btn.classList.toggle("active", active);
        if (active) pageTitle.textContent = btn.querySelector("span:nth-child(2)").textContent;
      });
      sections.forEach((sec) => sec.classList.toggle("active", sec.id === targetId));
      sidebar.classList.remove("open");

      if (targetId === "hotspots-section" && global.NarmadaMap) global.NarmadaMap.refreshMapSize();
      if (targetId === "satellite-section" && global.NarmadaSatellite) global.NarmadaSatellite.refreshSatelliteMapSize();
      if (targetId === "prediction-section" && global.NarmadaPrediction) {
        global.NarmadaPrediction.renderPredictionEngine(getComputedStations());
      }
    }

    navItems.forEach((btn) => btn.addEventListener("click", () => switchTo(btn.dataset.target)));

    document.querySelectorAll("[data-jump]").forEach((el) => {
      el.addEventListener("click", () => switchTo(el.dataset.jump));
    });

    document.getElementById("floatingAssistantBtn").addEventListener("click", () => {
      switchTo("assistant-section");
      document.getElementById("chatInput").focus();
    });

    document.getElementById("mobileMenuBtn").addEventListener("click", () => {
      sidebar.classList.toggle("open");
    });
  }

  function setupControls() {
    document.getElementById("seasonSelect").addEventListener("change", (e) => {
      state.season = e.target.value;
      updateAllViews();
    });

    document.getElementById("paramSelect").addEventListener("change", (e) => {
      state.selectedParam = e.target.value;
      if (global.NarmadaCharts) global.NarmadaCharts.renderCharts(getComputedStations(), state.selectedParam);
    });

    const bindSlider = (sliderId, valId, key) => {
      const slider = document.getElementById(sliderId);
      const valEl = document.getElementById(valId);
      slider.addEventListener("input", () => {
        state.sim[key] = Number(slider.value);
        valEl.textContent = `${slider.value}%`;
        updateAllViews();
      });
    };

    bindSlider("drainDiversionSlider", "drainDiversionVal", "drainDiversion");
    bindSlider("ritualCleanupSlider", "ritualCleanupVal", "ritualCleanup");
    bindSlider("bioremediationSlider", "bioremediationVal", "bioremediation");

    document.getElementById("resetSimBtn").addEventListener("click", () => {
      state.sim = { drainDiversion: 0, ritualCleanup: 0, bioremediation: 0 };
      ["drainDiversion", "ritualCleanup", "bioremediation"].forEach((k) => {
        document.getElementById(`${k}Slider`).value = 0;
        document.getElementById(`${k}Val`).textContent = "0%";
      });
      updateAllViews();
    });

    document.getElementById("exportDataBtn").addEventListener("click", () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        season: state.season,
        simulation: state.sim,
        stations: getComputedStations(),
        citizenReports: state.reports
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "project-narmada-jabalpur-report.json";
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  function setupReporting() {
    const { MONITORING_STATIONS } = global.NarmadaData;
    const locSelect = document.getElementById("reportLocation");
    locSelect.innerHTML = MONITORING_STATIONS.map((s) => `<option value="${s.id}">${s.name}</option>`).join("");

    locSelect.addEventListener("change", () => {
      const st = MONITORING_STATIONS.find((s) => s.id === locSelect.value);
      if (st) document.getElementById("reportCoords").value = `${st.lat}, ${st.lng}`;
    });

    const photoInput = document.getElementById("reportPhoto");
    const previewWrap = document.getElementById("photoPreviewWrap");
    const previewImg = document.getElementById("photoPreviewImg");

    photoInput.addEventListener("change", () => {
      const file = photoInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        state.pendingPhotoDataUrl = reader.result;
        previewImg.src = reader.result;
        previewWrap.classList.remove("hidden");
      };
      reader.readAsDataURL(file);
    });

    document.getElementById("clearPhotoBtn").addEventListener("click", () => {
      state.pendingPhotoDataUrl = null;
      photoInput.value = "";
      previewWrap.classList.add("hidden");
    });

    document.getElementById("pollutionReportForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const st = MONITORING_STATIONS.find((s) => s.id === locSelect.value) || MONITORING_STATIONS[0];
      const coords = document.getElementById("reportCoords").value.split(",").map((x) => parseFloat(x.trim()));

      const newReport = {
        id: `REP-${1043 + state.reports.length}`,
        locationId: st.id,
        locationName: st.name,
        lat: Number.isFinite(coords[0]) ? coords[0] : st.lat,
        lng: Number.isFinite(coords[1]) ? coords[1] : st.lng,
        category: document.getElementById("reportCategory").value,
        severity: document.getElementById("reportSeverity").value,
        description: document.getElementById("reportDescription").value.trim(),
        reporter: document.getElementById("reporterName").value.trim() || "Anonymous Citizen",
        timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
        status: "Citizen Reported",
        confirmations: 1,
        image: state.pendingPhotoDataUrl
      };

      state.reports.unshift(newReport);
      saveReports();

      e.target.reset();
      document.getElementById("reportCoords").value = `${st.lat}, ${st.lng}`;
      state.pendingPhotoDataUrl = null;
      previewWrap.classList.add("hidden");

      const fb = document.getElementById("formFeedback");
      fb.textContent = `Report ${newReport.id} pinned to Hotspot Map!`;
      setTimeout(() => (fb.textContent = ""), 4000);

      updateAllViews();
    });

    document.getElementById("reportFilter").addEventListener("change", renderReportsFeed);

    document.getElementById("reportsFeed").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-upvote]");
      if (!btn) return;
      const id = btn.dataset.upvote;
      const rep = state.reports.find((r) => r.id === id);
      if (rep) {
        rep.confirmations = (rep.confirmations || 1) + 1;
        saveReports();
        renderReportsFeed();
      }
    });
  }

  function setupAssistant() {
    const { SEASON_MULTIPLIERS } = global.NarmadaData;
    const { generateAssistantReply } = global.NarmadaAssistant;
    const chatBox = document.getElementById("chatMessages");
    const form = document.getElementById("chatForm");
    const input = document.getElementById("chatInput");

    function appendMessage(text, sender) {
      const div = document.createElement("div");
      div.className = `chat-bubble ${sender}`;
      const escaped = text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.*?)\*/g, "<em>$1</em>")
        .replace(/\n/g, "<br/>");
      div.innerHTML = escaped;
      chatBox.appendChild(div);
      chatBox.scrollTop = chatBox.scrollHeight;
    }

    function handleQuery(text) {
      if (!text.trim()) return;
      appendMessage(text, "user");
      const stations = getComputedStations();
      const overallWqi = Math.round(stations.reduce((s, x) => s + x.wqi, 0) / stations.length);
      const reply = generateAssistantReply(text, {
        stations,
        reports: state.reports,
        overallWqi,
        seasonLabel: SEASON_MULTIPLIERS[state.season].label
      });
      setTimeout(() => appendMessage(reply, "bot"), 180);
    }

    appendMessage(
      "Namaste! I am **Narmada Mitra**, your Environmental Awareness Assistant. Ask me about Jabalpur's Narmada hotspots, 72h AI predictions, the 2D/3D Digital Twin, or Satellite findings!",
      "bot"
    );

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input.value;
      input.value = "";
      handleQuery(text);
    });

    document.getElementById("quickPrompts").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-prompt]");
      if (chip) handleQuery(chip.dataset.prompt);
    });

    document.getElementById("clearChatBtn").addEventListener("click", () => {
      chatBox.innerHTML = "";
      appendMessage("Chat cleared. Ask anything about Narmada River health & conservation!", "bot");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    state.reports = loadReports();

    if (global.NarmadaMap) {
      global.NarmadaMap.initMap((lat, lng) => {
        document.getElementById("reportCoords").value = `${lat}, ${lng}`;
      });
    }
    if (global.NarmadaSatellite) {
      global.NarmadaSatellite.initSatelliteMap();
      global.NarmadaSatellite.setupSatelliteControls();
    }
    if (global.NarmadaPrediction) {
      global.NarmadaPrediction.setupPredictionControls(() => {
        global.NarmadaPrediction.renderPredictionEngine(getComputedStations());
      });
    }
    if (global.NarmadaTwin) {
      global.NarmadaTwin.setupDigitalTwinControls(getComputedStations);
    }

    setupNavigation();
    setupControls();
    setupReporting();
    setupAssistant();
    updateAllViews();
  });
})(window);
