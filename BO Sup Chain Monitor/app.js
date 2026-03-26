const STORAGE_KEY = "bulb-onion-supply-chain-monitor-state";

const defaultState = {
  seasonStatus: "Main harvest window active",
  participatingFarmers: 148,
  monitoredTonnes: 426,
  lossRate: 7.8,
  farmerShare: 41,
  storageHumidity: 78,
  crateUtilization: 88,
  transitDelayHours: 5,
  farmGatePrice: 0.31,
  wholesalePrice: 0.54,
  retailPrice: 0.76,
  stockCoverDays: 5.6,
  priceTrend: [0.28, 0.29, 0.3, 0.32, 0.31, 0.33, 0.31],
  lossTrend: [9.2, 8.9, 8.7, 8.5, 8.2, 8.0, 7.8],
  farmers: [
    { name: "Martha Oloo", village: "Kisoko", volumeTonnes: 4.2, grade: "Grade A", farmGatePrice: 0.32, coop: "Sunrise Growers" },
    { name: "Daniel Kibet", village: "Kapsara", volumeTonnes: 3.4, grade: "Grade B", farmGatePrice: 0.3, coop: "North Ridge Coop" },
    { name: "Amina Yusuf", village: "Buwanda", volumeTonnes: 5.1, grade: "Mixed", farmGatePrice: 0.31, coop: "Sunrise Growers" }
  ],
  coops: [
    { name: "Sunrise Growers", hub: "Makueni Hub", memberCount: 46, storedTonnes: 22.5, storageStatus: "Watch", market: "Central Wholesale Yard" },
    { name: "North Ridge Coop", hub: "Eldoret Link", memberCount: 33, storedTonnes: 17.8, storageStatus: "Stable", market: "Regional Retail Market" }
  ]
};

const numericFields = [
  "participatingFarmers",
  "monitoredTonnes",
  "lossRate",
  "farmerShare",
  "storageHumidity",
  "crateUtilization",
  "transitDelayHours",
  "farmGatePrice",
  "wholesalePrice",
  "retailPrice",
  "stockCoverDays"
];

let state = loadState();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved ? { ...defaultState, ...saved } : { ...defaultState };
  } catch (error) {
    return { ...defaultState };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatNumber(value, digits = 0) {
  return Number(value).toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
}

function formatCurrency(value) {
  return `$${Number(value).toFixed(2)}/kg`;
}

function parseSeries(text, fallback) {
  const values = text
    .split(",")
    .map((value) => Number.parseFloat(value.trim()))
    .filter((value) => Number.isFinite(value));
  return values.length >= 2 ? values : fallback;
}

function getTrendDirection(current, previous) {
  const base = Math.max(previous, 0.01);
  const delta = ((current - previous) / base) * 100;
  if (current > previous) {
    return { trend: "up", label: `+${delta.toFixed(1)}% this week` };
  }
  if (current < previous) {
    return { trend: "down", label: `${delta.toFixed(1)}% this week` };
  }
  return { trend: "flat", label: "No material weekly change" };
}

function getRiskSummary() {
  const warnings = [
    state.storageHumidity >= 75,
    state.crateUtilization >= 85,
    state.transitDelayHours >= 4,
    state.lossRate >= 9
  ].filter(Boolean).length;

  if (warnings === 0) {
    return "Chain stable across monitored segments";
  }
  if (warnings === 1) {
    return "1 watchpoint needs intervention";
  }
  return `${warnings} watchpoints need intervention`;
}

function getFarmerVolumeTotal() {
  return state.farmers.reduce((sum, farmer) => sum + Number(farmer.volumeTonnes), 0);
}

function getCoopStoredTotal() {
  return state.coops.reduce((sum, coop) => sum + Number(coop.storedTonnes), 0);
}

function deriveDashboardData() {
  const priceTrendInfo = getTrendDirection(state.priceTrend[state.priceTrend.length - 1], state.priceTrend[0]);
  const lossTrendInfo = getTrendDirection(state.lossTrend[state.lossTrend.length - 1], state.lossTrend[0]);
  const storageStatus = state.storageHumidity >= 75 ? "critical" : state.storageHumidity >= 68 ? "watch" : "good";
  const collectionStatus = state.crateUtilization >= 85 ? "watch" : "good";
  const transportStatus = state.transitDelayHours >= 4 ? "watch" : "good";
  const farmerVolume = getFarmerVolumeTotal();
  const coopVolume = getCoopStoredTotal();

  return {
    summary: {
      season: state.seasonStatus,
      risk: getRiskSummary(),
      metrics: [
        { label: "Participating farmers", value: formatNumber(state.participatingFarmers), note: `${state.farmers.length} named farmer records saved` },
        { label: "Onions in monitored flow", value: `${formatNumber(state.monitoredTonnes, 1)} t`, note: `${formatNumber(farmerVolume, 1)} t mapped at farmer level` },
        { label: "Post-harvest loss rate", value: `${formatNumber(state.lossRate, 1)}%`, note: state.lossRate <= 9 ? "within operating threshold" : "above preferred threshold" },
        { label: "Average farmer share", value: `${formatNumber(state.farmerShare, 1)}%`, note: `${formatNumber(coopVolume, 1)} t currently logged in co-op stores` }
      ]
    },
    journey: [
      {
        name: "Small-Scale Farmer",
        meta: "Field harvest, grading, curing setup",
        detail: `${state.farmers.length} registered farmers are contributing ${formatNumber(farmerVolume, 1)} tracked tonnes.`,
        status: state.lossRate > 9 ? "watch" : "good",
        statusLabel: state.lossRate > 9 ? "Loss pressure" : "On track"
      },
      {
        name: "Village Collection",
        meta: "Aggregation by agent or cooperative",
        detail: `${state.coops.length} active co-ops are balancing incoming farmer volume.`,
        status: collectionStatus,
        statusLabel: collectionStatus === "watch" ? "Capacity watch" : "Balanced"
      },
      {
        name: "Drying & Storage",
        meta: "Ventilated curing sheds and bulk stores",
        detail: `Storage humidity is ${formatNumber(state.storageHumidity, 1)}% across monitored bulk stores.`,
        status: storageStatus,
        statusLabel: storageStatus === "critical" ? "Humidity risk" : storageStatus === "watch" ? "Watch humidity" : "Controlled"
      },
      {
        name: "Transport",
        meta: "Route, transit time, handling discipline",
        detail: `Current monitored transit delay is ${formatNumber(state.transitDelayHours, 1)} hours on the busiest lane.`,
        status: transportStatus,
        statusLabel: transportStatus === "watch" ? "Delayed" : "Moving cleanly"
      },
      {
        name: "Wholesale Hub",
        meta: "Volume balancing, auction, market fees",
        detail: `Wholesale price is ${formatCurrency(state.wholesalePrice)} against farm gate at ${formatCurrency(state.farmGatePrice)}.`,
        status: state.wholesalePrice >= state.farmGatePrice * 1.55 ? "good" : "watch",
        statusLabel: state.wholesalePrice >= state.farmGatePrice * 1.55 ? "Demand firm" : "Margin pressure"
      },
      {
        name: "Final Market",
        meta: "Retail traders, open-air stalls, food service",
        detail: `Retail channels are carrying about ${formatNumber(state.stockCoverDays, 1)} days of marketable stock.`,
        status: state.stockCoverDays < 4.5 ? "watch" : "good",
        statusLabel: state.stockCoverDays < 4.5 ? "Stock tight" : "Selling steadily"
      }
    ],
    alerts: [
      {
        severity: storageStatus,
        title: `Storage humidity at ${formatNumber(state.storageHumidity, 1)}%`,
        meta: "Drying & Storage",
        body: storageStatus === "critical"
          ? "Rot risk is elevated. Increase airflow, restack onions, and isolate damp lots today."
          : storageStatus === "watch"
            ? "Humidity is drifting upward. Inspect vents and review stack density."
            : "Storage environment is within acceptable range."
      },
      {
        severity: collectionStatus,
        title: `Collection center utilization at ${formatNumber(state.crateUtilization, 1)}%`,
        meta: "Village Collection",
        body: collectionStatus === "watch"
          ? "Dispatch empty crates or stagger farmer deliveries before queues form."
          : "Collection capacity remains healthy for current farmer intake."
      },
      {
        severity: transportStatus,
        title: `Transit delay holding at ${formatNumber(state.transitDelayHours, 1)} hours`,
        meta: "Transport",
        body: transportStatus === "watch"
          ? "Notify buyers and protect unloading slots to avoid dwell losses."
          : "Current route timing is supporting fresh market commitments."
      },
      {
        severity: state.lossRate > 9 ? "watch" : "good",
        title: `Post-harvest loss trending ${lossTrendInfo.trend === "down" ? "down" : lossTrendInfo.trend === "up" ? "up" : "flat"}`,
        meta: "Small-Scale Farmer",
        body: `Seven-day loss pattern moved from ${formatNumber(state.lossTrend[0], 1)}% to ${formatNumber(state.lossTrend[state.lossTrend.length - 1], 1)}%.`
      }
    ],
    markets: [
      {
        label: "Farm-gate price",
        value: formatCurrency(state.farmGatePrice),
        trend: priceTrendInfo.trend,
        trendLabel: priceTrendInfo.label,
        note: "Primary signal for smallholder earnings at farm exit."
      },
      {
        label: "Wholesale price",
        value: formatCurrency(state.wholesalePrice),
        trend: state.wholesalePrice >= state.farmGatePrice ? "up" : "down",
        trendLabel: `${formatNumber(((state.wholesalePrice - state.farmGatePrice) / Math.max(state.farmGatePrice, 0.01)) * 100, 1)}% spread vs farm gate`,
        note: "Reflects auction strength and buyer depth."
      },
      {
        label: "Retail price",
        value: formatCurrency(state.retailPrice),
        trend: state.retailPrice >= state.wholesalePrice ? "up" : "flat",
        trendLabel: `${formatNumber(((state.retailPrice - state.wholesalePrice) / Math.max(state.wholesalePrice, 0.01)) * 100, 1)}% spread vs wholesale`,
        note: "Consumer-facing price pressure in final markets."
      },
      {
        label: "Marketable stock cover",
        value: `${formatNumber(state.stockCoverDays, 1)} days`,
        trend: state.stockCoverDays < 5 ? "down" : "flat",
        trendLabel: state.stockCoverDays < 5 ? "Lean stock buffer" : "Comfortable stock buffer",
        note: "Shorter cover can help price, but only if losses stay controlled."
      }
    ],
    stages: [
      {
        name: "Farm Production",
        score: Math.max(45, Math.min(98, Math.round(100 - state.lossRate * 1.5))),
        volume: `${formatNumber(state.monitoredTonnes * 0.38, 1)} t harvested`,
        quality: `Farmer share: ${formatNumber(state.farmerShare, 1)}%`,
        risk: state.lossRate > 9 ? "Moderate risk" : "Low risk",
        owner: "Lead farmers and field officers"
      },
      {
        name: "Aggregation",
        score: Math.max(40, Math.min(96, Math.round(100 - (state.crateUtilization - 60)))),
        volume: `${formatNumber(state.monitoredTonnes * 0.29, 1)} t assembled`,
        quality: `${state.coops.length} co-op hubs active`,
        risk: collectionStatus === "watch" ? "Moderate risk" : "Low risk",
        owner: "Village buyers and cooperatives"
      },
      {
        name: "Storage",
        score: Math.max(25, Math.min(95, Math.round(100 - (state.storageHumidity - 40) * 1.4))),
        volume: `${formatNumber(state.monitoredTonnes * 0.18, 1)} t under cure`,
        quality: `Humidity: ${formatNumber(state.storageHumidity, 1)}%`,
        risk: storageStatus === "critical" ? "High risk" : storageStatus === "watch" ? "Moderate risk" : "Low risk",
        owner: "Store managers"
      },
      {
        name: "Logistics",
        score: Math.max(35, Math.min(95, Math.round(92 - state.transitDelayHours * 4))),
        volume: `${formatNumber(state.monitoredTonnes * 0.09, 1)} t in transit`,
        quality: `Delay: ${formatNumber(state.transitDelayHours, 1)}h`,
        risk: transportStatus === "watch" ? "Moderate risk" : "Low risk",
        owner: "Transport coordinators"
      },
      {
        name: "Wholesale",
        score: Math.max(50, Math.min(97, Math.round(65 + state.wholesalePrice * 35))),
        volume: `${formatNumber(state.monitoredTonnes * 0.23, 1)} t sold this cycle`,
        quality: `Price: ${formatCurrency(state.wholesalePrice)}`,
        risk: state.wholesalePrice >= state.farmGatePrice * 1.55 ? "Low risk" : "Moderate risk",
        owner: "Market agents"
      },
      {
        name: "Final Market",
        score: Math.max(45, Math.min(95, Math.round(72 + state.stockCoverDays * 2))),
        volume: `${formatNumber(state.monitoredTonnes * 0.07, 1)} t in retail channels`,
        quality: `Retail: ${formatCurrency(state.retailPrice)}`,
        risk: state.stockCoverDays < 4.5 ? "Moderate risk" : "Low risk",
        owner: "Retail traders"
      }
    ],
    shipments: [
      {
        route: "Village Cluster A -> Central Wholesale Yard",
        meta: `${formatNumber(state.monitoredTonnes * 0.042, 1)} t | Truck BO-17 | ETA ${state.transitDelayHours > 0 ? `delayed by ${formatNumber(state.transitDelayHours, 1)}h` : "on time"}`,
        note: `Priority load includes onions from roughly ${Math.max(12, Math.round(state.participatingFarmers * 0.18))} smallholders.`
      },
      {
        route: "Cooperative Store -> Regional Retail Market",
        meta: `${formatNumber(state.monitoredTonnes * 0.021, 1)} t | Truck BO-22 | ${state.storageHumidity >= 75 ? "dispatch under quality watch" : "on schedule"}`,
        note: `${state.coops.length} co-op records are feeding route planning.`
      },
      {
        route: "Shed 4 -> Emergency Drying Facility",
        meta: `${formatNumber(state.monitoredTonnes * 0.014, 1)} t | Transfer planned | ${state.storageHumidity >= 75 ? "Pending dispatch" : "Standby only"}`,
        note: "Used when storage conditions threaten shelf life."
      }
    ],
    actions: [
      {
        title: "Stabilize storage conditions",
        meta: "Owner: Storage team | Deadline: March 26, 2026 4:00 PM",
        note: storageStatus === "critical"
          ? "Ventilate immediately, restack bags, and isolate any damp onions before evening."
          : "Keep airflow and stack spacing on the inspection schedule."
      },
      {
        title: "Balance collection throughput",
        meta: "Owner: Aggregation coordinator | Deadline: March 26, 2026 1:00 PM",
        note: collectionStatus === "watch"
          ? "Move more empty crates and split arrivals across nearby collection points."
          : "Current collection footprint is sufficient, but maintain crate rotation."
      },
      {
        title: "Protect market arrivals",
        meta: "Owner: Transport desk | Deadline: Immediate",
        note: transportStatus === "watch"
          ? "Alert wholesale buyers to revised arrival time and preserve unloading priority."
          : "Maintain current route timing and load handling discipline."
      }
    ]
  };
}

function renderMetrics(data) {
  document.getElementById("hero-metrics").innerHTML = data.summary.metrics.map((metric) => `
    <article class="metric-card">
      <div class="metric-label">${metric.label}</div>
      <div class="metric-value">${metric.value}</div>
      <div class="metric-label">${metric.note}</div>
    </article>
  `).join("");
  document.getElementById("season-pill").textContent = data.summary.season;
  document.getElementById("risk-pill").textContent = data.summary.risk;
}

function renderJourney(data) {
  document.getElementById("journey-track").innerHTML = data.journey.map((stage, index) => `
    <article class="journey-step">
      <div class="journey-index">${index + 1}</div>
      <h3 class="journey-name">${stage.name}</h3>
      <div class="journey-meta">${stage.meta}</div>
      <p>${stage.detail}</p>
      <span class="journey-status status-${stage.status}">${stage.statusLabel}</span>
    </article>
  `).join("");
}

function renderAlerts(data) {
  document.getElementById("alerts-list").innerHTML = data.alerts.map((alert) => `
    <article class="alert-card ${alert.severity}">
      <h3 class="alert-title">${alert.title}</h3>
      <div class="alert-meta">${alert.meta}</div>
      <p>${alert.body}</p>
    </article>
  `).join("");
}

function renderMarkets(data) {
  document.getElementById("market-grid").innerHTML = data.markets.map((market) => `
    <article class="market-card">
      <div class="metric-label">${market.label}</div>
      <div class="market-value">${market.value}</div>
      <span class="trend ${market.trend}">${market.trendLabel}</span>
      <p>${market.note}</p>
    </article>
  `).join("");
}

function renderStages(data) {
  document.getElementById("stage-grid").innerHTML = data.stages.map((stage) => `
    <article class="stage-card">
      <div>
        <h3 class="stage-name">${stage.name}</h3>
        <div class="stage-meta">${stage.owner}</div>
      </div>
      <div class="progress-row">
        <div class="progress-labels">
          <span>Performance score</span>
          <span>${stage.score}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${stage.score}%"></div>
        </div>
      </div>
      <div class="detail-row">
        <strong>${stage.volume}</strong>
        <span>Volume</span>
      </div>
      <div class="detail-row">
        <strong>${stage.quality}</strong>
        <span>Quality</span>
      </div>
      <div class="detail-row">
        <strong>${stage.risk}</strong>
        <span>Risk level</span>
      </div>
    </article>
  `).join("");
}

function renderShipments(data) {
  document.getElementById("shipment-list").innerHTML = data.shipments.map((shipment) => `
    <article class="shipment-card">
      <h3 class="shipment-route">${shipment.route}</h3>
      <div class="shipment-meta">${shipment.meta}</div>
      <p>${shipment.note}</p>
    </article>
  `).join("");
}

function renderActions(data) {
  document.getElementById("actions-list").innerHTML = data.actions.map((action) => `
    <article class="action-card">
      <h3 class="action-title">${action.title}</h3>
      <div class="action-meta">${action.meta}</div>
      <p>${action.note}</p>
    </article>
  `).join("");
}

function createLinePath(points) {
  return points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
}

function renderMultiSeriesChart(containerId, config) {
  const width = 640;
  const height = 260;
  const padding = { top: 18, right: 16, bottom: 34, left: 40 };
  const allValues = config.series.flatMap((item) => item.values);
  const minValue = Math.min(...allValues);
  const maxValue = Math.max(...allValues);
  const yMin = minValue === maxValue ? minValue - 1 : minValue;
  const yMax = minValue === maxValue ? maxValue + 1 : maxValue;
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const pointCount = Math.max(...config.series.map((item) => item.values.length));

  const gridLines = Array.from({ length: 4 }, (_, index) => {
    const y = padding.top + (chartHeight / 3) * index;
    return `<line class="chart-grid-line" x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}"></line>`;
  }).join("");

  const xLabels = Array.from({ length: pointCount }, (_, index) => {
    const x = padding.left + (chartWidth / Math.max(pointCount - 1, 1)) * index;
    return `<text class="chart-label" x="${x}" y="${height - 10}" text-anchor="middle">D${index + 1}</text>`;
  }).join("");

  const yLabels = [yMax, (yMax + yMin) / 2, yMin].map((value, index) => {
    const y = padding.top + (chartHeight / 2) * index;
    return `<text class="chart-axis" x="${padding.left - 10}" y="${y + 4}" text-anchor="end">${value.toFixed(1)}</text>`;
  }).join("");

  const seriesMarkup = config.series.map((item) => {
    const points = item.values.map((value, index) => {
      const x = padding.left + (chartWidth / Math.max(item.values.length - 1, 1)) * index;
      const y = padding.top + chartHeight - ((value - yMin) / (yMax - yMin)) * chartHeight;
      return { x, y, value };
    });

    return `
      <path class="chart-line" d="${createLinePath(points)}" stroke="${item.color}"></path>
      ${points.map((point) => `
        <circle class="chart-point" cx="${point.x}" cy="${point.y}" r="5" fill="${item.color}">
          <title>${item.label}: ${point.value.toFixed(2)}</title>
        </circle>
      `).join("")}
    `;
  }).join("");

  document.getElementById(containerId).innerHTML = `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${config.label}">
      ${gridLines}
      ${seriesMarkup}
      ${xLabels}
      ${yLabels}
    </svg>
    <div class="legend-row">${config.series.map((item) => `
      <span><span class="legend-swatch" style="background:${item.color}"></span>${item.label}</span>
    `).join("")}</div>
  `;
}

function renderCharts() {
  renderMultiSeriesChart("price-chart", {
    label: "Price trend over seven days",
    series: [
      { label: "Farm gate", color: "#bc5b22", values: state.priceTrend },
      { label: "Wholesale", color: "#2f7d4f", values: state.priceTrend.map((value) => value + (state.wholesalePrice - state.farmGatePrice)) },
      { label: "Retail", color: "#8b3f18", values: state.priceTrend.map((value) => value + (state.retailPrice - state.farmGatePrice)) }
    ]
  });

  renderMultiSeriesChart("loss-chart", {
    label: "Loss trend over seven days",
    series: [
      { label: "Loss rate", color: "#b64032", values: state.lossTrend }
    ]
  });
}

function renderFarmersTable() {
  const body = document.getElementById("farmers-table-body");
  if (state.farmers.length === 0) {
    body.innerHTML = `<tr class="empty-row"><td colspan="6">No farmer records added yet.</td></tr>`;
    return;
  }

  body.innerHTML = state.farmers.map((farmer) => `
    <tr>
      <td>${farmer.name}</td>
      <td>${farmer.village}</td>
      <td>${formatNumber(farmer.volumeTonnes, 1)} t</td>
      <td>${farmer.grade}</td>
      <td>${formatCurrency(farmer.farmGatePrice)}</td>
      <td>${farmer.coop}</td>
    </tr>
  `).join("");
}

function renderCoopsTable() {
  const body = document.getElementById("coops-table-body");
  if (state.coops.length === 0) {
    body.innerHTML = `<tr class="empty-row"><td colspan="6">No co-op records added yet.</td></tr>`;
    return;
  }

  body.innerHTML = state.coops.map((coop) => `
    <tr>
      <td>${coop.name}</td>
      <td>${coop.hub}</td>
      <td>${formatNumber(coop.memberCount)}</td>
      <td>${formatNumber(coop.storedTonnes, 1)} t</td>
      <td>${coop.storageStatus}</td>
      <td>${coop.market}</td>
    </tr>
  `).join("");
}

function buildRouteSvg() {
  const farmerNodes = state.farmers.slice(0, 4).map((farmer, index) => ({
    x: 90,
    y: 70 + index * 55,
    label: farmer.name,
    color: "#2f7d4f"
  }));

  const coopNodes = state.coops.slice(0, 4).map((coop, index) => ({
    x: 330,
    y: 90 + index * 85,
    label: coop.name,
    color: coop.storageStatus === "Critical" ? "#b64032" : coop.storageStatus === "Watch" ? "#b67a14" : "#3e7ea8"
  }));

  const marketNodes = [
    { x: 560, y: 110, label: "Wholesale", color: "#bc5b22" },
    { x: 560, y: 245, label: "Final market", color: "#8b3f18" }
  ];

  const lines = [
    ...farmerNodes.map((node, index) => `<path class="route-line" d="M ${node.x + 24} ${node.y} C 180 ${node.y}, 230 ${80 + index * 40}, 306 ${90 + (index % Math.max(coopNodes.length, 1)) * 85}"></path>`),
    ...coopNodes.flatMap((node) => [
      `<path class="route-line" d="M ${node.x + 24} ${node.y} C 420 ${node.y}, 470 120, 536 110"></path>`,
      `<path class="route-line" d="M ${node.x + 24} ${node.y} C 430 ${node.y}, 475 235, 536 245"></path>`
    ])
  ].join("");

  const allNodes = [...farmerNodes, ...coopNodes, ...marketNodes];
  const circles = allNodes.map((node) => `
    <circle class="route-node" cx="${node.x}" cy="${node.y}" r="18" stroke="${node.color}" fill="#fff"></circle>
    <text class="route-node-label" x="${node.x + 30}" y="${node.y + 5}">${node.label}</text>
  `).join("");

  return `
    <div class="route-card route-canvas">
      <svg class="route-svg" viewBox="0 0 660 320" role="img" aria-label="Supply chain route map">
        ${lines}
        ${circles}
      </svg>
    </div>
    <div class="route-card route-sidebar">
      <h3>Route notes</h3>
      <p class="route-caption">${state.farmers.length} farmer records and ${state.coops.length} co-op records are mapped into the route view.</p>
      <p class="route-caption">Green nodes show farm origins, blue or amber nodes show co-op hubs, and orange nodes show destination markets.</p>
      <p class="route-caption">Use the records forms below to add named suppliers and receiving co-ops, then re-open the route section to see the corridor populate.</p>
    </div>
  `;
}

function renderRouteMap() {
  document.getElementById("route-map").innerHTML = buildRouteSvg();
}

function syncForm() {
  document.getElementById("season-input").value = state.seasonStatus;
  numericFields.forEach((field) => {
    document.querySelector(`[name="${field}"]`).value = state[field];
  });
  document.getElementById("price-trend-input").value = state.priceTrend.join(", ");
  document.getElementById("loss-trend-input").value = state.lossTrend.join(", ");
}

function renderDashboard() {
  const data = deriveDashboardData();
  renderMetrics(data);
  renderJourney(data);
  renderAlerts(data);
  renderMarkets(data);
  renderStages(data);
  renderShipments(data);
  renderActions(data);
  renderCharts();
  renderFarmersTable();
  renderCoopsTable();
  renderRouteMap();
}

function updateStatus(message) {
  document.getElementById("save-status").textContent = message;
}

function updateExportStatus(message) {
  document.getElementById("export-status").textContent = message;
}

function downloadCsv(filename, rows) {
  const csvContent = rows.map((row) => row.map((value) => {
    const cell = String(value ?? "");
    return `"${cell.replace(/"/g, '""')}"`;
  }).join(",")).join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportSummaryCsv() {
  const rows = [
    ["Metric", "Value"],
    ["Season status", state.seasonStatus],
    ["Participating farmers", state.participatingFarmers],
    ["Monitored tonnes", state.monitoredTonnes],
    ["Loss rate", state.lossRate],
    ["Farmer share", state.farmerShare],
    ["Storage humidity", state.storageHumidity],
    ["Crate utilization", state.crateUtilization],
    ["Transit delay hours", state.transitDelayHours],
    ["Farm gate price", state.farmGatePrice],
    ["Wholesale price", state.wholesalePrice],
    ["Retail price", state.retailPrice],
    ["Stock cover days", state.stockCoverDays],
    ["Farmer records", state.farmers.length],
    ["Co-op records", state.coops.length]
  ];
  downloadCsv("bulb-onion-summary.csv", rows);
  updateExportStatus("Summary CSV downloaded from current monitor values.");
}

function exportFarmersCsv() {
  const rows = [
    ["Name", "Village", "VolumeTonnes", "Grade", "FarmGatePrice", "Coop"],
    ...state.farmers.map((farmer) => [
      farmer.name,
      farmer.village,
      farmer.volumeTonnes,
      farmer.grade,
      farmer.farmGatePrice,
      farmer.coop
    ])
  ];
  downloadCsv("bulb-onion-farmers.csv", rows);
  updateExportStatus("Farmer records CSV downloaded.");
}

function exportCoopsCsv() {
  const rows = [
    ["Name", "Hub", "MemberCount", "StoredTonnes", "StorageStatus", "Market"],
    ...state.coops.map((coop) => [
      coop.name,
      coop.hub,
      coop.memberCount,
      coop.storedTonnes,
      coop.storageStatus,
      coop.market
    ])
  ];
  downloadCsv("bulb-onion-coops.csv", rows);
  updateExportStatus("Co-op records CSV downloaded.");
}

function bindMainForm() {
  document.getElementById("control-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    state.seasonStatus = form.elements.namedItem("seasonStatus").value.trim();
    numericFields.forEach((field) => {
      state[field] = Number.parseFloat(form.elements.namedItem(field).value);
    });
    state.priceTrend = parseSeries(form.elements.namedItem("priceTrend").value, state.priceTrend);
    state.lossTrend = parseSeries(form.elements.namedItem("lossTrend").value, state.lossTrend);
    saveState();
    syncForm();
    renderDashboard();
    updateStatus("Saved to local storage. Reloading this page will keep your latest monitor values.");
  });

  document.getElementById("reset-button").addEventListener("click", () => {
    state = { ...defaultState };
    saveState();
    syncForm();
    renderDashboard();
    updateStatus("Defaults restored and saved to local storage.");
  });
}

function bindRecordForms() {
  document.getElementById("farmer-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    state.farmers.unshift({
      name: form.elements.namedItem("name").value.trim(),
      village: form.elements.namedItem("village").value.trim(),
      volumeTonnes: Number.parseFloat(form.elements.namedItem("volumeTonnes").value),
      grade: form.elements.namedItem("grade").value,
      farmGatePrice: Number.parseFloat(form.elements.namedItem("farmGatePrice").value),
      coop: form.elements.namedItem("coop").value.trim()
    });
    saveState();
    form.reset();
    renderDashboard();
    updateExportStatus("Farmer record added and saved. CSV exports now include it.");
  });

  document.getElementById("coop-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    state.coops.unshift({
      name: form.elements.namedItem("name").value.trim(),
      hub: form.elements.namedItem("hub").value.trim(),
      memberCount: Number.parseFloat(form.elements.namedItem("memberCount").value),
      storedTonnes: Number.parseFloat(form.elements.namedItem("storedTonnes").value),
      storageStatus: form.elements.namedItem("storageStatus").value,
      market: form.elements.namedItem("market").value.trim()
    });
    saveState();
    form.reset();
    renderDashboard();
    updateExportStatus("Co-op record added and saved. Route view and CSV exports are updated.");
  });
}

function bindExportButtons() {
  document.getElementById("export-summary-button").addEventListener("click", exportSummaryCsv);
  document.getElementById("export-farmers-button").addEventListener("click", exportFarmersCsv);
  document.getElementById("export-coops-button").addEventListener("click", exportCoopsCsv);
}

function initializeDashboard() {
  syncForm();
  bindMainForm();
  bindRecordForms();
  bindExportButtons();
  renderDashboard();
}

initializeDashboard();
