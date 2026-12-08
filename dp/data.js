/**
 * Project Narmada — Core Dataset & Water Quality Formulas
 * Works both over HTTP/Vercel and direct file:// opening (no ES module CORS block).
 */
(function (global) {
  const CPCB_THRESHOLDS = {
    phMin: 6.5,
    phMax: 8.5,
    doMin: 5.0,
    bodMax: 3.0,
    turbidityMax: 10,
    coliformMax: 500
  };

  const SEASON_MULTIPLIERS = {
    "pre-monsoon": {
      label: "Pre-Monsoon (Low Flow / High Concentration)",
      doFactor: 0.9,
      bodFactor: 1.2,
      turbidityFactor: 0.85,
      coliformFactor: 1.25
    },
    "monsoon": {
      label: "Monsoon (High Runoff / High Turbidity)",
      doFactor: 1.05,
      bodFactor: 0.95,
      turbidityFactor: 1.85,
      coliformFactor: 1.15
    },
    "post-monsoon": {
      label: "Post-Monsoon (Baseline Current)",
      doFactor: 1.0,
      bodFactor: 1.0,
      turbidityFactor: 1.0,
      coliformFactor: 1.0
    }
  };

  const MONITORING_STATIONS = [
    {
      id: "bargi-dam",
      name: "Bargi Dam Reservoir",
      shortName: "Bargi Dam",
      zone: "Upstream Clean Baseline",
      riverKm: 0,
      lat: 22.9426,
      lng: 79.9212,
      ph: 7.4,
      do: 8.2,
      bod: 1.4,
      turbidity: 3.1,
      coliform: 45,
      temp: 23.5,
      sewerGapRisk: "Low",
      drainLoad: 0.05,
      primaryIssue: "Protected upstream reservoir; minimal urban discharge.",
      recommendedAction: "Maintain buffer-zone protection & periodic silt monitoring."
    },
    {
      id: "jamtara-ghat",
      name: "Jamtara Ghat",
      shortName: "Jamtara",
      zone: "Peri-Urban Transition",
      riverKm: 16,
      lat: 23.0760,
      lng: 79.9365,
      ph: 7.6,
      do: 7.4,
      bod: 2.3,
      turbidity: 6.8,
      coliform: 180,
      temp: 24.4,
      sewerGapRisk: "Low",
      drainLoad: 0.18,
      primaryIssue: "Mild agricultural runoff and seasonal bathing load.",
      recommendedAction: "Promote organic farming buffer strips along banks."
    },
    {
      id: "gwarighat",
      name: "Gwarighat (Main Sacred Ghat)",
      shortName: "Gwarighat",
      zone: "High-Footfall Urban Ghat",
      riverKm: 23,
      lat: 23.1125,
      lng: 79.9317,
      ph: 7.9,
      do: 6.1,
      bod: 4.2,
      turbidity: 14.5,
      coliform: 780,
      temp: 25.8,
      sewerGapRisk: "Medium",
      drainLoad: 0.52,
      primaryIssue: "High ritual organic waste, soap/detergent washing & partial greywater inflow.",
      recommendedAction: "Install floating trash barriers, bio-enzyme ritual bins & greywater traps."
    },
    {
      id: "tilwaraghat-drain",
      name: "Tilwaraghat & Drain Outfall",
      shortName: "Tilwaraghat",
      zone: "Critical Sewer-Gap Hotspot",
      riverKm: 29,
      lat: 23.1139,
      lng: 79.8886,
      ph: 8.3,
      do: 4.4,
      bod: 7.8,
      turbidity: 28.4,
      coliform: 2150,
      temp: 27.1,
      sewerGapRisk: "Critical",
      drainLoad: 0.92,
      primaryIssue: "Untreated urban drain diversion & unconnected household sewer clusters (NGT concern).",
      recommendedAction: "Urgent drain interception, diversion to STP & 100% sewer network hookup."
    },
    {
      id: "lamhetaghat",
      name: "Lamhetaghat",
      shortName: "Lamhetaghat",
      zone: "Mid-Downstream Stretch",
      riverKm: 35,
      lat: 23.1282,
      lng: 79.8390,
      ph: 7.8,
      do: 5.8,
      bod: 4.6,
      turbidity: 16.2,
      coliform: 920,
      temp: 26.2,
      sewerGapRisk: "Medium",
      drainLoad: 0.44,
      primaryIssue: "Downstream plume carryover from city drains and local solid waste.",
      recommendedAction: "Deploy riparian reed-bed phytoremediation & weekly ghat cleanup drives."
    },
    {
      id: "bhedaghat",
      name: "Bhedaghat (Dhuandhar Falls)",
      shortName: "Bhedaghat",
      zone: "Natural Re-aeration Zone",
      riverKm: 42,
      lat: 23.1318,
      lng: 79.8012,
      ph: 7.5,
      do: 7.6,
      bod: 2.8,
      turbidity: 8.4,
      coliform: 310,
      temp: 24.8,
      sewerGapRisk: "Low",
      drainLoad: 0.15,
      primaryIssue: "Natural waterfall turbulence boosts Dissolved Oxygen; tourism plastic risk.",
      recommendedAction: "Enforce strict plastic-free tourism zone & visitor waste kiosks."
    },
    {
      id: "khandari-nala",
      name: "Khandari / Urban Drain Confluence",
      shortName: "Khandari Nala",
      zone: "Untreated Tributary Hotspot",
      riverKm: 26,
      lat: 23.1445,
      lng: 79.9610,
      ph: 8.4,
      do: 3.9,
      bod: 9.2,
      turbidity: 34.0,
      coliform: 2800,
      temp: 27.9,
      sewerGapRisk: "Critical",
      drainLoad: 0.98,
      primaryIssue: "High BOD sewage bypass from incomplete sewer lines entering storm drain.",
      recommendedAction: "Install decentralized STP / bioremediation unit at drain mouth."
    }
  ];

  const RIVER_PATH_COORDS = [
    [22.9426, 79.9212],
    [23.0150, 79.9320],
    [23.0760, 79.9365],
    [23.1125, 79.9317],
    [23.1139, 79.8886],
    [23.1282, 79.8390],
    [23.1318, 79.8012]
  ];

  const POLLUTION_SOURCES = [
    { label: "Untreated Domestic Drains", percentage: 46, color: "#ff4d6d" },
    { label: "Ritual & Ghat Solid Waste", percentage: 24, color: "#ffb703" },
    { label: "Sewer Network Gaps", percentage: 19, color: "#fb8500" },
    { label: "Agricultural & Detergent Runoff", percentage: 11, color: "#38bdf8" }
  ];

  const INITIAL_REPORTS = [
    {
      id: "REP-1042",
      locationId: "tilwaraghat-drain",
      locationName: "Tilwaraghat & Drain Outfall",
      lat: 23.1139,
      lng: 79.8886,
      category: "Untreated Drain / Sewage",
      severity: "Critical",
      description: "Dark foamy drain water merging near western embankment with strong sewage odor.",
      reporter: "Aarav Verma",
      timestamp: "2026-12-07 17:40",
      status: "Verified Hotspot",
      confirmations: 14,
      image: null
    },
    {
      id: "REP-1041",
      locationId: "gwarighat",
      locationName: "Gwarighat (Main Sacred Ghat)",
      category: "Plastic & Ritual Waste",
      lat: 23.1125,
      lng: 79.9317,
      severity: "Moderate",
      description: "Plastic bags, flowers, and puja wrappers accumulated near steps after evening aarti.",
      reporter: "Priya Tiwari",
      timestamp: "2026-12-07 20:15",
      status: "Cleanup Queued",
      confirmations: 9,
      image: null
    },
    {
      id: "REP-1039",
      locationId: "khandari-nala",
      locationName: "Khandari / Urban Drain Confluence",
      lat: 23.1445,
      lng: 79.9610,
      category: "Untreated Drain / Sewage",
      severity: "Critical",
      description: "Bypassed storm drain discharging untreated wastewater continuously since morning.",
      reporter: "Civic Watch JBP",
      timestamp: "2026-12-06 11:05",
      status: "NGT Priority Flag",
      confirmations: 21,
      image: null
    }
  ];

  // Satellite Intelligence Dataset (Feature 4)
  const SATELLITE_ERAS = {
    "2020": {
      year: "2020 Baseline",
      vegCoverPct: 68.4,
      sedimentAreaHa: 14.2,
      urbanEncroachmentPct: 18.5,
      turbidityIndex: 0.24,
      summary: "Healthy riparian tree buffer around Lamhetaghat & Jamtara; low bank siltation."
    },
    "2023": {
      year: "2023 Mid-Period",
      vegCoverPct: 61.2,
      sedimentAreaHa: 21.8,
      urbanEncroachmentPct: 26.4,
      turbidityIndex: 0.38,
      summary: "Noticeable bank construction near Gwarighat and widening sediment plume at Tilwaraghat."
    },
    "2026": {
      year: "2026 Current Scan",
      vegCoverPct: 54.8,
      sedimentAreaHa: 29.6,
      urbanEncroachmentPct: 33.9,
      turbidityIndex: 0.51,
      summary: "Critical silt delta & organic plume near Tilwara drain; 13.6% vegetation loss since 2020."
    }
  };

  const SATELLITE_CHANGE_ZONES = [
    {
      id: "sat-tilwara",
      title: "Tilwaraghat Silt & Drain Plume",
      type: "Sedimentation + Sewage Plume",
      severity: "Critical",
      lat: 23.1139,
      lng: 79.8886,
      radiusMeters: 950,
      ndti: "+0.44 High Turbidity",
      ndviDelta: "-16% Vegetation Loss",
      landUseNote: "Visible grey-brown sediment fan extending 1.4 km downstream from drain confluence."
    },
    {
      id: "sat-gwarighat",
      title: "Gwarighat Riparian Encroachment",
      type: "Land-Use Change",
      severity: "Moderate",
      lat: 23.1125,
      lng: 79.9317,
      radiusMeters: 850,
      ndti: "+0.28 Moderate Silt",
      ndviDelta: "-19% Impervious Cover Rise",
      landUseNote: "Paved parking & commercial clusters replaced natural riverbank scrubland (2020–2026)."
    },
    {
      id: "sat-khandari",
      title: "Khandari Urban Catchment Runoff",
      type: "Impervious Urban Sprawl",
      severity: "Critical",
      lat: 23.1445,
      lng: 79.9610,
      radiusMeters: 1100,
      ndti: "+0.52 Heavy Suspended Load",
      ndviDelta: "-22% Green Buffer Loss",
      landUseNote: "Rapid housing growth without full sewer lines increases stormwater sediment & sewage runoff."
    },
    {
      id: "sat-bhedaghat",
      title: "Bhedaghat Gorge & Sandbank",
      type: "Sand Deposition Watch",
      severity: "Healthy",
      lat: 23.1318,
      lng: 79.8012,
      radiusMeters: 900,
      ndti: "+0.14 Clear Cascade",
      ndviDelta: "-3% Stable Cliffs",
      landUseNote: "Marble gorge remains stable; minor seasonal sandbar shift upstream of Dhuandhar."
    }
  ];

  function computeWQI(metrics) {
    const phDiff = Math.abs(metrics.ph - 7.3);
    const phScore = Math.max(0, 100 - phDiff * 35);
    const doScore = Math.min(100, Math.max(0, (metrics.do / 8.5) * 100));
    const bodScore = Math.max(0, 100 - (metrics.bod / 10) * 100);
    const turbScore = Math.max(0, 100 - (metrics.turbidity / 40) * 100);
    const coliScore = Math.max(0, 100 - (Math.log10(Math.max(10, metrics.coliform)) - 1.5) * 35);

    const weighted =
      doScore * 0.30 +
      bodScore * 0.25 +
      coliScore * 0.20 +
      turbScore * 0.15 +
      phScore * 0.10;

    return Math.round(Math.max(5, Math.min(99, weighted)));
  }

  function getHealthCategory(wqi) {
    if (wqi >= 75) return { label: "Healthy", className: "healthy", color: "#10b981" };
    if (wqi >= 50) return { label: "Moderate", className: "moderate", color: "#f59e0b" };
    return { label: "Critical", className: "critical", color: "#ef4444" };
  }

  global.NarmadaData = {
    CPCB_THRESHOLDS,
    SEASON_MULTIPLIERS,
    MONITORING_STATIONS,
    RIVER_PATH_COORDS,
    POLLUTION_SOURCES,
    INITIAL_REPORTS,
    SATELLITE_ERAS,
    SATELLITE_CHANGE_ZONES,
    computeWQI,
    getHealthCategory
  };
})(window);
