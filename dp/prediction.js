/**
 * Feature 1: AI Pollution Prediction Engine (24h, 48h, 72h Ahead)
 * Computes deterministic time-series forecasts with confidence intervals,
 * renders Chart.js forecast graphs, and generates AI early-warning alerts.
 */
(function (global) {
  let predictionChartInstance = null;

  const SCENARIO_DRIVERS = {
    "normal": {
      label: "Normal Urban Drain Flow",
      bodDrift: [0.06, 0.12, 0.17],
      doDrift: [-0.04, -0.08, -0.11],
      turbDrift: [0.05, 0.09, 0.13]
    },
    "festival": {
      label: "Festival Footfall & Ritual Surge",
      bodDrift: [0.18, 0.34, 0.28],
      doDrift: [-0.11, -0.21, -0.18],
      turbDrift: [0.22, 0.36, 0.29]
    },
    "rain-flush": {
      label: "Pre-Rain First-Flush Drain Overflow",
      bodDrift: [0.26, 0.41, 0.32],
      doDrift: [-0.16, -0.25, -0.20],
      turbDrift: [0.42, 0.60, 0.45]
    },
    "dam-release": {
      label: "Bargi Dam Ecological Dilution Release",
      bodDrift: [-0.12, -0.22, -0.28],
      doDrift: [0.10, 0.18, 0.24],
      turbDrift: [0.08, -0.05, -0.12]
    }
  };

  function forecastStation(station, scenarioKey) {
    const { computeWQI } = global.NarmadaData;
    const driver = SCENARIO_DRIVERS[scenarioKey] || SCENARIO_DRIVERS.normal;
    const riskMultiplier = station.sewerGapRisk === "Critical" ? 1.25 : station.sewerGapRisk === "Medium" ? 0.95 : 0.55;

    const horizons = [
      { label: "Now", hours: 0, idx: -1 },
      { label: "+24h", hours: 24, idx: 0 },
      { label: "+48h", hours: 48, idx: 1 },
      { label: "+72h", hours: 72, idx: 2 }
    ];

    const series = horizons.map((h) => {
      if (h.idx === -1) {
        return {
          label: h.label,
          wqi: station.wqi,
          bod: station.bod,
          do: station.do,
          turbidity: station.turbidity,
          upper: station.wqi,
          lower: station.wqi
        };
      }

      const bFactor = 1 + driver.bodDrift[h.idx] * riskMultiplier;
      const dFactor = 1 + driver.doDrift[h.idx] * riskMultiplier;
      const tFactor = 1 + driver.turbDrift[h.idx] * riskMultiplier;

      const simMetrics = {
        ph: station.ph,
        bod: Number(Math.max(0.8, station.bod * bFactor).toFixed(2)),
        do: Number(Math.min(9.5, Math.max(2.2, station.do * dFactor)).toFixed(2)),
        turbidity: Number(Math.max(2.0, station.turbidity * tFactor).toFixed(1)),
        coliform: Math.round(station.coliform * (1 + driver.bodDrift[h.idx] * 0.9 * riskMultiplier))
      };

      const wqi = computeWQI(simMetrics);
      const uncertainty = (h.idx + 1) * 3;
      return {
        label: h.label,
        wqi,
        bod: simMetrics.bod,
        do: simMetrics.do,
        turbidity: simMetrics.turbidity,
        upper: Math.min(99, wqi + uncertainty),
        lower: Math.max(5, wqi - uncertainty)
      };
    });

    return {
      station,
      series,
      delta24: series[1].wqi - series[0].wqi,
      delta48: series[2].wqi - series[0].wqi,
      delta72: series[3].wqi - series[0].wqi
    };
  }

  function renderPredictionEngine(stations) {
    const stationSelect = document.getElementById("predStationSelect");
    const scenarioSelect = document.getElementById("predScenarioSelect");
    const horizonSelect = document.getElementById("predHorizonSelect");
    if (!stationSelect || !scenarioSelect || !horizonSelect) return;

    // Populate station selector once
    if (stationSelect.options.length === 0) {
      stationSelect.innerHTML =
        `<option value="all">All Jabalpur Stretch (Basin Average)</option>` +
        stations.map((s) => `<option value="${s.id}">${s.name}</option>`).join("");
      stationSelect.value = "tilwaraghat-drain";
    }

    const selectedStationId = stationSelect.value || "tilwaraghat-drain";
    const scenarioKey = scenarioSelect.value || "normal";
    const horizonHours = Number(horizonSelect.value || 72);

    const allForecasts = stations.map((st) => forecastStation(st, scenarioKey));

    // Determine chart series (single station or basin average)
    let chartSeries;
    let activeTitle;
    if (selectedStationId === "all") {
      activeTitle = "Jabalpur Stretch Mean WQI Forecast";
      chartSeries = [0, 1, 2, 3].map((idx) => {
        const avg = (fn) => Number((allForecasts.reduce((acc, f) => acc + fn(f.series[idx]), 0) / allForecasts.length).toFixed(1));
        return {
          label: allForecasts[0].series[idx].label,
          wqi: Math.round(avg((p) => p.wqi)),
          bod: avg((p) => p.bod),
          upper: Math.round(avg((p) => p.upper)),
          lower: Math.round(avg((p) => p.lower))
        };
      });
    } else {
      const match = allForecasts.find((f) => f.station.id === selectedStationId) || allForecasts[0];
      activeTitle = `${match.station.name} — Predicted WQI Trajectory`;
      chartSeries = match.series;
    }

    const maxIdx = horizonHours === 24 ? 1 : horizonHours === 48 ? 2 : 3;
    const visibleSeries = chartSeries.slice(0, maxIdx + 1);

    const titleEl = document.getElementById("predChartTitle");
    if (titleEl) titleEl.textContent = activeTitle;

    // Render Chart.js Forecast Graph
    const canvas = document.getElementById("predictionChart");
    if (canvas && typeof Chart !== "undefined") {
      if (predictionChartInstance) predictionChartInstance.destroy();
      predictionChartInstance = new Chart(canvas, {
        type: "line",
        data: {
          labels: visibleSeries.map((p) => p.label),
          datasets: [
            {
              label: "AI Confidence Upper",
              data: visibleSeries.map((p) => p.upper),
              borderColor: "rgba(34, 211, 238, 0.22)",
              borderDash: [4, 4],
              pointRadius: 0,
              fill: false,
              tension: 0.35
            },
            {
              label: "Predicted WQI (0-100)",
              data: visibleSeries.map((p) => p.wqi),
              borderColor: "#22d3ee",
              backgroundColor: "rgba(34, 211, 238, 0.16)",
              fill: "-1",
              tension: 0.35,
              pointRadius: 6,
              pointBackgroundColor: visibleSeries.map((p) =>
                p.wqi < 50 ? "#ef4444" : p.wqi < 75 ? "#f59e0b" : "#10b981"
              )
            },
            {
              label: "AI Confidence Lower",
              data: visibleSeries.map((p) => p.lower),
              borderColor: "rgba(34, 211, 238, 0.22)",
              borderDash: [4, 4],
              pointRadius: 0,
              fill: "-1",
              backgroundColor: "rgba(34, 211, 238, 0.08)",
              tension: 0.35
            },
            {
              label: "Critical Threshold (WQI 50)",
              data: visibleSeries.map(() => 50),
              borderColor: "#ef4444",
              borderDash: [6, 4],
              pointRadius: 0,
              borderWidth: 1.5
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { min: 0, max: 100, title: { display: true, text: "Predicted WQI" } }
          },
          plugins: { legend: { position: "top" } }
        }
      });
    }

    // Render 24h / 48h / 72h Forecast Horizon Summary Cards
    const horizonCardsEl = document.getElementById("predHorizonCards");
    if (horizonCardsEl) {
      const nowWqi = chartSeries[0].wqi;
      const cards = [
        { title: "+24h Forecast", point: chartSeries[1], delta: chartSeries[1].wqi - nowWqi },
        { title: "+48h Forecast", point: chartSeries[2], delta: chartSeries[2].wqi - nowWqi },
        { title: "+72h Forecast", point: chartSeries[3], delta: chartSeries[3].wqi - nowWqi }
      ];
      horizonCardsEl.innerHTML = cards
        .map((c) => {
          const cat = global.NarmadaData.getHealthCategory(c.point.wqi);
          const sign = c.delta > 0 ? `+${c.delta}` : `${c.delta}`;
          const deltaColor = c.delta < 0 ? "#f87171" : c.delta > 0 ? "#34d399" : "#94a9c9";
          return `
            <div class="pred-kpi-card">
              <span class="eyebrow">${c.title}</span>
              <div class="pred-kpi-row">
                <strong style="color:${cat.color}">${c.point.wqi} WQI</strong>
                <span class="mono" style="color:${deltaColor};font-size:0.84rem;">${sign} pts</span>
              </div>
              <small>Pred. BOD: ${c.point.bod} mg/L · ${cat.label}</small>
            </div>
          `;
        })
        .join("");
    }

    // Generate AI Early Warnings
    const warningsEl = document.getElementById("aiWarningsList");
    if (warningsEl) {
      const targetIdx = horizonHours === 24 ? 1 : horizonHours === 48 ? 2 : 3;
      const warnings = allForecasts
        .filter((f) => f.series[targetIdx].wqi < 55 || f.series[targetIdx].wqi - f.series[0].wqi <= -4)
        .sort((a, b) => a.series[targetIdx].wqi - b.series[targetIdx].wqi);

      if (warnings.length === 0) {
        warningsEl.innerHTML = `
          <div class="ai-warning-card healthy">
            <strong>All Clear — No Severe Pollution Surge Predicted</strong>
            <p>Under "${SCENARIO_DRIVERS[scenarioKey].label}", all monitored ghats remain stable over the next ${horizonHours}h.</p>
          </div>
        `;
      } else {
        warningsEl.innerHTML = warnings
          .map((w) => {
            const target = w.series[targetIdx];
            const drop = target.wqi - w.series[0].wqi;
            const isCritical = target.wqi < 50;
            return `
              <div class="ai-warning-card ${isCritical ? "critical" : "moderate"}">
                <div class="ai-warning-head">
                  <strong>${isCritical ? "HIGH ALERT" : "SURGE WARNING"} · ${w.station.name}</strong>
                  <span class="status-pill ${isCritical ? "critical" : "moderate"}">+${horizonHours}h WQI: ${target.wqi} (${drop >= 0 ? "+" : ""}${drop})</span>
                </div>
                <p>AI detects ${drop < 0 ? `a projected ${Math.abs(drop)}-point WQI drop` : "sustained contamination"} (BOD reaching <strong>${target.bod} mg/L</strong>, DO at <strong>${target.do} mg/L</strong>) driven by ${SCENARIO_DRIVERS[scenarioKey].label.toLowerCase()}.</p>
                <div class="hotspot-action">Preventive Action: ${w.station.recommendedAction}</div>
              </div>
            `;
          })
          .join("");
      }
    }
  }

  function setupPredictionControls(onChange) {
    ["predStationSelect", "predScenarioSelect", "predHorizonSelect"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("change", onChange);
    });
  }

  global.NarmadaPrediction = { renderPredictionEngine, setupPredictionControls };
})(window);
