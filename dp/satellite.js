/**
 * Feature 4: Satellite Intelligence Module
 * Displays real satellite imagery of Narmada (Jabalpur), spectral overlays
 * (NDTI sedimentation, NDVI riparian vegetation, land-use change), and temporal analysis.
 */
(function (global) {
  let satMap = null;
  let satOverlayLayer = null;
  let activeSpectralMode = "true-color";
  let activeYear = "2026";

  function initSatelliteMap() {
    const container = document.getElementById("satelliteMap");
    if (!container || typeof L === "undefined" || satMap) return;

    satMap = L.map("satelliteMap", {
      center: [23.112, 79.890],
      zoom: 12,
      zoomControl: true
    });

    // Esri World Imagery (free high-res satellite tiles)
    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics",
        maxZoom: 18
      }
    ).addTo(satMap);

    // Subtle labels layer for ghat/road orientation
    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png",
      {
        attribution: "&copy; CARTO",
        maxZoom: 18,
        opacity: 0.75
      }
    ).addTo(satMap);

    satOverlayLayer = L.layerGroup().addTo(satMap);
    renderSatelliteOverlays();
  }

  function refreshSatelliteMapSize() {
    if (satMap) setTimeout(() => satMap.invalidateSize(), 160);
  }

  function renderSatelliteOverlays() {
    const { SATELLITE_ERAS, SATELLITE_CHANGE_ZONES, RIVER_PATH_COORDS } = global.NarmadaData;
    const era = SATELLITE_ERAS[activeYear] || SATELLITE_ERAS["2026"];

    // Update temporal KPI stats
    const vegEl = document.getElementById("satVegCover");
    const sedEl = document.getElementById("satSedimentArea");
    const encEl = document.getElementById("satEncroachment");
    const ndtiEl = document.getElementById("satNdtiIndex");
    const sumEl = document.getElementById("satEraSummary");

    if (vegEl) vegEl.textContent = `${era.vegCoverPct}%`;
    if (sedEl) sedEl.textContent = `${era.sedimentAreaHa} ha`;
    if (encEl) encEl.textContent = `${era.urbanEncroachmentPct}%`;
    if (ndtiEl) ndtiEl.textContent = `+${era.turbidityIndex}`;
    if (sumEl) sumEl.textContent = era.summary;

    // Render change-zone cards
    const cardsEl = document.getElementById("satChangeCards");
    if (cardsEl) {
      cardsEl.innerHTML = SATELLITE_CHANGE_ZONES.map((z) => {
        const cls = z.severity === "Critical" ? "critical" : z.severity === "Moderate" ? "moderate" : "healthy";
        return `
          <button class="sat-zone-card ${cls}" data-sat-fly="${z.id}">
            <div class="sat-zone-top">
              <strong>${z.title}</strong>
              <span class="status-pill ${cls}">${z.type}</span>
            </div>
            <div class="sat-zone-indices">
              <span>${z.ndti}</span>
              <span>${z.ndviDelta}</span>
            </div>
            <p>${z.landUseNote}</p>
          </button>
        `;
      }).join("");
    }

    if (!satOverlayLayer || typeof L === "undefined") return;
    satOverlayLayer.clearLayers();

    // River center trace
    L.polyline(RIVER_PATH_COORDS, {
      color: activeSpectralMode === "ndti" ? "#f59e0b" : "#22d3ee",
      weight: 3,
      opacity: 0.75,
      dashArray: "6 6"
    }).addTo(satOverlayLayer);

    const yearScale = activeYear === "2020" ? 0.65 : activeYear === "2023" ? 0.85 : 1.08;

    SATELLITE_CHANGE_ZONES.forEach((zone) => {
      let fill = "#22d3ee";
      let stroke = "#22d3ee";
      let fillOpacity = 0.22;

      if (activeSpectralMode === "ndti") {
        fill = zone.severity === "Critical" ? "#ef4444" : zone.severity === "Moderate" ? "#f59e0b" : "#10b981";
        stroke = fill;
        fillOpacity = 0.42;
      } else if (activeSpectralMode === "ndvi") {
        fill = zone.severity === "Healthy" ? "#10b981" : "#f97316";
        stroke = fill;
        fillOpacity = 0.36;
      } else if (activeSpectralMode === "landuse") {
        fill = zone.severity === "Critical" ? "#a855f7" : zone.severity === "Moderate" ? "#ec4899" : "#38bdf8";
        stroke = fill;
        fillOpacity = 0.35;
      }

      const circle = L.circle([zone.lat, zone.lng], {
        radius: zone.radiusMeters * yearScale,
        color: stroke,
        weight: 2,
        fillColor: fill,
        fillOpacity
      });

      circle.bindPopup(`
        <div style="min-width:210px;font-family:'Plus Jakarta Sans',sans-serif;">
          <span style="font-size:10px;text-transform:uppercase;color:#22d3ee;font-weight:700;">Satellite Scan · ${era.year}</span><br/>
          <strong>${zone.title}</strong><br/>
          <div>Spectral: <strong>${zone.ndti}</strong></div>
          <div>Vegetation: <strong>${zone.ndviDelta}</strong></div>
          <p style="font-size:11px;margin-top:6px;color:#cbd5e1;">${zone.landUseNote}</p>
        </div>
      `);
      circle.addTo(satOverlayLayer);
    });
  }

  function setupSatelliteControls() {
    document.querySelectorAll("[data-sat-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSpectralMode = btn.dataset.satMode;
        document.querySelectorAll("[data-sat-mode]").forEach((b) => b.classList.toggle("active", b === btn));
        renderSatelliteOverlays();
      });
    });

    document.querySelectorAll("[data-sat-year]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeYear = btn.dataset.satYear;
        document.querySelectorAll("[data-sat-year]").forEach((b) => b.classList.toggle("active", b === btn));
        renderSatelliteOverlays();
      });
    });

    const cardsEl = document.getElementById("satChangeCards");
    if (cardsEl) {
      cardsEl.addEventListener("click", (e) => {
        const card = e.target.closest("[data-sat-fly]");
        if (!card || !satMap) return;
        const zone = global.NarmadaData.SATELLITE_CHANGE_ZONES.find((z) => z.id === card.dataset.satFly);
        if (zone) {
          satMap.flyTo([zone.lat, zone.lng], 14, { duration: 0.9 });
        }
      });
    }
  }

  global.NarmadaSatellite = {
    initSatelliteMap,
    refreshSatelliteMapSize,
    renderSatelliteOverlays,
    setupSatelliteControls
  };
})(window);
