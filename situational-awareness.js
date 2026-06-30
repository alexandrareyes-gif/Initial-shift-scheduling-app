const STALE_AIRCRAFT_THRESHOLD_MINUTES = 45;
const ROLE_STORAGE_KEY = "situational-awareness-role";
const SITE_STORAGE_KEY = "situational-awareness-site";

const users = [
  { id: "u1", name: "Jordan Hale", role: "lead", site: "South Range" },
  { id: "u2", name: "Mina Park", role: "lead", site: "South Range" },
  { id: "u3", name: "Avery Quinn", role: "controller", site: "South Range" },
  { id: "u4", name: "Nina Torres", role: "controller", site: "North Lake" },
  { id: "u5", name: "Sam Patel", role: "operator", site: "South Range" },
  { id: "u6", name: "Riley Chen", role: "operator", site: "North Lake" }
];

const testCards = [
  { id: "TC-101", title: "Envelope Expansion", objective: "Expand climb envelope and verify trim behavior.", risk: "MEDIUM", status: "Active", shifts: ["Sunrise", "Day"], scenario: "Climb window Bravo with standard telemetry support.", description: "Use a clean airworthy zip to run the next envelope points, verify trim response, and confirm the climb corridor is clear for the remainder of the window.", restrictions: "Avoid leased scenario ships and any zip carrying open discrepancy flags.", shiftNotes: "Start on Sunrise if winds stay below the current launch gate.", scheduleDate: "04/06/2026", category: "Flight Envelope", assigneeId: "u5" },
  { id: "TC-104", title: "Payload Vibration Survey", objective: "Survey vibration across payload rack revisions.", risk: "HIGH", status: "Waiting for Review", shifts: ["Day"], scenario: "Payload rack sweep across hover, transition, and mid-speed cruise.", description: "Run the rack sweep sequence, collect vibration signatures, and compare the latest survey against the previous baseline before release.", restrictions: "Use only ships with the target rack revision installed and current telemetry health.", shiftNotes: "Day shift should hold until rack instrumentation is revalidated.", scheduleDate: "04/06/2026", category: "Payload Test", assigneeId: "u6" },
  { id: "TC-107", title: "Cold Weather Restart", objective: "Validate restart envelope after cold soak.", risk: "MEDIUM", status: "Ready to Work", shifts: ["Sunrise", "Night"], scenario: "Cold-soak turnaround with restart and recovery validation.", description: "Cold-soak the assigned ship, cycle power, and capture restart timing plus the first stabilized recovery segment.", restrictions: "Only use ships that are airworthy and clear of thermal or power-system work orders.", shiftNotes: "Night can prep the soak; Sunrise can execute the restart window.", scheduleDate: "04/07/2026", category: "Restart Validation", assigneeId: "" },
  { id: "TC-109", title: "Telemetry Latency", objective: "Exercise degraded-link alerting logic.", risk: "HIGH", status: "Paused", shifts: ["Day", "Night"], scenario: "Degraded-link profile with controller watch and timing checks.", description: "Walk through the degraded-link script, confirm controller alert timing, and hold if link margin or telemetry rack health falls outside the acceptance band.", restrictions: "Do not use ships with telemetry bus faults, stale launches, or open telemetry rack work orders.", shiftNotes: "Night can continue once the replacement rack is available.", scheduleDate: "04/06/2026", category: "Telemetry", assigneeId: "u5" },
  { id: "TC-111", title: "Recovery Automation", objective: "Verify rollout and braking after software patch.", risk: "MEDIUM", status: "Draft", shifts: ["Night"], scenario: "Automated rollout and stop-box validation after patch.", description: "Validate rollout timing, brake response, and stop-box alignment after the latest recovery automation patch.", restrictions: "Use only patched ships with clean recovery history and no landing gear or cooling anomalies.", shiftNotes: "Night shift owns draft prep and first release review.", scheduleDate: "04/08/2026", category: "Recovery", assigneeId: "" },
  { id: "TC-113", title: "Propulsion Margin", objective: "Check motor temperature margin at sustained climb.", risk: "HIGH", status: "Ready to Work", shifts: ["Sunrise", "Day"], scenario: "Sustained climb segment with thermal recovery gates.", description: "Run the sustained climb set, monitor thermal behavior, and release the card only if propulsion margin stays within the planned recovery band.", restrictions: "Exclude ships with propulsion review holds, thermal exceedance history, or unresolved cooling work.", shiftNotes: "Sunrise preferred for lower ambient temperatures.", scheduleDate: "04/06/2026", category: "Propulsion", assigneeId: "u6" },
  { id: "TC-115", title: "Avionics Regression", objective: "Run post-update navigation sanity set.", risk: "HIGH", status: "Back log", shifts: ["Sunrise"], scenario: "Post-update nav regression with sensor sanity and route hold checks.", description: "Validate nav stack sanity after the latest update, confirm route-hold behavior, and compare the current sensor picture to the previous release baseline.", restrictions: "Use only ships clear of avionics mismatch alerts and bus-harness review holds.", shiftNotes: "Move to active only after the current mismatch investigation closes.", scheduleDate: "04/09/2026", category: "Avionics", assigneeId: "" },
  { id: "TC-118", title: "Crosswind Retry", objective: "Repeat prior sortie in expected moderate crosswind.", risk: "LOW", status: "Completed", shifts: ["Day"], scenario: "Moderate crosswind retry with baseline routing and weather timing.", description: "Repeat the prior sortie in moderate crosswind and compare handling, route hold, and timing against the last accepted baseline run.", restrictions: "Only run if weather returns to the approved retry band.", shiftNotes: "Completed card kept visible for operator reference.", scheduleDate: "04/03/2026", category: "Weather Retry", assigneeId: "" }
];

function softwareDeployedForZip(program, tailNumber) {
  const suffix = tailNumber.slice(-2);

  if (program === "Falcon") return `falcon-fsw-2026.04.rc-${suffix}`;
  if (program === "Atlas") return `atlas-fsw-2026.04.rc-${suffix}`;

  return `ev3-fsw-2026.04.rc-${suffix}`;
}

function zip(id, zipName, tailNumber, program, site, flightLine, towerDock, currentStatus, airworthy, needsWorkOrder, discrepanciesOpen, blocked, minutesSinceFlight, notesSummary, operator, cards, workOrders, notes, history, lease, incident = null) {
  return {
    id,
    zipName,
    tailNumber,
    program,
    site,
    flightLine,
    towerDock,
    currentStatus,
    airworthy,
    needsWorkOrder,
    discrepanciesOpen,
    blocked,
    minutesSinceFlight,
    notesSummary,
    operator,
    cards,
    workOrders,
    notes,
    history,
    lease,
    incident,
    softwareDeployed: softwareDeployedForZip(program, tailNumber)
  };
}

function workOrders(title, status, severity) {
  return [{ title, status, severity }];
}

const zips = [
  zip("z1", "Zip 01", "N701ZT", "Falcon", "Anna Walmart-6963", "Line 1", 183, "READY", true, false, 0, false, 18, "Ready for envelope expansion.", "Sam Patel", ["TC-101"], [], ["Routine handoff is current."], ["Mission Ready profile on latest sortie."], { team: "Fleet Scenario", detail: "TC-101" }),
  zip("z2", "Zip 02", "N702ZT", "Falcon", "Aviary", "Line 1", 184, "MONITORING", true, false, 0, false, 28, "Watching comms latency on climb.", "Sam Patel", ["TC-109"], [], ["Controller is watching link margin."], ["Latency trend improved after antenna swap."], { team: "Service Engineer", detail: "Avery Quinn" }),
  zip("z3", "Zip 03", "N703ZT", "Falcon", "Bedford Walmart-1178", "Line 2", 185, "OFFLINE", false, true, 2, true, 192, "Offline after avionics discrepancy.", "Sam Patel", ["TC-115"], workOrders("Avionics bus harness inspection", "IN_PROGRESS", "HIGH"), ["Pinned: aircraft grounded pending review."], ["Aborted sortie after mismatch alert."], { team: "Service Engineer", detail: "Nina Torres" }, { source: "ZERP", event: "DLBed", error: "Avionics bus mismatch on launch", maintenanceInstanceId: "12499" }),
  zip("z4", "Zip 04", "N704ZT", "Atlas", "Burleson Walmart-0220", "Line 2", 186, "MAINTENANCE", false, true, 1, true, 96, "Gear actuator replacement in progress.", "Riley Chen", ["TC-104"], workOrders("Landing gear actuator replacement", "OPEN", "HIGH"), ["Part removed and awaiting install."], ["Taxi rollout scrubbed due to actuator response."], { team: "Fleet Wrangler", detail: "Riley Chen" }, { source: "Fleet Wrangler", event: "Paraland", error: "Landing gear actuator fault", maintenanceInstanceId: "12504" }),
  zip("z5", "Zip 05", "N705ZT", "Atlas", "Cascade", "Line 3", 187, "BLOCKED", true, false, 3, true, 74, "Blocked by open discrepancy on telemetry bus.", "Riley Chen", ["TC-104"], [], ["Telemetry bus discrepancy still open."], ["Previous mission ended with instrumentation flags."], { team: "Delivery Apps", detail: "" }, { source: "ZERP", event: "Fault", error: "Telemetry bus fault" }),
  zip("z6", "Zip 06", "N706ZT", "Atlas", "Dallas Walmart-2427", "Line 1", 188, "FLYING", true, false, 0, false, 2, "Active on sortie window Bravo.", "Sam Patel", ["TC-101"], [], ["Live flight window active."], ["Currently airborne on window Bravo."], { team: "Fleet Scenario", detail: "TC-101" }),
  zip("z7", "Zip 07", "N707ZT", "Orion", "Dallas Walmart-2667", "Line 1", 189, "READY", true, false, 0, false, 11, "Payload integration complete.", "Riley Chen", ["TC-107"], [], ["Cold restart setup complete."], ["Recovered nominally from last baseline."], { team: "Fleet Wrangler", detail: "Riley Chen" }),
  zip("z8", "Zip 08", "N708ZT", "Orion", "Denton Walmart-4627", "Line 2", 190, "MONITORING", true, true, 0, false, 54, "Needs WO for recurring pitot seal inspection.", "Riley Chen", ["TC-113"], [], ["Work order still needs creation."], ["Seal wear trend noted post-flight."], { team: "Service Engineer", detail: "Nina Torres" }, { source: "ZERP", event: "Inspection", error: "Pitot seal wear trend" }),
  zip("z9", "Zip 09", "N709ZT", "Orion", "DeSoto Walmart-3432", "Line 3", 191, "OFFLINE", false, true, 4, true, 288, "Grounded pending propulsion review.", "Riley Chen", ["TC-113"], workOrders("Propulsion thermal review", "IN_PROGRESS", "HIGH"), ["Engineering review in progress."], ["Aborted climb due to thermal margin exceedance."], { team: "Service Engineer", detail: "Mina Park" }, { source: "ZERP", event: "DLBed", error: "Propulsion thermal exceedance", maintenanceInstanceId: "12518" }),
  zip("z10", "Zip 10", "N710ZT", "Orion", "Ennis Walmart-0286", "Line 2", 192, "READY", true, false, 0, false, 20, "Cleared after software load verification and currently unleased.", "Sam Patel", ["TC-115"], [], ["Software load verification signed."], ["Regression sortie complete."], null),
  zip("z11", "Zip 11", "N711ZT", "Falcon", "Fort Worth 7496 N Beach", "Line 3", 193, "MONITORING", true, false, 1, false, 120, "Last flown outside freshness threshold.", "Sam Patel", ["TC-118"], [], ["Needs refresh sortie before card attempt."], ["No issues, but freshness clock is stale."], { team: "Fleet Scenario", detail: "TC-118" }),
  zip("z12", "Zip 12", "N712ZT", "Falcon", "Frisco Preston Lebanon Crossing", "Line 1", 194, "BLOCKED", true, true, 2, true, 144, "Hold until work order parts arrive.", "Sam Patel", ["TC-109"], workOrders("Telemetry rack part replacement", "OPEN", "HIGH"), ["Parts ETA pending."], ["Card still blocked by replacement lead time."], { team: "Fleet Wrangler", detail: "Sam Patel" }, { source: "Fleet Wrangler", event: "Hold", error: "Telemetry rack awaiting parts" }),
  zip("z13", "Zip 13", "N713ZT", "Atlas", "Greenville Walmart-0427", "Line 2", 195, "MAINTENANCE", false, true, 1, true, 216, "Cooling duct replacement open.", "Riley Chen", ["TC-111"], workOrders("Cooling duct replacement", "IN_PROGRESS", "HIGH"), ["Maintenance window extended into tomorrow."], ["Thermal duct damage found after recovery."], { team: "Service Engineer", detail: "Jordan Hale" }, { source: "Fleet Wrangler", event: "Paraland", error: "Cooling duct damage after recovery", maintenanceInstanceId: "12527" }),
  zip("z14", "Zip 14", "N714ZT", "Atlas", "Harris County 10650 FM 1960", "Line 3", 196, "READY", true, false, 0, false, 14, "Ready for flutter baseline card.", "Riley Chen", ["TC-111"], [], ["Preferred baseline ship."], ["Clean post-flight inspection."], { team: "Fleet Scenario", detail: "TC-111" }),
  zip("z15", "Zip 15", "N715ZT", "Falcon", "Houston Hub 1", "Line 2", 197, "READY", true, false, 0, false, 40, "Holding clean and unleased for the next weather window.", "Sam Patel", ["TC-118"], [], ["Queued for retry if weather holds."], ["Wind hold carried over from previous window."], null),
  zip("z16", "Zip 16", "N716ZT", "Orion", "Nest 0", "Line 1", 198, "READY", true, false, 0, false, 9, "Clean spare ship available for pickup if another card needs coverage.", "Sam Patel", [], [], ["Spare ship is staged and available."], ["Post-flight checks complete and released back to ops."], null)
];

const elements = {
  opsDate: document.querySelector("#ops-date"),
  latestUpdate: document.querySelector("#latest-update"),
  roleSelect: document.querySelector("#role-select"),
  siteSelect: document.querySelector("#site-select"),
  roleCopy: document.querySelector("#role-copy"),
  snapshotRole: document.querySelector("#snapshot-role"),
  snapshotGrid: document.querySelector("#snapshot-grid"),
  dashboardTitle: document.querySelector("#dashboard-title"),
  cardsTitle: document.querySelector("#cards-title"),
  mainPanelTitle: document.querySelector("#main-panel-title"),
  summaryGrid: document.querySelector("#summary-grid"),
  toolsGrid: document.querySelector("#tools-grid"),
  cardsPanelContent: document.querySelector("#cards-panel-content"),
  mainPanelContent: document.querySelector("#main-panel-content"),
  noteworthyList: document.querySelector("#noteworthy-list")
};

const ROLE_LABELS = {
  lead: "Lead",
  controller: "Control Assist",
  operator: "Operator"
};

const ROLE_COPY = {
  lead: "Lead view emphasizes fleet readiness, cards at risk, and which unavailable assets are most likely to change today’s test sequence.",
  controller: "Control Assist centers on fast visibility into available zips, assigned tests, and the fastest jump-outs into existing tools.",
  operator: "Operator view focuses on assigned tests, usable zips, and quick checks on where already-linked assets stand before the next window."
};

let selectedRole = localStorage.getItem(ROLE_STORAGE_KEY) || "controller";
let selectedSite = localStorage.getItem(SITE_STORAGE_KEY) || "all";

if (!["lead", "controller", "operator"].includes(selectedRole)) {
  selectedRole = "controller";
}

function roleLabel(role) {
  return ROLE_LABELS[role] ?? role;
}

function currentUser() {
  return users.find((user) => user.role === selectedRole) ?? users[0];
}

function fleetScenarioCardUrl(cardId) {
  return `https://fleet-apps.integration.flyzipline.com/app/fleet-scenario/test-cards/${cardId}/`;
}

function wranglerZipUrl(zip) {
  return `https://wrangler.flyzipline.com/zips/${zip.id}`;
}

function seDashboardUrl(zip) {
  return `https://se-dashboard.flyzipline.com/zips/${zip.id}`;
}

function zerpZipUrl(zip) {
  if (zip.incident?.maintenanceInstanceId) {
    return `https://zerp.flyzipline.com/maintenance/instances/${zip.incident.maintenanceInstanceId}`;
  }

  return "https://zerp.flyzipline.com/maintenance/instances/12499";
}

function formatNow() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit"
  });
}

function isStale(zip) {
  return zip.minutesSinceFlight >= STALE_AIRCRAFT_THRESHOLD_MINUTES;
}

function displayOperationalStatus(zip) {
  return zip.currentStatus === "MONITORING" ? "FLYING" : zip.currentStatus;
}

function isInUseElsewhere(zip) {
  return Boolean(zip.lease && zip.lease.team !== "Fleet Scenario");
}

function needsExternalResolution(zip) {
  return zip.currentStatus === "OFFLINE" || zip.currentStatus === "MAINTENANCE" || zip.blocked || zip.needsWorkOrder || zip.workOrders.length > 0 || zip.discrepanciesOpen > 0;
}

function isAvailableForTest(zip) {
  return zip.airworthy && !zip.needsWorkOrder && zip.workOrders.length === 0 && !zip.blocked && !isInUseElsewhere(zip) && !["OFFLINE", "MAINTENANCE", "FLYING"].includes(zip.currentStatus);
}

function noteworthyReasons(zip) {
  const reasons = [];

  if (!zip.airworthy) reasons.push({ label: "Not Airworthy", tone: "critical" });
  if (zip.currentStatus === "OFFLINE") reasons.push({ label: "Offline", tone: "critical" });
  if (zip.currentStatus === "MAINTENANCE") reasons.push({ label: "In Maintenance", tone: "critical" });
  if (zip.blocked) reasons.push({ label: "Blocked", tone: "critical" });
  if (zip.needsWorkOrder || zip.workOrders.length > 0 || zip.discrepanciesOpen > 0) reasons.push({ label: "Awaiting External Resolution", tone: "critical" });
  if (isInUseElsewhere(zip)) reasons.push({ label: "In Use Elsewhere", tone: "medium" });
  if (isStale(zip) && zip.airworthy) reasons.push({ label: "Needs Fresh Sortie", tone: "medium" });

  return reasons;
}

function computeReadiness(zip) {
  if (!zip.airworthy || zip.currentStatus === "OFFLINE") return "Offline";
  if (needsExternalResolution(zip)) return "Blocked";
  if (displayOperationalStatus(zip) === "FLYING") return "Flying";
  return "Ready";
}

function badgeClass(tone) {
  if (tone === "success") return "badge badge--success";
  if (tone === "medium" || tone === "watch") return "badge badge--medium";
  if (tone === "critical" || tone === "blocked") return "badge badge--critical";
  return "badge badge--secondary";
}

function readinessBadgeClass(label) {
  if (label === "Ready") return "badge badge--success";
  if (label === "Flying") return "badge badge--medium";
  return "badge badge--critical";
}

function priorityLabel(risk) {
  const map = { HIGH: "P1", MEDIUM: "P2", LOW: "P3" };
  return map[risk] ?? "P4";
}

function getVisibleFleet() {
  return zips.filter((zip) => selectedSite === "all" || zip.site === selectedSite);
}

function cardsForRole(fleet) {
  if (selectedRole === "operator") {
    return testCards.filter((card) => card.assigneeId === currentUser().id);
  }

  const cardIds = new Set(fleet.flatMap((zip) => zip.cards));
  return testCards.filter((card) => cardIds.has(card.id));
}

function availableZipsFleet(fleet, cards) {
  const visibleCardIds = new Set(cards.map((card) => card.id));

  return fleet
    .filter(isAvailableForTest)
    .filter((zip) => visibleCardIds.size === 0 || zip.cards.length === 0 || zip.cards.some((cardId) => visibleCardIds.has(cardId)))
    .sort((a, b) => a.minutesSinceFlight - b.minutesSinceFlight);
}

function unavailableZipsFleet(fleet) {
  return fleet
    .filter((zip) => !isAvailableForTest(zip))
    .sort((a, b) => noteworthyReasons(b).length - noteworthyReasons(a).length || b.minutesSinceFlight - a.minutesSinceFlight);
}

function operatorLinkedZips(fleet, cards) {
  const assignedCardIds = new Set(cards.map((card) => card.id));
  return fleet.filter((zip) => zip.cards.some((cardId) => assignedCardIds.has(cardId)));
}

function operatorSpareZips(fleet) {
  return fleet.filter((zip) => {
    const noLease = !zip.lease;
    const noCards = zip.cards.length === 0;
    return noLease && noCards && zip.airworthy && !zip.blocked && !zip.needsWorkOrder && zip.currentStatus !== "OFFLINE";
  });
}

function operatorRequiredSoftwareVersions(fleet, cards) {
  return [...new Set(operatorLinkedZips(fleet, cards).map((zip) => zip.softwareDeployed).filter(Boolean))];
}

function operatorCompatibleSpareZips(fleet, cards) {
  const requiredSoftware = operatorRequiredSoftwareVersions(fleet, cards);

  if (!requiredSoftware.length) {
    return [];
  }

  return operatorSpareZips(fleet).filter((zip) => requiredSoftware.includes(zip.softwareDeployed));
}

function highestRiskCard(cards) {
  const order = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };
  return [...cards].sort((a, b) => (order[b.risk] ?? 0) - (order[a.risk] ?? 0))[0] ?? null;
}

function linkedZipsForCard(cardId, fleet) {
  return fleet.filter((zip) => zip.cards.includes(cardId));
}

function renderSnapshot(fleet, cards, available, unavailable) {
  const highest = highestRiskCard(cards);
  const linked = operatorLinkedZips(fleet, cards);

  const items = {
    lead: [
      { label: "Visible Fleet", value: fleet.length, description: "Aircraft in the current site slice." },
      { label: "Available Zips", value: available.length, description: "Aircraft currently usable for test." },
      { label: "Cards At Risk", value: cards.filter((card) => card.risk === "HIGH" || card.status === "Paused").length, description: "Higher-risk or currently slowed test work." },
      { label: "Unavailable", value: unavailable.length, description: "Assets blocked, offline, or tied up elsewhere." }
    ],
    controller: [
      { label: "Available Zips", value: available.length, description: "Best immediate candidates for test use." },
      { label: "Assigned Tests", value: cards.length, description: "Test cards visible in your current slice." },
      { label: "In Use Elsewhere", value: fleet.filter(isInUseElsewhere).length, description: "Visible assets committed outside Fleet Scenario." },
      { label: "Needs Fresh Sortie", value: fleet.filter(isStale).length, description: "Aircraft that may need a fresher sortie soon." }
    ],
    operator: [
      { label: "Assigned Tests", value: cards.length, description: "Cards assigned directly to you." },
      { label: "Linked Zips", value: linked.length, description: "Visible zips already tied to your cards." },
      { label: "Available Zips", value: available.length, description: "Aircraft you can scan as immediate options." },
      { label: "Unavailable", value: unavailable.length, description: "Assets that need outside resolution first." }
    ]
  };

  elements.snapshotRole.textContent = `${roleLabel(selectedRole)} · ${currentUser().name}`;
  elements.snapshotGrid.innerHTML = items[selectedRole]
    .map(
      (item) => `
        <article class="snapshot-item">
          <span class="label">${item.label}</span>
          <span class="kpi">${item.value}</span>
          <p>${item.description}</p>
        </article>
      `
    )
    .join("");

  if (highest && selectedRole === "lead") {
    elements.snapshotGrid.insertAdjacentHTML(
      "beforeend",
      `
        <article class="snapshot-item">
          <span class="label">Highest Risk Card</span>
          <span class="kpi">${highest.id}</span>
          <p>${highest.title}</p>
        </article>
      `
    );
  }
}

function renderSummary(cards, available, unavailable) {
  const summary = {
    lead: {
      title: "Lead overview",
      cardsTitle: "Cards in this slice",
      mainTitle: "Fleet readiness board",
      items: [
        { label: "Fleet Size", value: available.length + unavailable.length, detail: "Aircraft currently visible for the selected site." },
        { label: "Ready Now", value: available.length, detail: "Airworthy and not leased outside this test picture." },
        { label: "Cards At Risk", value: cards.filter((card) => card.risk === "HIGH" || linkedZipsForCard(card.id, getVisibleFleet()).some((zip) => !zip.airworthy || zip.blocked || zip.currentStatus === "OFFLINE")).length, detail: "High-risk or blocked cards needing lead awareness." },
        { label: "Decision Queue", value: unavailable.filter((zip) => noteworthyReasons(zip).length > 0).length, detail: "Assets likely to affect sequencing today." }
      ]
    },
    controller: {
      title: "Operational snapshot",
      cardsTitle: "Assigned tests in this slice",
      mainTitle: "Available zips",
      items: [
        { label: "Available Zips", value: available.length, detail: "Best candidates to support current test work." },
        { label: "Assigned Tests", value: cards.length, detail: "Cards relevant to current site visibility." },
        { label: "Unavailable", value: unavailable.length, detail: "Blocked, offline, leased, or otherwise unavailable." },
        { label: "Stale Soon", value: available.filter(isStale).length, detail: "Available aircraft nearing freshness concerns." }
      ]
    },
    operator: {
      title: "Operator snapshot",
      cardsTitle: "Assigned tests to me",
      mainTitle: "Assigned card and zip board",
      items: [
        { label: "Assigned Cards", value: cards.length, detail: "Test cards assigned directly to you." },
        { label: "Connected Zips", value: operatorLinkedZips(getVisibleFleet(), cards).length, detail: "Visible zips already connected to your cards." },
        { label: "Matched Spares", value: operatorCompatibleSpareZips(getVisibleFleet(), cards).length, detail: "Extra zips matching software already linked to your cards." },
        { label: "Attention Zips", value: operatorLinkedZips(getVisibleFleet(), cards).filter((zip) => noteworthyReasons(zip).length).length, detail: "Connected zips that still need awareness." }
      ]
    }
  }[selectedRole];

  elements.dashboardTitle.textContent = summary.title;
  elements.cardsTitle.textContent = summary.cardsTitle;
  elements.mainPanelTitle.textContent = summary.mainTitle;
  elements.summaryGrid.innerHTML = summary.items
    .map(
      (item) => `
        <article class="summary-card">
          <span class="label">${item.label}</span>
          <strong>${item.value}</strong>
          <p>${item.detail}</p>
        </article>
      `
    )
    .join("");
}

function renderTools() {
  elements.toolsGrid.innerHTML = `
    <article class="tool-card">
      <div class="row-top">
        <div>
          <strong>Wrangler</strong>
          <p>Asset location, lease context, and where each zip sits right now.</p>
        </div>
      </div>
      <div class="tool-link-row">
        <a class="tool-link-chip" href="https://wrangler.flyzipline.com" target="_blank" rel="noreferrer">Open Wrangler</a>
      </div>
    </article>
    <article class="tool-card">
      <div class="row-top">
        <div>
          <strong>SE Dashboard</strong>
          <p>External engineering context for blocked or degraded assets.</p>
        </div>
      </div>
      <div class="tool-link-row">
        <a class="tool-link-chip" href="https://se-dashboard.flyzipline.com" target="_blank" rel="noreferrer">Open SE Dashboard</a>
      </div>
    </article>
    <article class="tool-card">
      <div class="row-top">
        <div>
          <strong>Fleet Scenario</strong>
          <p>Assigned cards, scenario details, and linked zip coverage.</p>
        </div>
      </div>
      <div class="tool-link-row">
        <a class="tool-link-chip" href="https://fleet-apps.integration.flyzipline.com/app/fleet-scenario/test-cards/" target="_blank" rel="noreferrer">Open Fleet Scenario</a>
      </div>
    </article>
  `;
}

function renderCards(cards, fleet) {
  if (!cards.length) {
    elements.cardsPanelContent.innerHTML = `<article class="empty-state">No test cards are visible for the current role and site filter.</article>`;
    return;
  }

  elements.cardsPanelContent.innerHTML = cards
    .map((card) => {
      const linked = linkedZipsForCard(card.id, fleet);
      const siteLabel = [...new Set(linked.map((zip) => zip.site))].slice(0, 3).join(", ") || "No visible sites";

      return `
        <article class="card-panel">
          <div class="row-top">
            <div class="entity-title">
              <strong><a class="tool-link-chip" href="${fleetScenarioCardUrl(card.id)}" target="_blank" rel="noreferrer">${card.id} · ${card.title}</a></strong>
              <div class="entity-subline">${card.objective}</div>
            </div>
            <span class="${badgeClass(card.risk === "HIGH" ? "critical" : card.risk === "MEDIUM" ? "medium" : "success")}">Risk ${priorityLabel(card.risk)}</span>
          </div>
          <div class="pill-row">
            <span class="badge badge--secondary">${card.status}</span>
            <span class="badge badge--secondary">${card.category}</span>
            <span class="badge badge--secondary">${card.shifts.join(" / ")}</span>
            <span class="badge badge--secondary">${linked.length} linked zip${linked.length === 1 ? "" : "s"}</span>
          </div>
          <div class="card-panel__body">
            <div class="card-section">
              <span class="label">Scenario</span>
              <p>${card.scenario}</p>
            </div>
            <div class="card-section">
              <span class="label">Restrictions</span>
              <p>${card.restrictions}</p>
            </div>
            <div class="card-section">
              <span class="label">Visible Coverage</span>
              <p>${siteLabel}</p>
            </div>
          </div>
          <div class="tool-link-row">
            <a class="tool-link-chip" href="${fleetScenarioCardUrl(card.id)}" target="_blank" rel="noreferrer">Open In Fleet Scenario</a>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderAvailable(available) {
  if (!available.length) {
    elements.mainPanelContent.innerHTML = `<article class="empty-state">No zips are currently available in this site slice.</article>`;
    return;
  }

  elements.mainPanelContent.innerHTML = available
    .map((zip) => {
      const readiness = computeReadiness(zip);
      const linkedCards = zip.cards.length ? zip.cards.map((cardId) => `<span class="badge badge--secondary">${cardId}</span>`).join("") : `<span class="badge badge--secondary">Unassigned spare</span>`;
      const freshness = isStale(zip) ? "Needs fresh sortie soon" : `${zip.minutesSinceFlight} min since flight`;

      return `
        <article class="fleet-row">
          <div class="row-top">
            <div class="entity-title">
              <strong>${zip.zipName}</strong>
              <div class="entity-subline">${zip.tailNumber} · ${zip.program} · ${zip.site} · ${zip.softwareDeployed}</div>
            </div>
            <span class="${readinessBadgeClass(readiness)}">${readiness}</span>
          </div>
          <div class="pill-row">
            ${linkedCards}
            <span class="badge badge--secondary">${freshness}</span>
            <span class="badge badge--secondary">${zip.flightLine} · Dock ${zip.towerDock}</span>
          </div>
          <p>${zip.notesSummary}</p>
          <div class="tool-link-row">
            <a class="tool-link-chip" href="${wranglerZipUrl(zip)}" target="_blank" rel="noreferrer">Wrangler</a>
            <a class="tool-link-chip" href="${seDashboardUrl(zip)}" target="_blank" rel="noreferrer">SE Dashboard</a>
            ${zip.cards[0] ? `<a class="tool-link-chip" href="${fleetScenarioCardUrl(zip.cards[0])}" target="_blank" rel="noreferrer">Fleet Scenario</a>` : ""}
          </div>
        </article>
      `;
    })
    .join("");
}

function renderLeadBoard(fleet, cards) {
  const atRiskCards = cards.filter((card) => {
    const linked = linkedZipsForCard(card.id, fleet);
    return linked.length && (card.risk === "HIGH" || linked.some((zip) => !zip.airworthy || zip.blocked || zip.currentStatus === "OFFLINE"));
  });
  const decisionZips = fleet
    .filter((zip) => noteworthyReasons(zip).length)
    .sort((a, b) => noteworthyReasons(b).length - noteworthyReasons(a).length);

  if (!atRiskCards.length && !decisionZips.length) {
    elements.mainPanelContent.innerHTML = `<article class="empty-state">No lead decisions are pending in this site slice.</article>`;
    return;
  }

  elements.mainPanelContent.innerHTML = `
    <div class="stack">
      <article class="operator-card">
        <div class="row-top">
          <div>
            <strong>Cards at risk</strong>
            <div class="entity-subline">High-priority or blocked cards that need lead awareness.</div>
          </div>
          <span class="badge badge--secondary">${atRiskCards.length}</span>
        </div>
        <div class="focus-panel__list">
          ${atRiskCards
            .map((card) => `
              <div class="focus-item">
                <div class="row-top">
                  <strong>${card.id}</strong>
                  <span class="${badgeClass(card.risk === "HIGH" ? "critical" : "medium")}">${card.status}</span>
                </div>
                <div class="entity-subline">${card.title}</div>
                <div class="pill-row">
                  <span class="badge badge--secondary">${priorityLabel(card.risk)}</span>
                  <span class="${badgeClass(card.risk === "HIGH" ? "critical" : "medium")}">Risk ${card.risk}</span>
                  ${card.assigneeId ? `<span class="badge badge--secondary">Assignee · ${users.find((user) => user.id === card.assigneeId)?.name ?? "Unknown"}</span>` : ""}
                  <a class="tool-link-chip" href="${fleetScenarioCardUrl(card.id)}" target="_blank" rel="noreferrer">Fleet Scenario</a>
                </div>
              </div>
            `)
            .join("") || `<div class="focus-item"><div class="entity-subline">No cards at risk right now.</div></div>`}
        </div>
      </article>
      <article class="operator-card">
        <div class="row-top">
          <div>
            <strong>Lead decision queue</strong>
            <div class="entity-subline">Zips that need sequencing, escalation, or release awareness.</div>
          </div>
          <span class="badge badge--secondary">${decisionZips.length}</span>
        </div>
        <div class="focus-panel__list">
          ${decisionZips
            .map((zip) => `
              <div class="focus-item">
                <div class="row-top">
                  <div class="entity-title">
                    <strong>${zip.zipName}</strong>
                    <div class="entity-subline">${zip.tailNumber} · ${zip.site} · ${zip.softwareDeployed}</div>
                  </div>
                  <span class="${readinessBadgeClass(computeReadiness(zip))}">${computeReadiness(zip)}</span>
                </div>
                <div class="pill-row">
                  ${noteworthyReasons(zip).map((reason) => `<span class="${badgeClass(reason.tone)}">${reason.label}</span>`).join("")}
                </div>
                <div class="tool-link-row">
                  <a class="tool-link-chip" href="${wranglerZipUrl(zip)}" target="_blank" rel="noreferrer">Wrangler</a>
                  <a class="tool-link-chip" href="${seDashboardUrl(zip)}" target="_blank" rel="noreferrer">SE Dashboard</a>
                  ${zip.cards[0] ? `<a class="tool-link-chip" href="${fleetScenarioCardUrl(zip.cards[0])}" target="_blank" rel="noreferrer">Fleet Scenario</a>` : ""}
                </div>
              </div>
            `)
            .join("") || `<div class="focus-item"><div class="entity-subline">No lead decisions pending right now.</div></div>`}
        </div>
      </article>
    </div>
  `;
}

function renderOperatorBoard(fleet, cards) {
  const linked = operatorLinkedZips(fleet, cards);
  const compatibleSpare = operatorCompatibleSpareZips(fleet, cards);
  const spare = operatorSpareZips(fleet);
  const requiredSoftware = operatorRequiredSoftwareVersions(fleet, cards);

  elements.mainPanelContent.innerHTML = `
    <div class="stack">
      <article class="operator-card">
        <div class="row-top">
          <div>
            <strong>Connected zips</strong>
            <div class="entity-subline">${linked.length} zip${linked.length === 1 ? "" : "s"} in the current assignment slice</div>
          </div>
        </div>
        <div class="focus-panel__list">
          ${linked.length
            ? linked
                .map((zip) => `
                  <div class="focus-item">
                    <div class="row-top">
                      <div class="entity-title">
                        <strong>${zip.zipName}</strong>
                        <div class="entity-subline">${zip.tailNumber} · ${zip.program} · ${zip.site} · ${zip.softwareDeployed}</div>
                      </div>
                      <span class="${readinessBadgeClass(computeReadiness(zip))}">${computeReadiness(zip)}</span>
                    </div>
                    <div class="pill-row">
                      ${zip.cards.map((cardId) => `<span class="badge badge--secondary">${cardId}</span>`).join("")}
                      ${
                        noteworthyReasons(zip).length
                          ? noteworthyReasons(zip).map((reason) => `<span class="${badgeClass(reason.tone)}">${reason.label}</span>`).join("")
                          : `<span class="badge badge--success">Clear</span>`
                      }
                    </div>
                    <div class="tool-link-row">
                      <a class="tool-link-chip" href="${wranglerZipUrl(zip)}" target="_blank" rel="noreferrer">Wrangler</a>
                      <a class="tool-link-chip" href="${seDashboardUrl(zip)}" target="_blank" rel="noreferrer">SE Dashboard</a>
                      ${zip.cards[0] ? `<a class="tool-link-chip" href="${fleetScenarioCardUrl(zip.cards[0])}" target="_blank" rel="noreferrer">Fleet Scenario</a>` : ""}
                    </div>
                  </div>
                `)
                .join("")
            : `<div class="focus-item"><div class="entity-subline">No zips are currently connected to your assigned cards.</div></div>`}
        </div>
      </article>
      <article class="operator-card">
        <div class="row-top">
          <div>
            <strong>Available extra zips</strong>
            <div class="entity-subline">${
              requiredSoftware.length
                ? `Matches software already linked to your cards: ${requiredSoftware.join(", ")}`
                : "No linked-card software requirements are visible yet in this site slice."
            }</div>
          </div>
          <span class="badge badge--secondary">${compatibleSpare.length}</span>
        </div>
        <div class="focus-panel__list">
          ${compatibleSpare.length
            ? compatibleSpare
                .map((zip) => `
                  <div class="focus-item">
                    <div class="row-top">
                      <div class="entity-title">
                        <strong>${zip.zipName}</strong>
                        <div class="entity-subline">${zip.tailNumber} · ${zip.program} · ${zip.site} · ${zip.softwareDeployed}</div>
                      </div>
                      <span class="badge badge--success">Airworthy</span>
                    </div>
                  </div>
                `)
                .join("")
            : `<div class="focus-item"><div class="entity-subline">${
                requiredSoftware.length
                  ? "No extra zips match the current software requirements."
                  : "No software-matched spares available from the currently linked zips."
              }</div></div>`}
        </div>
      </article>
      <article class="operator-card">
        <div class="row-top">
          <div>
            <strong>General available extra zips</strong>
            <div class="entity-subline">Unleased, card-free, airworthy spares visible in this site slice.</div>
          </div>
          <span class="badge badge--secondary">${spare.length}</span>
        </div>
        <div class="focus-panel__list">
          ${spare.length
            ? spare
                .map((zip) => `
                  <div class="focus-item">
                    <div class="row-top">
                      <div class="entity-title">
                        <strong>${zip.zipName}</strong>
                        <div class="entity-subline">${zip.tailNumber} · ${zip.program} · ${zip.site} · ${zip.softwareDeployed}</div>
                      </div>
                      <span class="badge badge--success">Airworthy</span>
                    </div>
                  </div>
                `)
                .join("")
            : `<div class="focus-item"><div class="entity-subline">No extra unleased zips are available right now.</div></div>`}
        </div>
      </article>
    </div>
  `;
}

function renderUnavailable(unavailable) {
  if (!unavailable.length) {
    elements.noteworthyList.innerHTML = `<article class="empty-state">No blocked or externally used zips are visible in this slice.</article>`;
    return;
  }

  elements.noteworthyList.innerHTML = unavailable
    .map((zip) => {
      const issue = zip.incident ? `${zip.incident.source} · ${zip.incident.event} · ${zip.incident.error}` : zip.notesSummary;
      const reasonBadges = noteworthyReasons(zip).map((reason) => `<span class="${badgeClass(reason.tone)}">${reason.label}</span>`).join("");
      const leaseBadge = zip.lease ? `<span class="badge badge--secondary">${zip.lease.team}${zip.lease.detail ? ` · ${zip.lease.detail}` : ""}</span>` : "";
      const workOrderBadge = zip.workOrders[0] ? `<span class="badge badge--secondary">${zip.workOrders[0].title}</span>` : "";

      return `
        <article class="noteworthy-card">
          <div class="row-top">
            <div class="entity-title">
              <strong>${zip.zipName}</strong>
              <div class="entity-subline">${zip.tailNumber} · ${zip.program} · ${zip.site}</div>
            </div>
            <span class="${readinessBadgeClass(computeReadiness(zip))}">${computeReadiness(zip)}</span>
          </div>
          <div class="pill-row">
            ${reasonBadges}
            ${leaseBadge}
            ${workOrderBadge}
            ${zip.airworthy ? "" : `<a class="tool-link-chip" href="${zerpZipUrl(zip)}" target="_blank" rel="noreferrer">ZERP</a>`}
          </div>
          <p>${issue}</p>
          <div class="tool-link-row">
            <a class="tool-link-chip" href="${wranglerZipUrl(zip)}" target="_blank" rel="noreferrer">Wrangler</a>
            <a class="tool-link-chip" href="${seDashboardUrl(zip)}" target="_blank" rel="noreferrer">SE Dashboard</a>
            ${zip.cards[0] ? `<a class="tool-link-chip" href="${fleetScenarioCardUrl(zip.cards[0])}" target="_blank" rel="noreferrer">Fleet Scenario</a>` : ""}
          </div>
        </article>
      `;
    })
    .join("");
}

function populateSiteSelect() {
  const sites = [...new Set(zips.map((zip) => zip.site))].sort((a, b) => a.localeCompare(b));
  elements.siteSelect.innerHTML = `
    <option value="all">All Sites</option>
    ${sites.map((site) => `<option value="${site}">${site}</option>`).join("")}
  `;

  if (!sites.includes(selectedSite)) {
    selectedSite = "all";
  }

  elements.siteSelect.value = selectedSite;
}

function render() {
  const fleet = getVisibleFleet();
  const cards = cardsForRole(fleet);
  const available = availableZipsFleet(fleet, cards);
  const unavailable = unavailableZipsFleet(fleet);
  const noteworthy = selectedRole === "operator" ? operatorLinkedZips(fleet, cards).filter((zip) => noteworthyReasons(zip).length) : unavailable;

  document.body.setAttribute("data-role", selectedRole);
  elements.roleSelect.value = selectedRole;
  elements.roleCopy.textContent = ROLE_COPY[selectedRole];
  elements.latestUpdate.textContent = `Latest Update: ${formatNow()}`;

  renderSnapshot(fleet, cards, available, unavailable);
  renderSummary(cards, available, unavailable);
  renderTools();
  renderCards(cards, fleet);
  if (selectedRole === "lead") {
    renderLeadBoard(fleet, cards);
  } else if (selectedRole === "operator") {
    renderOperatorBoard(fleet, cards);
  } else {
    renderAvailable(available);
  }
  renderUnavailable(noteworthy);
}

function init() {
  elements.opsDate.textContent = `Ops Date: ${new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  })}`;

  populateSiteSelect();

  elements.roleSelect.addEventListener("change", (event) => {
    selectedRole = event.target.value;
    localStorage.setItem(ROLE_STORAGE_KEY, selectedRole);
    render();
  });

  elements.siteSelect.addEventListener("change", (event) => {
    selectedSite = event.target.value;
    localStorage.setItem(SITE_STORAGE_KEY, selectedSite);
    render();
  });

  render();
  window.setInterval(render, 15000);
}

init();
