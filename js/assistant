(function (global) {
  function generateAssistantReply(userText, context) {
    const q = userText.toLowerCase().trim();
    const { stations, reports, overallWqi, seasonLabel } = context;

    const sortedByWorst = [...stations].sort((a, b) => a.wqi - b.wqi);
    const worst = sortedByWorst[0];
    const cleanest = sortedByWorst[sortedByWorst.length - 1];
    const criticalList = stations.filter((s) => s.wqi < 50);

    if (q.includes("predict") || q.includes("forecast") || q.includes("24") || q.includes("48") || q.includes("72") || q.includes("future")) {
      return `Our **AI Pollution Prediction Engine** forecasts 24h, 48h, and 72h WQI trajectories! Currently **${worst.name}** shows the highest 48–72h contamination risk if drain accumulation continues. Open the **AI Prediction Engine** tab to test Festival Surge or Low-Flow forecast scenarios.`;
    }

    if (q.includes("twin") || q.includes("3d") || q.includes("2d") || q.includes("plume")) {
      return `The **Narmada Digital Twin** simulates real-time water flow and pollution dispersion from Bargi Dam to Bhedaghat in 2D and 2.5D Isometric views. Toggle clean-up scenarios inside the Digital Twin tab to watch red drain plumes shrink in real time!`;
    }

    if (q.includes("satellite") || q.includes("sediment") || q.includes("land") || q.includes("ndvi") || q.includes("ndti")) {
      return `The **Satellite Intelligence Module** tracks 2020–2026 changes along Jabalpur's Narmada banks: riparian vegetation declined by **13.6%** while sedimentation area expanded to **29.6 ha** near Tilwaraghat & Khandari. Switch between True Color, NDTI Turbidity, and NDVI Vegetation overlays in the Satellite tab.`;
    }

    if (q.includes("polluted") || q.includes("worst") || q.includes("hotspot") || q.includes("ganda") || q.includes("kaunsa")) {
      const names = criticalList.length
        ? criticalList.map((s) => `${s.name} (WQI ${s.wqi})`).join(", ")
        : "No critical hotspots under current simulation!";
      return `Under "${seasonLabel}", the most stressed zone is **${worst.name}** with a WQI of **${worst.wqi}/100** (DO: ${worst.do} mg/L, BOD: ${worst.bod} mg/L). Reason: ${worst.primaryIssue} Current critical hotspots: ${names}.`;
    }

    if (q.includes("clean") || q.includes("best") || q.includes("safe") || q.includes("bhedaghat") || q.includes("bargi")) {
      return `The cleanest stretch right now is **${cleanest.name}** (WQI **${cleanest.wqi}/100**, DO: ${cleanest.do} mg/L). Also note how **Bhedaghat (Dhuandhar Falls)** naturally re-aerates the river via waterfall turbulence, helping Dissolved Oxygen recover downstream.`;
    }

    if (q.includes("wqi") || q.includes("health") || q.includes("score") || q.includes("status") || q.includes("current")) {
      return `The current Virtual Narmada Health Index across 7 Jabalpur stations is **${overallWqi}/100**, with **${reports.length} citizen pollution reports** logged. Try adjusting the **Drain Treatment Simulator** or **Digital Twin** clean-up toggles to see recovery impact!`;
    }

    if (q.includes("ngt") || q.includes("drain") || q.includes("sewer") || q.includes("jabalpur") || q.includes("nala")) {
      return `In Jabalpur, a joint committee report to the **National Green Tribunal (NGT)** flagged gaps in household sewer connections and diversion of urban storm drains carrying untreated sewage into Narmada tributaries (especially near **Tilwaraghat** and **Khandari Nala**). Intercepting those drains and routing them to STPs yields the biggest jump in WQI.`;
    }

    if (q.includes("bod") || q.includes("do") || q.includes("oxygen") || q.includes("ph") || q.includes("coliform") || q.includes("turbidity")) {
      return `Here is a quick guide to CPCB Class B (Bathing Safe) standards:\n• **Dissolved Oxygen (DO ≥ 5.0 mg/L):** Essential for aquatic life; drops when sewage decomposes.\n• **BOD (≤ 3.0 mg/L):** Higher BOD means heavy organic/sewage pollution consuming oxygen.\n• **pH (6.5 – 8.5):** Neutral balance; industrial/soap waste shifts it higher.\n• **Fecal Coliform (≤ 500 MPN/100ml):** Indicates untreated sewage contamination.`;
    }

    if (q.includes("citizen") || q.includes("help") || q.includes("save") || q.includes("protect") || q.includes("bachaye") || q.includes("kya kare")) {
      return `Citizens can protect Narmada in 4 high-impact ways:\n1. **Report untreated drains & dumping** using our *Report Pollution* tab.\n2. **Keep ghats plastic-free** — use leaf bowls instead of polythene at Gwarighat.\n3. **Stop detergent/vehicle washing** on riverbanks.\n4. **Ensure household sewer hookup** instead of connecting greywater to storm drains.`;
    }

    if (q.includes("report") || q.includes("submit") || q.includes("complain")) {
      return `To report pollution: open **Report Pollution** (or click any spot on the **Hotspot Map** to auto-fill coordinates), choose the pollution type & severity, optionally attach a photo, and click **Submit & Pin to Map**.`;
    }

    return `I'm **Narmada Mitra**, your River Conservation Assistant! Right now Narmada's Jabalpur stretch WQI is **${overallWqi}/100** (${worst.name} needs priority action). Ask me about:\n• *"Predict pollution for the next 72 hours"*\n• *"Explain the Narmada Digital Twin"*\n• *"What did Satellite Intelligence detect?"*\n• *"Which ghat is most polluted right now?"*`;
  }

  global.NarmadaAssistant = { generateAssistantReply };
})(window);
