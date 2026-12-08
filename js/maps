(function (global) {
  let mapInstance = null;
  let markerLayer = null;

  function initMap(onCoordinatePick) {
    const container = document.getElementById("narmadaMap");
    if (!container || typeof L === "undefined" || mapInstance) return;
    const { RIVER_PATH_COORDS } = global.NarmadaData;

    mapInstance = L.map("narmadaMap", {
      center: [23.092, 79.892],
      zoom: 11,
      zoomControl: true
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: "&copy; OpenStreetMap &copy; CARTO",
      maxZoom: 18
    }).addTo(mapInstance);

    L.polyline(RIVER_PATH_COORDS, {
      color: "#22d3ee",
      weight: 4,
      opacity: 0.72,
      dashArray: "8 6"
    }).addTo(mapInstance);

    markerLayer = L.layerGroup().addTo(mapInstance);

    mapInstance.on("click", (e) => {
      const lat = e.latlng.lat.toFixed(4);
      const lng = e.latlng.lng.toFixed(4);
      if (typeof onCoordinatePick === "function") onCoordinatePick(lat, lng);
      L.popup()
        .setLatLng(e.latlng)
        .setContent(`<strong>Pinned Location</strong><br/>Coords: ${lat}, ${lng}<br/><em>Copied to Pollution Report form!</em>`)
        .openOn(mapInstance);
    });
  }

  function refreshMapSize() {
    if (mapInstance) setTimeout(() => mapInstance.invalidateSize(), 150);
  }

  function updateMapMarkers(stations, reports) {
    if (!markerLayer || typeof L === "undefined") return;
    const { getHealthCategory } = global.NarmadaData;
    markerLayer.clearLayers();

    stations.forEach((st) => {
      const health = getHealthCategory(st.wqi);
      const radius = health.className === "critical" ? 13 : 10;

      const marker = L.circleMarker([st.lat, st.lng], {
        radius,
        color: "#ffffff",
        weight: 1.5,
        fillColor: health.color,
        fillOpacity: 0.9
      });

      marker.bindPopup(`
        <div style="min-width:210px;font-family:'Plus Jakarta Sans',sans-serif;">
          <strong style="font-size:14px;color:#22d3ee;">${st.name}</strong><br/>
          <span style="font-size:11px;color:#94a9c9;">${st.zone}</span>
          <hr style="border-color:rgba(255,255,255,0.1);margin:6px 0;"/>
          <div>WQI: <strong>${st.wqi}/100</strong> (${health.label})</div>
          <div>DO: <strong>${st.do} mg/L</strong> · BOD: <strong>${st.bod} mg/L</strong></div>
          <div>Sewer Gap Risk: <strong style="color:${health.color}">${st.sewerGapRisk}</strong></div>
          <p style="font-size:11px;margin-top:6px;color:#cbd5e1;">${st.primaryIssue}</p>
        </div>
      `);
      marker.addTo(markerLayer);
    });

    reports.forEach((rep) => {
      if (!rep.lat || !rep.lng) return;
      const pin = L.circleMarker([Number(rep.lat), Number(rep.lng)], {
        radius: 7,
        color: "#031520",
        weight: 1.5,
        fillColor: "#22d3ee",
        fillOpacity: 0.95
      });

      pin.bindPopup(`
        <div style="min-width:190px;font-family:'Plus Jakarta Sans',sans-serif;">
          <span style="font-size:10px;text-transform:uppercase;color:#22d3ee;font-weight:700;">Citizen Report · ${rep.id}</span><br/>
          <strong>${rep.locationName}</strong><br/>
          <div>Type: ${rep.category}</div>
          <div>Severity: <strong>${rep.severity}</strong></div>
          <p style="font-size:11px;margin-top:5px;color:#cbd5e1;">${rep.description}</p>
        </div>
      `);
      pin.addTo(markerLayer);
    });
  }

  global.NarmadaMap = { initMap, refreshMapSize, updateMapMarkers };
})(window);
