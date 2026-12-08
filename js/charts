(function (global) {
  let profileChartInstance = null;
  let barChartInstance = null;
  let doughnutChartInstance = null;

  function shortName(name) {
    return name.split("(")[0].replace("Reservoir", "").replace("Confluence", "").trim();
  }

  function renderCharts(stations, selectedParam) {
    if (typeof Chart === "undefined") return;
    const { CPCB_THRESHOLDS, POLLUTION_SOURCES, getHealthCategory } = global.NarmadaData;
    const param = selectedParam || "do";

    const PARAM_META = {
      do: { label: "Dissolved Oxygen (mg/L)", safe: CPCB_THRESHOLDS.doMin, rule: "≥ 5.0 mg/L" },
      bod: { label: "Biochemical Oxygen Demand (mg/L)", safe: CPCB_THRESHOLDS.bodMax, rule: "≤ 3.0 mg/L" },
      turbidity: { label: "Turbidity (NTU)", safe: CPCB_THRESHOLDS.turbidityMax, rule: "≤ 10 NTU" },
      coliform: { label: "Fecal Coliform (MPN/100ml)", safe: CPCB_THRESHOLDS.coliformMax, rule: "≤ 500 MPN" },
      ph: { label: "pH Level", safe: 7.5, rule: "6.5 – 8.5" }
    };

    Chart.defaults.color = "#94a9c9";
    Chart.defaults.borderColor = "rgba(148, 169, 201, 0.12)";
    Chart.defaults.font.family = "'Plus Jakarta Sans', system-ui, sans-serif";

    const labels = stations.map((s) => shortName(s.name));
    const wqiValues = stations.map((s) => s.wqi);
    const doValues = stations.map((s) => s.do);

    const profileCtx = document.getElementById("profileChart");
    if (profileCtx) {
      if (profileChartInstance) profileChartInstance.destroy();
      profileChartInstance = new Chart(profileCtx, {
        type: "line",
        data: {
          labels,
          datasets: [
            {
              label: "Water Quality Index (0-100)",
              data: wqiValues,
              borderColor: "#22d3ee",
              backgroundColor: "rgba(34, 211, 238, 0.14)",
              fill: true,
              tension: 0.35,
              pointRadius: 5,
              pointBackgroundColor: stations.map((s) => getHealthCategory(s.wqi).color),
              yAxisID: "y"
            },
            {
              label: "Dissolved Oxygen (mg/L)",
              data: doValues,
              borderColor: "#10b981",
              borderDash: [5, 4],
              tension: 0.35,
              pointRadius: 4,
              yAxisID: "y1"
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          scales: {
            y: { min: 0, max: 100, title: { display: true, text: "WQI Score" } },
            y1: {
              position: "right",
              min: 0,
              max: 10,
              grid: { drawOnChartArea: false },
              title: { display: true, text: "DO (mg/L)" }
            }
          }
        }
      });
    }

    const meta = PARAM_META[param] || PARAM_META.do;
    const barTitle = document.getElementById("barChartTitle");
    if (barTitle) barTitle.textContent = `${meta.label} vs Safe Limit (${meta.rule})`;

    const barCtx = document.getElementById("parameterBarChart");
    if (barCtx) {
      if (barChartInstance) barChartInstance.destroy();
      const values = stations.map((s) => s[param]);
      const colors = stations.map((s) => {
        if (param === "do") return s.do >= meta.safe ? "#10b981" : "#ef4444";
        if (param === "ph") return s.ph >= 6.5 && s.ph <= 8.5 ? "#22d3ee" : "#ef4444";
        return s[param] <= meta.safe ? "#10b981" : "#ef4444";
      });

      barChartInstance = new Chart(barCtx, {
        type: "bar",
        data: {
          labels,
          datasets: [
            { label: meta.label, data: values, backgroundColor: colors, borderRadius: 8 },
            {
              label: `CPCB Benchmark (${meta.safe})`,
              data: stations.map(() => meta.safe),
              type: "line",
              borderColor: "#f59e0b",
              borderDash: [6, 4],
              pointRadius: 0,
              borderWidth: 2
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "top" } }
        }
      });
    }

    const doughnutCtx = document.getElementById("sourcesDoughnutChart");
    if (doughnutCtx && !doughnutChartInstance) {
      doughnutChartInstance = new Chart(doughnutCtx, {
        type: "doughnut",
        data: {
          labels: POLLUTION_SOURCES.map((p) => p.label),
          datasets: [
            {
              data: POLLUTION_SOURCES.map((p) => p.percentage),
              backgroundColor: POLLUTION_SOURCES.map((p) => p.color),
              borderWidth: 0,
              hoverOffset: 8
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "66%",
          plugins: { legend: { position: "bottom" } }
        }
      });
    }
  }

  global.NarmadaCharts = { renderCharts };
})(window);
