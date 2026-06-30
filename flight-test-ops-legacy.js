const STALE_AIRCRAFT_THRESHOLD_MINUTES = 45;
const STUCK_MISSION_ID_THRESHOLD_MINUTES = 15;

const users = [
  { id: "u1", name: "Jordan Hale", role: "lead", site: "South Range" },
  { id: "u2", name: "Mina Park", role: "lead", site: "South Range" },
  { id: "u3", name: "Avery Quinn", role: "controller", site: "South Range" },
  { id: "u4", name: "Nina Torres", role: "controller", site: "North Lake" },
  { id: "u5", name: "Sam Patel", role: "operator", site: "South Range" },
  { id: "u6", name: "Riley Chen", role: "operator", site: "North Lake" },
  { id: "u7", name: "Alex Moreno", role: "fleet_health", site: "Nest 0" },
  { id: "u8", name: "Taylor Brooks", role: "ev3_manager", site: "Nest Z" }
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

const TEST_CARD_STATUSES = [
  "Completed",
  "Paused",
  "Active",
  "Ready to Work",
  "Back log",
  "Cancelled",
  "Waiting for Review",
  "Draft"
];

const scenarioData = {
  "TC-101": [
    createScenario("SCN-101-A", "Bravo climb trim sweep", "ACTIVE", 2, "Use the cleanest available ship for trim capture before the later corridor points.", "falcon-fsw-2026.04.rc-01", "Standard Falcon", "No", { passActual: 8, passNeed: 12, failActual: 1, failNeed: 0 }, { zip_ids: "p2-zip-701", site_id: "ANNA_6963", min_vehicle_soc: "80", min_droid_soc: "78", processing_deadline_secs: "180" }, [
      runRecord("Run #412", "COMPLETED"),
      runRecord("Run #411", "FAILED"),
      runRecord("Run #410", "COMPLETED")
    ]),
    createScenario("SCN-101-B", "High alpha expansion", "READY", 1, "Hold until the Bravo sweep is complete and winds stay in family.", "falcon-fsw-2026.04.rc-01", "Standard Falcon", "Yes", { passActual: 1, passNeed: 4, failActual: 0, failNeed: 0 }, { zip_ids: "p2-zip-706", site_id: "DAL_2427", min_vehicle_soc: "84", min_droid_soc: "80", processing_deadline_secs: "220" }, [
      runRecord("Run #173", "COMPLETED"),
      runRecord("Run #172", "CANCELLED")
    ])
  ],
  "TC-104": [
    createScenario("SCN-104-A", "Rack hover vibration", "PAUSED", 1, "Paused until rack instrumentation is revalidated on the target hardware revision.", "atlas-fsw-2026.04.rc-04", "Atlas payload rack rev C", "No", { passActual: 4, passNeed: 10, failActual: 2, failNeed: 0 }, { zip_ids: "p2-zip-704, p2-zip-705", site_id: "BUR_0220", min_vehicle_soc: "76", min_droid_soc: "74", processing_deadline_secs: "240" }, [
      runRecord("Run #928", "FAILED"),
      runRecord("Run #927", "CANCELLED"),
      runRecord("Run #926", "COMPLETED")
    ]),
    createScenario("SCN-104-B", "Transition rack sweep", "WAITING", 1, "Waiting on the blocked telemetry ship to clear before the transition sequence continues.", "atlas-fsw-2026.04.rc-05", "Atlas payload rack rev C", "No", { passActual: 2, passNeed: 8, failActual: 1, failNeed: 0 }, { zip_ids: "p2-zip-704", site_id: "CASCADE", min_vehicle_soc: "74", min_droid_soc: "72", processing_deadline_secs: "240" }, [
      runRecord("Run #615", "FAILED"),
      runRecord("Run #614", "COMPLETED")
    ])
  ],
  "TC-107": [
    createScenario("SCN-107-A", "Cold soak restart", "READY", 1, "Night can prep the soak. Sunrise executes restart timing and first stabilized segment.", "ev3-fsw-2026.04.rc-07", "Standard EV3", "Yes", { passActual: 0, passNeed: 3, failActual: 0, failNeed: 0 }, { zip_ids: "p2-zip-707", site_id: "DAL_2667", min_vehicle_soc: "82", min_droid_soc: "80", processing_deadline_secs: "300" }, [
      runRecord("Run #102", "CANCELLED")
    ])
  ],
  "TC-109": [
    createScenario("SCN-109-A", "Telemetry degraded-link timing", "ACTIVE", 1, "Controller stays on timing watch while the link-margin logic is exercised.", "falcon-fsw-2026.04.rc-02", "Standard Falcon", "No", { passActual: 6, passNeed: 10, failActual: 3, failNeed: 0 }, { zip_ids: "p2-zip-702", site_id: "AVIARY", min_vehicle_soc: "78", min_droid_soc: "74", processing_deadline_secs: "210" }, [
      runRecord("Run #544", "FAILED"),
      runRecord("Run #543", "COMPLETED"),
      runRecord("Run #542", "FAILED")
    ]),
    createScenario("SCN-109-B", "Telemetry rack recovery check", "BLOCKED", 1, "Hold until replacement telemetry rack parts are installed and cleared.", "falcon-fsw-2026.04.rc-12", "Standard Falcon", "No", { passActual: 1, passNeed: 5, failActual: 2, failNeed: 0 }, { zip_ids: "p2-zip-712", site_id: "FRISCO", min_vehicle_soc: "80", min_droid_soc: "76", processing_deadline_secs: "240" }, [
      runRecord("Run #331", "FAILED"),
      runRecord("Run #330", "CANCELLED")
    ])
  ],
  "TC-111": [
    createScenario("SCN-111-A", "Stop-box alignment validation", "DRAFT", 1, "Draft scenario waiting on patch release and first rollout review.", "atlas-fsw-2026.04.rc-14", "Atlas recovery patch set", "No", { passActual: 0, passNeed: 6, failActual: 0, failNeed: 0 }, { zip_ids: "p2-zip-714", site_id: "HARRIS_1960", min_vehicle_soc: "76", min_droid_soc: "74", processing_deadline_secs: "210" }, [
      runRecord("Run #011", "CANCELLED")
    ])
  ],
  "TC-113": [
    createScenario("SCN-113-A", "Sustained climb thermal margin", "READY", 1, "Sunrise preferred for lower ambient temperatures and cleaner recovery margin.", "ev3-fsw-2026.04.rc-08", "Standard EV3", "No", { passActual: 2, passNeed: 7, failActual: 1, failNeed: 0 }, { zip_ids: "p2-zip-708, p2-zip-709", site_id: "DENTON_4627", min_vehicle_soc: "86", min_droid_soc: "82", processing_deadline_secs: "240" }, [
      runRecord("Run #288", "FAILED"),
      runRecord("Run #287", "COMPLETED")
    ])
  ],
  "TC-115": [
    createScenario("SCN-115-A", "Nav stack sanity route hold", "BACKLOG", 1, "Backlog until the avionics mismatch investigation closes and the release is cleared.", "ev3-fsw-2026.04.rc-10", "Standard EV3", "No", { passActual: 0, passNeed: 5, failActual: 1, failNeed: 0 }, { zip_ids: "p2-zip-703, p2-zip-710", site_id: "BEDFORD_1178", min_vehicle_soc: "82", min_droid_soc: "78", processing_deadline_secs: "180" }, [
      runRecord("Run #090", "FAILED")
    ])
  ],
  "TC-118": [
    createScenario("SCN-118-A", "Crosswind retry baseline", "COMPLETED", 1, "Completed retry run held for reference until the next wind window opens.", "falcon-fsw-2026.04.rc-11", "Standard EV2", "Yes", { passActual: 4, passNeed: 4, failActual: 0, failNeed: 0 }, { zip_ids: "p2-zip-711", site_id: "FTW_7496", min_vehicle_soc: "78", min_droid_soc: "76", processing_deadline_secs: "160" }, [
      runRecord("Run #071", "COMPLETED"),
      runRecord("Run #070", "COMPLETED"),
      runRecord("Run #069", "COMPLETED")
    ])
  ]
};

function createScenario(id, title, status, maxSimultaneousRuns, notes, softwareVersion, hardwareConfig, runOnce, progress, context, runs) {
  return { id, title, status, maxSimultaneousRuns, notes, softwareVersion, hardwareConfig, runOnce, progress, context, runs };
}

function runRecord(label, status) {
  return { label, status };
}

function fleetScenarioCardUrl(cardId) {
  return `https://fleet-apps.integration.flyzipline.com/app/fleet-scenario/test-cards/${cardId}/`;
}

function zerpZipUrl(zip) {
  if (zip.incident?.maintenanceInstanceId) {
    return `https://zerp.flyzipline.com/maintenance/instances/${zip.incident.maintenanceInstanceId}`;
  }

  return "https://zerp.flyzipline.com/maintenance/instances/12499";
}

function operatorOptions() {
  return users.filter((user) => user.role === "operator");
}

function assigneeName(card) {
  return users.find((user) => user.id === card.assigneeId)?.name ?? "Unassigned";
}

function softwareDeployedForZip(program, tailNumber) {
  const suffix = tailNumber.slice(-2);

  if (program === "Falcon") {
    return `falcon-fsw-2026.04.rc-${suffix}`;
  }

  if (program === "Atlas") {
    return `atlas-fsw-2026.04.rc-${suffix}`;
  }

  return `ev3-fsw-2026.04.rc-${suffix}`;
}

const zips = [
  zip("z1", "Zip 01", "N701ZT", "Falcon", "Anna Walmart-6963", "Line 1", 183, "READY", true, false, 0, false, 18, "Ready for envelope expansion.", "Sam Patel", ["TC-101"], [], ["Routine handoff is current."], ["Mission Ready profile on latest sortie."], { team: "Fleet Scenario", detail: "TC-101" }, null, null, "P2M_1C54CB2E4000", 12),
  zip("z2", "Zip 02", "N702ZT", "Falcon", "Aviary", "Line 1", 184, "MONITORING", true, false, 0, false, 28, "Watching comms latency on climb.", "Sam Patel", ["TC-109"], [], ["Controller is watching link margin."], ["Latency trend improved after antenna swap."], { team: "Service Engineer", detail: "Avery Quinn" }, { stepsTaken: ["Check link margin", "Reset antenna"] }),
  zip("z3", "Zip 03", "N703ZT", "Falcon", "Bedford Walmart-1178", "Line 2", 185, "OFFLINE", false, true, 2, true, 192, "Offline after avionics discrepancy.", "Sam Patel", ["TC-115"], workOrders("Avionics bus harness inspection", "IN_PROGRESS", "HIGH"), ["Pinned: aircraft grounded pending review."], ["Aborted sortie after mismatch alert."], { team: "Service Engineer", detail: "Nina Torres" }, { stepsTaken: ["Ground ship", "Open harness inspection"] }, { source: "ZERP", event: "DLBed", error: "Avionics bus mismatch on launch", maintenanceInstanceId: "12499" }),
  zip("z4", "Zip 04", "N704ZT", "Atlas", "Burleson Walmart-0220", "Line 2", 186, "MAINTENANCE", false, true, 1, true, 96, "Gear actuator replacement in progress.", "Riley Chen", ["TC-104"], workOrders("Landing gear actuator replacement", "OPEN", "HIGH"), ["Part removed and awaiting install."], ["Taxi rollout scrubbed due to actuator response."], { team: "Fleet Wrangler", detail: "Riley Chen" }, { stepsTaken: ["Isolate fault", "Remove actuator"] }, { source: "Fleet Wrangler", event: "Paraland", error: "Landing gear actuator fault", maintenanceInstanceId: "12504" }),
  zip("z5", "Zip 05", "N705ZT", "Atlas", "Cascade", "Line 3", 187, "BLOCKED", true, false, 3, true, 74, "Blocked by open discrepancy on telemetry bus.", "Riley Chen", ["TC-104"], [], ["Telemetry bus discrepancy still open."], ["Previous mission ended with instrumentation flags."], { team: "Delivery Apps", detail: "" }, { stepsTaken: ["Capture fault logs", "Freeze assignment"] }, { source: "ZERP", event: "Fault", error: "Telemetry bus fault" }),
  zip("z6", "Zip 06", "N706ZT", "Atlas", "Dallas Walmart-2427", "Line 1", 188, "FLYING", true, false, 0, false, 2, "Active on sortie window Bravo.", "Sam Patel", ["TC-101"], [], ["Live flight window active."], ["Currently airborne on window Bravo."], { team: "Fleet Scenario", detail: "TC-101" }, null, null, "P2M_1C53F3B97E6E4000", 3),
  zip("z7", "Zip 07", "N707ZT", "Orion", "Dallas Walmart-2667", "Line 1", 189, "READY", true, false, 0, false, 11, "Payload integration complete.", "Riley Chen", ["TC-107"], [], ["Cold restart setup complete."], ["Recovered nominally from last baseline."], { team: "Fleet Wrangler", detail: "Riley Chen" }),
  zip("z8", "Zip 08", "N708ZT", "Orion", "Denton Walmart-4627", "Line 2", 190, "MONITORING", true, true, 0, false, 54, "Needs WO for recurring pitot seal inspection.", "Riley Chen", ["TC-113"], [], ["Work order still needs creation."], ["Seal wear trend noted post-flight."], { team: "Service Engineer", detail: "Nina Torres" }, { stepsTaken: ["Capture seal wear"] }, { source: "ZERP", event: "Inspection", error: "Pitot seal wear trend" }),
  zip("z9", "Zip 09", "N709ZT", "Orion", "DeSoto Walmart-3432", "Line 3", 191, "OFFLINE", false, true, 4, true, 288, "Grounded pending propulsion review.", "Riley Chen", ["TC-113"], workOrders("Propulsion thermal review", "IN_PROGRESS", "HIGH"), ["Engineering review in progress."], ["Aborted climb due to thermal margin exceedance."], { team: "Service Engineer", detail: "Mina Park" }, { stepsTaken: ["Pull propulsion logs", "Ground aircraft"] }, { source: "ZERP", event: "DLBed", error: "Propulsion thermal exceedance", maintenanceInstanceId: "12518" }),
  zip("z10", "Zip 10", "N710ZT", "Orion", "Ennis Walmart-0286", "Line 2", 192, "READY", true, false, 0, false, 20, "Cleared after software load verification and currently unleased.", "Sam Patel", ["TC-115"], [], ["Software load verification signed."], ["Regression sortie complete."], null),
  zip("z11", "Zip 11", "N711ZT", "Falcon", "Fort Worth 7496 N Beach", "Line 3", 193, "MONITORING", true, false, 1, false, 120, "Last flown outside freshness threshold.", "Sam Patel", ["TC-118"], [], ["Needs refresh sortie before card attempt."], ["No issues, but freshness clock is stale."], { team: "Fleet Scenario", detail: "TC-118" }, { stepsTaken: ["Flag freshness"] }, null, "P2M_1C5420A93C130000", 37),
  zip("z12", "Zip 12", "N712ZT", "Falcon", "Frisco Preston Lebanon Crossing", "Line 1", 194, "BLOCKED", true, true, 2, true, 144, "Hold until work order parts arrive.", "Sam Patel", ["TC-109"], workOrders("Telemetry rack part replacement", "OPEN", "HIGH"), ["Parts ETA pending."], ["Card still blocked by replacement lead time."], { team: "Fleet Wrangler", detail: "Sam Patel" }, { stepsTaken: ["Raise work order", "Request replacement"] }, { source: "Fleet Wrangler", event: "Hold", error: "Telemetry rack awaiting parts" }),
  zip("z13", "Zip 13", "N713ZT", "Atlas", "Greenville Walmart-0427", "Line 2", 195, "MAINTENANCE", false, true, 1, true, 216, "Cooling duct replacement open.", "Riley Chen", ["TC-111"], workOrders("Cooling duct replacement", "IN_PROGRESS", "HIGH"), ["Maintenance window extended into tomorrow."], ["Thermal duct damage found after recovery."], { team: "Service Engineer", detail: "Jordan Hale" }, { stepsTaken: ["Document damage", "Start replacement"] }, { source: "Fleet Wrangler", event: "Paraland", error: "Cooling duct damage after recovery", maintenanceInstanceId: "12527" }),
  zip("z14", "Zip 14", "N714ZT", "Atlas", "Harris County 10650 FM 1960", "Line 3", 196, "READY", true, false, 0, false, 14, "Ready for flutter baseline card.", "Riley Chen", ["TC-111"], [], ["Preferred baseline ship."], ["Clean post-flight inspection."], { team: "Fleet Scenario", detail: "TC-111" }, null, null, "P2M_1C543436D21D000", 9),
  zip("z15", "Zip 15", "N715ZT", "Falcon", "Houston Hub 1", "Line 2", 197, "READY", true, false, 0, false, 40, "Holding clean and unleased for the next weather window.", "Sam Patel", ["TC-118"], [], ["Queued for retry if weather holds."], ["Wind hold carried over from previous window."], null),
  zip("z16", "Zip 16", "N716ZT", "Orion", "Nest 0", "Line 1", 198, "READY", true, false, 0, false, 9, "Clean spare ship available for pickup if another card needs coverage.", "Sam Patel", [], [], ["Spare ship is staged and available."], ["Post-flight checks complete and released back to ops."], null)
];

function zip(id, zipName, tailNumber, program, site, flightLine, towerDock, currentStatus, airworthy, needsWorkOrder, discrepanciesOpen, blocked, minutesSinceFlight, notesSummary, operator, cards, workOrdersList, notes, history, lease, actions = null, incident = null, missionId = "", missionAgeMinutes = null) {
  return {
    id,
    zipName,
    tailNumber,
    program,
    site,
    softwareDeployed: softwareDeployedForZip(program, tailNumber),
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
    workOrders: workOrdersList,
    notes,
    history,
    lease,
    actions,
    incident,
    missionId,
    missionAgeMinutes
  };
}

function workOrders(title, status, severity) {
  return [{ title, status, severity }];
}

const roleConfig = {
  lead: {
    dashboardTitle: "Lead overview",
    mainTitle: "Fleet readiness board",
    summary: (fleet) => [
      metric("Fleet Size", fleet.length, "Aircraft in today’s test picture."),
      metric("Airworthy", fleet.filter((zip) => computeReadiness(zip) === "Airworthy").length, "Aircraft available for useful work."),
      metric("Cards at risk", countCardsAtRisk(fleet), "High-risk cards or blocked assignments."),
      metric("Zips needing attention", fleet.filter((zip) => noteworthyReasons(zip).length).length, "Aircraft needing a decision.")
    ],
    heroCopy: "Lead view centers on fleet readiness, cards at risk, and zips that need sequencing or escalation.",
    snapshot: (fleet) => [
      {
        label: "Highest-risk card",
        value: highestRiskCard(fleet).label,
        description: "The most severe active test card linked to the aircraft in the current slice."
      },
      {
        label: "Offline Aircraft",
        value: fleet.filter((zip) => zip.currentStatus === "OFFLINE").length,
        description: "Aircraft unavailable for scheduling because they are grounded or out of service."
      },
      {
        label: "Blocked Aircraft",
        value: fleet.filter((zip) => zip.blocked).length,
        description: "Aircraft stopped by discrepancies, parts, maintenance work, or approval gates."
      },
      {
        label: "North Lake",
        value: fleet.filter((zip) => zip.site === "North Lake").length,
        description: "How many currently visible aircraft belong to the North Lake test site."
      }
    ]
  },
  controller: {
    dashboardTitle: "Controller overview",
    mainTitle: "Live aircraft board",
    summary: (fleet) => [
      metric("Active Zips", controllerBoardFleet(fleet).length, "Zips currently flying or ready for controller awareness."),
      metric("Assigned Tests", cardsForCurrentRole(fleet).length, "Tests in the current controller slice."),
      metric("6 Pack", sixPackFleet(fleet).length, "Zips currently staged in tower 183-188."),
      metric("Zips needing attention", fleet.filter((zip) => noteworthyReasons(zip).length).length, "Zips that need controller visibility or sequencing.")
    ],
    heroCopy: "Controller view centers on live aircraft activity, attention zips, and quick operational scanning.",
    snapshot: (fleet) => [
      {
        label: "Flying",
        value: fleet.filter((zip) => computeReadiness(zip) === "Flying").length,
        description: "Zips actively flying in the current slice."
      },
      {
        label: "Ready",
        value: fleet.filter((zip) => computeReadiness(zip) === "Ready").length,
        description: "Zips that appear ready for controller use."
      },
      {
        label: "Assigned tests",
        value: cardsForCurrentRole(fleet).length,
        description: "Tests currently relevant to the controller slice."
      },
      {
        label: "Stale zips",
        value: fleet.filter(isStale).length,
        description: "Zips that may need a fresher sortie before the next test use."
      }
    ]
  },
  operator: {
    dashboardTitle: "Operator overview",
    mainTitle: "Assigned card and zip board",
    summary: (fleet) => {
      return [
        metric("Working test cards", operatorSelectedCards(fleet).length, "Tests you are actively working right now."),
        metric("Connected zips", operatorLinkedZips(fleet).length, "Zips already connected to your assigned tests."),
        metric("Available extra zips", operatorCompatibleSpareZips(fleet).length, "Extra zips that match the software required by your working cards."),
        metric("Zips needing attention", operatorLinkedZips(fleet).filter((zip) => noteworthyReasons(zip).length).length, "Assigned-card zips that still need attention.")
      ];
    },
    heroCopy: "Operator view centers on assigned test cards, linked zips, and blockers tied to those cards.",
    snapshot: (fleet) => {
      return [
        {
          label: "Assigned test cards",
          value: cardsForCurrentRole(fleet).length,
          description: "Tests currently assigned to you."
        },
        {
          label: "Working cards",
          value: operatorSelectedCards(fleet).length,
          description: "Assigned cards you marked as active right now."
        },
        {
          label: "Connected zips",
          value: operatorLinkedZips(fleet).length,
          description: "Zips tied to the cards you are actively working."
        },
        {
          label: "Stale zips",
          value: operatorLinkedZips(fleet).filter(isStale).length,
          description: "Assigned-card zips that may need a fresher sortie."
        },
        {
          label: "Not airworthy",
          value: operatorLinkedZips(fleet).filter((zip) => !zip.airworthy || zip.needsWorkOrder).length,
          description: "Assigned-card zips that are not currently airworthy."
        }
      ];
    }
  },
  fleet_health: {
    dashboardTitle: "Fleet health overview",
    mainTitle: "Fleet health board",
    summary: (fleet) => [
      metric("Not Airworthy", fleet.filter((zip) => !zip.airworthy || zip.needsWorkOrder).length, "Zips that need maintenance release or work-order action."),
      metric("Move to 6 Pack", fleet.filter(needsSixPack).length, "Zips that should be routed into the 6 pack maintenance dock."),
      metric("6 Pack", sixPackFleet(fleet).length, "Zips currently sitting in tower 183-188."),
      metric("Zips needing attention", fleet.filter((zip) => noteworthyReasons(zip).length).length, "All zips that still need fleet health follow-up.")
    ],
    heroCopy: "Fleet health centers on non-airworthy zips, 6 pack moves, and the broader maintenance attention queue.",
    snapshot: (fleet) => [
      {
        label: "Offline zips",
        value: fleet.filter((zip) => zip.currentStatus === "OFFLINE").length,
        description: "Zips that are currently offline and unavailable for fleet health recovery work."
      },
      {
        label: "Open work orders",
        value: fleet.filter((zip) => zip.workOrders.length > 0).length,
        description: "Zips that already have a maintenance work order open."
      },
      {
        label: "Stale zips",
        value: fleet.filter(isStale).length,
        description: "Zips that have fallen outside the freshness threshold and may need a refresh or maintenance check."
      },
      {
        label: "Paraland / DLB",
        value: fleet.filter((zip) => ["Paraland", "DLBed"].includes(zip.incident?.event)).length,
        description: "Recent abnormal events that usually drive deeper fleet health review."
      }
    ]
  },
  ev3_manager: {
    dashboardTitle: "EV3 fleet overview",
    mainTitle: "EV3 health board",
    summary: (fleet) => {
      const ev3 = ev3Fleet(fleet);
      return [
        metric("EV3 Zips", ev3.length, "EV3-configured zips in the current site slice."),
        metric("Not Airworthy", ev3.filter((zip) => !zip.airworthy || zip.needsWorkOrder).length, "EV3 zips that need maintenance release or work-order action."),
        metric("Move to 6 Pack", ev3.filter(needsSixPack).length, "EV3 zips that should be routed into the 6 pack maintenance dock."),
        metric("Zips needing attention", ev3.filter((zip) => noteworthyReasons(zip).length).length, "EV3 zips that still need fleet health follow-up.")
      ];
    },
    heroCopy: "EV3 fleet manager view focuses on EV3 readiness, EV3 moves into 6 pack, and EV3 attention items.",
    snapshot: (fleet) => {
      const ev3 = ev3Fleet(fleet);
      return [
        {
          label: "Offline EV3",
          value: ev3.filter((zip) => zip.currentStatus === "OFFLINE").length,
          description: "EV3 zips that are currently offline."
        },
        {
          label: "Open work orders",
          value: ev3.filter((zip) => zip.workOrders.length > 0).length,
          description: "EV3 zips with an active maintenance work order."
        },
        {
          label: "Stale EV3",
          value: ev3.filter(isStale).length,
          description: "EV3 zips outside the freshness threshold."
        },
        {
          label: "Paraland / DLB",
          value: ev3.filter((zip) => ["Paraland", "DLBed"].includes(zip.incident?.event)).length,
          description: "Recent abnormal EV3 events that usually drive deeper review."
        }
      ];
    }
  }
};

const elements = {
  opsDate: document.querySelector("#ops-date"),
  latestUpdate: document.querySelector("#latest-update"),
  roleFilter: document.querySelector("#role-filter"),
  roleFilterLabel: document.querySelector("#role-filter-label"),
  siteFilter: document.querySelector("#site-filter"),
  siteFilterLabel: document.querySelector("#site-filter-label"),
  siteFilterSearch: document.querySelector("#site-filter-search"),
  cardsFilterRow: document.querySelector("#cards-filter-row"),
  savedViewsMenu: document.querySelector("#saved-views-menu"),
  savedViewsLabel: document.querySelector("#saved-views-label"),
  savedViewsContent: document.querySelector("#saved-views-content"),
  cardSiteFilter: document.querySelector("#card-site-filter"),
  cardSiteFilterLabel: document.querySelector("#card-site-filter-label"),
  cardSiteFilterContent: document.querySelector("#card-site-filter-content"),
  cardShiftFilter: document.querySelector("#card-shift-filter"),
  cardShiftFilterLabel: document.querySelector("#card-shift-filter-label"),
  cardShiftFilterContent: document.querySelector("#card-shift-filter-content"),
  cardPriorityFilter: document.querySelector("#card-priority-filter"),
  cardPriorityFilterLabel: document.querySelector("#card-priority-filter-label"),
  cardPriorityFilterContent: document.querySelector("#card-priority-filter-content"),
  cardStatusFilter: document.querySelector("#card-status-filter"),
  cardStatusFilterLabel: document.querySelector("#card-status-filter-label"),
  cardStatusFilterContent: document.querySelector("#card-status-filter-content"),
  cardCategoryFilter: document.querySelector("#card-category-filter"),
  cardCategoryFilterLabel: document.querySelector("#card-category-filter-label"),
  cardCategoryFilterContent: document.querySelector("#card-category-filter-content"),
  unassignVisibleButton: document.querySelector("#unassign-visible-button"),
  roleCopy: document.querySelector("#role-copy"),
  snapshotRole: document.querySelector("#snapshot-role"),
  snapshotGrid: document.querySelector("#snapshot-grid"),
  cardsPanel: document.querySelector("#cards-panel"),
  dashboardTitle: document.querySelector("#dashboard-title"),
  summaryGrid: document.querySelector("#summary-grid"),
  mainPanelTitle: document.querySelector("#main-panel-title"),
  cardFilterControl: document.querySelector("#card-filter-control"),
  mainPanelContent: document.querySelector("#main-panel-content"),
  controllerSpecialSection: document.querySelector("#controller-special-section"),
  controllerSpecialContent: document.querySelector("#controller-special-content"),
  noteworthyList: document.querySelector("#noteworthy-list"),
  cardsPanelContent: document.querySelector("#cards-panel-content")
};

let selectedRole = "controller";
const ROLE_STORAGE_KEY = "zipops-selected-role";
const USER_STORAGE_KEY = "zipops-selected-user";
const SAVED_VIEWS_STORAGE_KEY = "zipops-operator-saved-views";
const AUTO_REFRESH_INTERVAL_MS = 15000;
let selectedUserId = "u5";
let selectedSavedView = "all";
let selectedAssignedCardIds = [];
let expandedCardIds = [];
let expandedScenarioIds = [];
const cardFilterState = {
  sites: [],
  shifts: [],
  priorities: [],
  statuses: [],
  categories: []
};
const builtInSavedViews = {
  all: { label: "All Cards", filters: { sites: [], shifts: [], priorities: [], statuses: [], categories: [] } },
  sunrise: { label: "Sunrise", filters: { sites: [], shifts: ["Sunrise"], priorities: [], statuses: [], categories: [] } },
  "high-priority": { label: "High Priority", filters: { sites: [], shifts: [], priorities: ["P1"], statuses: [], categories: [] } },
  "ready-work": { label: "Ready to Work", filters: { sites: [], shifts: [], priorities: [], statuses: ["Ready to Work"], categories: [] } }
};
let hiddenBuiltInSavedViews = [];
let customSavedViews = {};

const ROLE_LABELS = {
  lead: "Lead",
  controller: "Controller",
  operator: "Operator",
  fleet_health: "Fleet Health",
  ev3_manager: "EV3 Fleet Manager"
};

function roleLabel(role) {
  return ROLE_LABELS[role] ?? role;
}

function usersForRole(role) {
  return users.filter((user) => user.role === role);
}

function currentUser() {
  return users.find((user) => user.id === selectedUserId) ?? users[0];
}

function currentOperatorName() {
  return currentUser().name;
}

function assignedCardsStorageKey() {
  return `zipops-assigned-cards-${selectedUserId}`;
}

function syncSelectedUserForRole() {
  const allowed = usersForRole(selectedRole);

  if (!allowed.some((user) => user.id === selectedUserId)) {
    selectedUserId = allowed[0]?.id ?? selectedUserId;
  }
}

function metric(label, value, detail) {
  return { label, value, detail };
}

function snapshot(label, value) {
  return { label, value, description: "" };
}

function updateRoleFilterLabel() {
  elements.roleFilterLabel.textContent = roleLabel(selectedRole);
}

function syncRoleInputs() {
  elements.roleFilter.querySelectorAll('input[name="role-filter-option"]').forEach((input) => {
    input.checked = input.value === selectedRole;
  });
}

function isStale(zip) {
  return zip.minutesSinceFlight >= STALE_AIRCRAFT_THRESHOLD_MINUTES;
}

function hasStuckMissionId(zip) {
  const ageMinutes = zip.missionAgeMinutes ?? zip.minutesSinceFlight;
  return Boolean(zip.missionId) && zip.currentStatus !== "FLYING" && ageMinutes >= STUCK_MISSION_ID_THRESHOLD_MINUTES;
}

function noteworthyReasons(zip) {
  const reasons = [];
  const needsWorkOrder = zip.needsWorkOrder || (!zip.airworthy && zip.workOrders.length === 0);

  if (!zip.airworthy || needsWorkOrder) reasons.push({ label: "Not Airworthy", severity: "CRITICAL" });
  if (zip.workOrders.length) reasons.push({ label: "Work Order", severity: "LOW" });
  if (needsWorkOrder && !zip.workOrders.length) reasons.push({ label: "Needs Work Order", severity: "CRITICAL" });
  if (zip.currentStatus === "OFFLINE") reasons.push({ label: "Offline", severity: "CRITICAL" });
  if (isStale(zip)) reasons.push({ label: "Stale Aircraft", severity: "MEDIUM" });
  if (zip.discrepanciesOpen > 0) reasons.push({ label: "Open Discrepancies", severity: "HIGH" });
  if (zip.blocked) reasons.push({ label: "Blocked", severity: "HIGH" });
  if (hasStuckMissionId(zip)) reasons.push({ label: "Stuck Mission ID", severity: "HIGH" });

  return reasons;
}

function computeReadiness(zip) {
  if (zip.currentStatus === "OFFLINE") return "Offline";
  if (zip.blocked) return "Blocked";
  if (zip.currentStatus === "FLYING" || zip.currentStatus === "MONITORING") return "Flying";
  return "Ready";
}

function wranglerZipUrl(zip) {
  return `https://wrangler.flyzipline.com/zips/${zip.id}`;
}

function seDashboardUrl(zip) {
  return `https://se-dashboard.flyzipline.com/zips/${zip.id}`;
}

function isInUseElsewhere(zip) {
  return Boolean(zip.lease && zip.lease.team !== "Fleet Scenario");
}

function isAvailableForTest(zip) {
  const needsWorkOrder = zip.needsWorkOrder || (!zip.airworthy && zip.workOrders.length === 0);
  return zip.airworthy && !needsWorkOrder && !zip.workOrders.length && !zip.blocked && !isInUseElsewhere(zip) && !["OFFLINE", "MAINTENANCE", "FLYING"].includes(zip.currentStatus);
}

function countCardsAtRisk(fleet) {
  const seen = new Set();
  fleet.forEach((zip) => {
    zip.cards.forEach((cardId) => {
      const card = testCards.find((item) => item.id === cardId);
      if (card && ["HIGH", "CRITICAL"].includes(card.risk)) seen.add(card.id);
      if (zip.blocked) seen.add(cardId);
    });
  });
  return seen.size;
}

function highestRiskCard(fleet) {
  const linked = fleet.flatMap((zip) => zip.cards.map((cardId) => testCards.find((item) => item.id === cardId))).filter(Boolean);
  const order = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };
  const card = linked.sort((a, b) => order[b.risk] - order[a.risk])[0];
  return card ? { label: `${card.id} · ${card.title}` } : { label: "None" };
}

function getVisibleFleet() {
  const selectedSites = Array.from(elements.siteFilter.querySelectorAll("input:checked")).map((input) => input.value);

  return zips.filter((zip) => {
    const siteOk = selectedSites.length === 0 || selectedSites.includes(zip.site);
    return siteOk;
  });
}

function updateSiteFilterLabel() {
  const selectedSites = Array.from(elements.siteFilter.querySelectorAll("input:checked")).map((input) => input.value);

  if (selectedSites.length === 0) {
    elements.siteFilterLabel.textContent = "All Sites";
  } else if (selectedSites.length === 1) {
    elements.siteFilterLabel.textContent = selectedSites[0];
  } else {
    elements.siteFilterLabel.textContent = `${selectedSites.length} Sites Selected`;
  }
}

function cardSites(card, fleet = zips) {
  return [...new Set(findCardZips(card.id, fleet).map((zip) => zip.site))].sort();
}

function cardsForCurrentRole(fleet = zips) {
  if (selectedRole === "operator") {
    return testCards.filter((card) => card.assigneeId === selectedUserId);
  }

  return testCards.filter((card) => findCardZips(card.id, fleet).length > 0);
}

function allSiteOptions() {
  return Array.from(elements.siteFilter.querySelectorAll('input[type="checkbox"]'))
    .map((input) => input.value)
    .sort((a, b) => a.localeCompare(b));
}

function operatorAssignedCards() {
  return testCards.filter((card) => card.assigneeId === selectedUserId);
}

function cardFilterOptions() {
  const sourceCards = cardsForCurrentRole();
  return {
    sites: allSiteOptions(),
    shifts: [...new Set(sourceCards.flatMap((card) => card.shifts))].sort(),
    priorities: ["P0", "P1", "P2", "P3", "P4"],
    statuses: TEST_CARD_STATUSES,
    categories: [...new Set(sourceCards.map((card) => card.category))].sort()
  };
}

function updateMultiLabel(values, fallback, singular, labelEl) {
  if (values.length === 0) {
    labelEl.textContent = fallback;
  } else if (values.length === 1) {
    labelEl.textContent = values[0];
  } else {
    labelEl.textContent = `${values.length} ${singular}`;
  }
}

function updateCardFilterLabels() {
  updateMultiLabel(cardFilterState.sites, "All Sites", "Sites", elements.cardSiteFilterLabel);
  updateMultiLabel(cardFilterState.shifts, "All Shifts", "Shifts", elements.cardShiftFilterLabel);
  updateMultiLabel(cardFilterState.priorities, "All Priorities", "Priorities", elements.cardPriorityFilterLabel);
  updateMultiLabel(cardFilterState.statuses, "All Statuses", "Statuses", elements.cardStatusFilterLabel);
  updateMultiLabel(cardFilterState.categories, "All Categories", "Categories", elements.cardCategoryFilterLabel);
}

function allSavedViews() {
  const visibleBuiltIns = Object.fromEntries(
    Object.entries(builtInSavedViews).filter(([id]) => !hiddenBuiltInSavedViews.includes(id))
  );

  return { ...visibleBuiltIns, ...customSavedViews };
}

function selectedSavedViewLabel() {
  if (selectedSavedView === "custom") {
    return "Custom View";
  }

  return allSavedViews()[selectedSavedView]?.label ?? "Saved Views";
}

function updateSavedViewsLabel() {
  if (!elements.savedViewsLabel) {
    return;
  }

  elements.savedViewsLabel.textContent = selectedSavedViewLabel();
}

function renderSavedViewsMenu() {
  const views = allSavedViews();

  elements.savedViewsContent.innerHTML = `
    ${Object.entries(views)
      .map(
        ([id, view]) => `
          <div class="saved-view-row">
            <button type="button" class="filter-action filter-action--full ${selectedSavedView === id ? "filter-action--active" : ""}" data-saved-view="${id}">
              ${view.label}
            </button>
            <button type="button" class="filter-action filter-action--danger filter-action--icon" aria-label="Delete ${view.label}" title="Delete ${view.label}" data-delete-saved-view="${id}">x</button>
          </div>
        `
      )
      .join("")}
    <button type="button" class="filter-action filter-action--full" data-save-current-view="true">Save current view</button>
  `;
}

function renderCardFilterMenu(target, items, group) {
  target.innerHTML = `
    <button type="button" class="filter-action" data-card-group="${group}" data-card-action="all">Select all</button>
    <button type="button" class="filter-action" data-card-group="${group}" data-card-action="none">Select none</button>
    ${items
      .map(
        (item) => `
          <label class="filter-chip">
            <input type="checkbox" data-card-group="${group}" value="${item}" />
            ${item}
          </label>
        `
      )
      .join("")}
  `;
}

function syncCardFilterInputs() {
  document.querySelectorAll("[data-card-group]").forEach((input) => {
    if (input.matches('input[type="checkbox"]')) {
      const group = input.getAttribute("data-card-group");
      input.checked = cardFilterState[group].includes(input.value);
    }
  });
}

function initCardFilters() {
  const options = cardFilterOptions();
  renderCardFilterMenu(elements.cardSiteFilterContent, options.sites, "sites");
  renderCardFilterMenu(elements.cardShiftFilterContent, options.shifts, "shifts");
  renderCardFilterMenu(elements.cardPriorityFilterContent, options.priorities, "priorities");
  renderCardFilterMenu(elements.cardStatusFilterContent, options.statuses, "statuses");
  renderCardFilterMenu(elements.cardCategoryFilterContent, options.categories, "categories");
  syncCardFilterInputs();
  updateCardFilterLabels();
  renderSavedViewsMenu();
  updateSavedViewsLabel();
}

function setCardFilterGroup(group, checked) {
  const options = cardFilterOptions();
  cardFilterState[group] = checked ? [...options[group]] : [];
  selectedSavedView = "custom";
  syncCardFilterInputs();
  updateCardFilterLabels();
  updateSavedViewsLabel();
  renderSavedViewsMenu();
  render();
}

function applySavedView(viewId) {
  selectedSavedView = viewId;
  const view = allSavedViews()[viewId];

  cardFilterState.sites = [];
  cardFilterState.shifts = [];
  cardFilterState.priorities = [];
  cardFilterState.statuses = [];
  cardFilterState.categories = [];

  if (view) {
    cardFilterState.sites = [...view.filters.sites];
    cardFilterState.shifts = [...view.filters.shifts];
    cardFilterState.priorities = [...view.filters.priorities];
    cardFilterState.statuses = [...view.filters.statuses];
    cardFilterState.categories = [...(view.filters.categories ?? [])];
  }

  syncCardFilterInputs();
  updateCardFilterLabels();
  updateSavedViewsLabel();
  renderSavedViewsMenu();
  elements.savedViewsMenu.removeAttribute("open");
  render();
}

function persistCustomSavedViews() {
  localStorage.setItem(SAVED_VIEWS_STORAGE_KEY, JSON.stringify(customSavedViews));
}

function persistHiddenBuiltInSavedViews() {
  localStorage.setItem(`${SAVED_VIEWS_STORAGE_KEY}-hidden-builtins`, JSON.stringify(hiddenBuiltInSavedViews));
}

function loadCustomSavedViews() {
  const raw = localStorage.getItem(SAVED_VIEWS_STORAGE_KEY);

  if (!raw) {
    customSavedViews = {};
    return;
  }

  try {
    customSavedViews = JSON.parse(raw);
  } catch {
    customSavedViews = {};
  }
}

function loadHiddenBuiltInSavedViews() {
  const raw = localStorage.getItem(`${SAVED_VIEWS_STORAGE_KEY}-hidden-builtins`);

  if (!raw) {
    hiddenBuiltInSavedViews = [];
    return;
  }

  try {
    const parsed = JSON.parse(raw);
    hiddenBuiltInSavedViews = Array.isArray(parsed) ? parsed : [];
  } catch {
    hiddenBuiltInSavedViews = [];
  }
}

function saveCurrentView() {
  const name = window.prompt("Name this saved view");

  if (!name) {
    return;
  }

  const id = `custom-${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || Date.now()}`;

  customSavedViews[id] = {
    label: name.trim(),
    filters: {
      sites: [...cardFilterState.sites],
      shifts: [...cardFilterState.shifts],
      priorities: [...cardFilterState.priorities],
      statuses: [...cardFilterState.statuses],
      categories: [...cardFilterState.categories]
    }
  };

  selectedSavedView = id;
  persistCustomSavedViews();
  updateSavedViewsLabel();
  renderSavedViewsMenu();
  elements.savedViewsMenu.removeAttribute("open");
}

function deleteSavedView(viewId) {
  const label = allSavedViews()[viewId]?.label ?? builtInSavedViews[viewId]?.label ?? "this saved view";

  if (!window.confirm(`Delete ${label}?`)) {
    return;
  }

  if (customSavedViews[viewId]) {
    delete customSavedViews[viewId];
    persistCustomSavedViews();
  } else if (builtInSavedViews[viewId] && !hiddenBuiltInSavedViews.includes(viewId)) {
    hiddenBuiltInSavedViews = [...hiddenBuiltInSavedViews, viewId];
    persistHiddenBuiltInSavedViews();
  } else {
    return;
  }

  if (selectedSavedView === viewId) {
    selectedSavedView = "all";
    if (!allSavedViews().all) {
      hiddenBuiltInSavedViews = hiddenBuiltInSavedViews.filter((id) => id !== "all");
      persistHiddenBuiltInSavedViews();
    }
    applySavedView("all");
    return;
  }

  updateSavedViewsLabel();
  renderSavedViewsMenu();
}

function filteredCards(fleet) {
  const sourceCards = cardsForCurrentRole(fleet);
  return sourceCards.filter((card) => {
    const sites = cardSites(card, fleet);
    const siteMatch = cardFilterState.sites.length === 0 || sites.some((site) => cardFilterState.sites.includes(site));
    const shiftMatch = cardFilterState.shifts.length === 0 || card.shifts.some((shift) => cardFilterState.shifts.includes(shift));
    const priorityMatch = cardFilterState.priorities.length === 0 || cardFilterState.priorities.includes(priorityLabel(card.risk));
    const statusMatch = cardFilterState.statuses.length === 0 || cardFilterState.statuses.includes(card.status);
    const categoryMatch = cardFilterState.categories.length === 0 || cardFilterState.categories.includes(card.category);
    return siteMatch && shiftMatch && priorityMatch && statusMatch && categoryMatch;
  });
}

function operatorSelectedCards(fleet) {
  const assignedCards = cardsForCurrentRole(fleet);
  const selectedSet = new Set(selectedAssignedCardIds);
  return assignedCards.filter((card) => selectedSet.has(card.id));
}

function operatorLinkedZips(fleet) {
  const selectedCardIds = new Set(operatorSelectedCards(fleet).map((card) => card.id));
  return fleet.filter((zip) => zip.cards.some((cardId) => selectedCardIds.has(cardId)));
}

function operatorSpareZips(fleet) {
  return fleet.filter((zip) => {
    const noLease = !zip.lease;
    const noCards = zip.cards.length === 0;
    return noLease && noCards && zip.airworthy && !zip.blocked && !zip.needsWorkOrder && zip.currentStatus !== "OFFLINE";
  });
}

function operatorRequiredSoftwareVersions(fleet) {
  return [...new Set(
    operatorSelectedCards(fleet)
      .flatMap((card) => scenariosForCard(card.id).map((scenario) => scenario.softwareVersion))
      .filter(Boolean)
  )];
}

function operatorCompatibleSpareZips(fleet) {
  const requiredSoftware = operatorRequiredSoftwareVersions(fleet);

  if (requiredSoftware.length === 0) {
    return [];
  }

  return operatorSpareZips(fleet).filter((zip) => requiredSoftware.includes(zip.softwareDeployed));
}

function availableZipsFleet(fleet) {
  const visibleCardIds = new Set(filteredCards(fleet).map((card) => card.id));

  return fleet
    .filter(isAvailableForTest)
    .filter((zip) => visibleCardIds.size === 0 || zip.cards.length === 0 || zip.cards.some((cardId) => visibleCardIds.has(cardId)))
    .sort((a, b) => a.minutesSinceFlight - b.minutesSinceFlight);
}

function unavailableZipsFleet(fleet) {
  return fleet
    .filter((zip) => !isAvailableForTest(zip))
    .sort((a, b) => noteworthyReasons(b).length - noteworthyReasons(a).length);
}

function loadAssignedCardsForUser() {
  const raw = localStorage.getItem(assignedCardsStorageKey());

  if (!raw) {
    selectedAssignedCardIds = [];
    return;
  }

  try {
    const parsed = JSON.parse(raw);
    selectedAssignedCardIds = Array.isArray(parsed) ? parsed : [];
  } catch {
    selectedAssignedCardIds = [];
  }
}

function persistAssignedCardsForUser() {
  localStorage.setItem(assignedCardsStorageKey(), JSON.stringify(selectedAssignedCardIds));
}

function toggleAssignedCard(cardId) {
  if (selectedAssignedCardIds.includes(cardId)) {
    selectedAssignedCardIds = selectedAssignedCardIds.filter((id) => id !== cardId);
  } else {
    selectedAssignedCardIds = [...selectedAssignedCardIds, cardId];
  }

  persistAssignedCardsForUser();
  render();
}

function unassignVisibleCards(fleet) {
  const visibleCardIds = new Set(filteredCards(fleet).map((card) => card.id));
  selectedAssignedCardIds = selectedAssignedCardIds.filter((id) => !visibleCardIds.has(id));
  persistAssignedCardsForUser();
  render();
}

function toggleExpandedCard(cardId) {
  if (expandedCardIds.includes(cardId)) {
    expandedCardIds = expandedCardIds.filter((id) => id !== cardId);
  } else {
    expandedCardIds = [...expandedCardIds, cardId];
  }

  render();
}

function toggleExpandedScenario(scenarioId) {
  if (expandedScenarioIds.includes(scenarioId)) {
    expandedScenarioIds = expandedScenarioIds.filter((id) => id !== scenarioId);
  } else {
    expandedScenarioIds = [...expandedScenarioIds, scenarioId];
  }

  render();
}

function scenariosForCard(cardId) {
  return scenarioData[cardId] ?? [];
}

function assignCardToOperator(cardId, assigneeId) {
  const card = testCards.find((item) => item.id === cardId);

  if (!card) {
    return;
  }

  card.assigneeId = assigneeId;
  render();
}

function derivedChecklistSteps(zip) {
  const incidentEvent = zip.incident?.event ?? "";
  const incidentError = zip.incident?.error ?? "";
  const workOrderTitle = zip.workOrders[0]?.title ?? "";

  if (incidentEvent === "DLBed") {
    if (incidentError.includes("Avionics bus")) {
      return ["Run abnormal checklist", "Trace bus", "Confirm RTS"];
    }

    if (incidentError.includes("Propulsion thermal")) {
      return ["Run emergency checklist", "Review thermal data", "Approve recovery test"];
    }

    return ["Run abnormal checklist", "Review DLB", "Confirm RTS"];
  }

  if (incidentEvent === "Paraland") {
    if (incidentError.includes("Landing gear actuator")) {
      return ["Run maintenance checklist", "Install actuator", "Run retract test"];
    }

    if (incidentError.includes("Cooling duct")) {
      return ["Inspect ducting", "Complete install", "Verify airflow"];
    }

    return ["Run recovery checklist", "Inspect ship", "Clear recovery hold"];
  }

  if (zip.notesSummary.includes("avionics discrepancy") || workOrderTitle.includes("Avionics bus")) {
    return ["Run abnormal checklist", "Trace bus", "Confirm RTS"];
  }

  if (workOrderTitle.includes("Landing gear actuator")) {
    return ["Run maintenance checklist", "Install actuator", "Run retract test"];
  }

  if (zip.notesSummary.includes("telemetry bus")) {
    return ["Run abnormal checklist", "Clear bus fault", "Revalidate telemetry"];
  }

  if (workOrderTitle.includes("Pitot seal")) {
    return ["Run pitot checklist", "Close work order", "Repeat pressure test"];
  }

  if (zip.notesSummary.includes("propulsion review") || workOrderTitle.includes("Propulsion thermal")) {
    return ["Run emergency checklist", "Finish thermal review", "Approve recovery test"];
  }

  if (zip.notesSummary.includes("freshness threshold")) {
    return ["Schedule refresh sortie", "Re-enter retry flow"];
  }

  if (workOrderTitle.includes("Telemetry rack")) {
    return ["Receive parts", "Swap rack", "Rerun telemetry"];
  }

  if (workOrderTitle.includes("Cooling duct")) {
    return ["Complete install", "Verify airflow", "Release ship"];
  }

  if (zip.needsWorkOrder) {
    return ["Close work order", "Repeat preflight"];
  }

  if (zip.currentStatus === "OFFLINE") {
    return ["Run abnormal checklist", "Review maintenance release"];
  }

  if (zip.currentStatus === "BLOCKED") {
    return ["Clear blocker", "Resume card"];
  }

  return ["Review checklist", "Confirm next action"];
}

function uniquePendingSteps(zip) {
  const completed = new Set((zip.actions?.stepsTaken ?? []).map((step) => step.toLowerCase()));
  return derivedChecklistSteps(zip).filter((step) => !completed.has(step.toLowerCase()));
}

function issueSummary(zip) {
  if (!zip.incident) {
    return zip.notesSummary;
  }

  return `${zip.incident.source} · ${zip.incident.event} · ${zip.incident.error}`;
}

function compactIssueBadges(zip) {
  if (!zip.incident) {
    return "";
  }

  return `
    <span class="badge badge--secondary">${zip.incident.event}</span>
    <span class="badge badge--secondary">${zip.incident.error}</span>
  `;
}

function ensureActions(zip) {
  if (!zip.actions) {
    zip.actions = { stepsTaken: [] };
  }

  if (!Array.isArray(zip.actions.stepsTaken)) {
    zip.actions.stepsTaken = [];
  }

  return zip.actions;
}

function moveNextStepToTaken(zipId, step) {
  const zip = zips.find((item) => item.id === zipId);

  if (!zip) {
    return;
  }

  const actions = ensureActions(zip);
  if (!actions.stepsTaken.includes(step)) {
    actions.stepsTaken.push(step);
  }

  render();
}

function moveTakenStepBack(zipId, step) {
  const zip = zips.find((item) => item.id === zipId);

  if (!zip) {
    return;
  }

  const actions = ensureActions(zip);
  actions.stepsTaken = actions.stepsTaken.filter((item) => item !== step);

  render();
}

function setAllSitesChecked(checked) {
  elements.siteFilter.querySelectorAll('input[type="checkbox"]').forEach((input) => {
    input.checked = checked;
  });
  updateSiteFilterLabel();
  render();
}

function filterSiteOptions(query) {
  const normalized = query.trim().toLowerCase();

  elements.siteFilter.querySelectorAll("[data-site-option]").forEach((chip) => {
    const label = chip.getAttribute("data-site-option").toLowerCase();
    chip.hidden = Boolean(normalized) && !label.includes(normalized);
  });
}

function resetSiteFilterSearch() {
  if (!elements.siteFilterSearch) {
    return;
  }

  elements.siteFilterSearch.value = "";
  filterSiteOptions("");
}

function closeOpenMenusOnOutsideClick(event) {
  document.querySelectorAll(".filter-menu[open]").forEach((menu) => {
    if (!menu.contains(event.target)) {
      menu.removeAttribute("open");
    }
  });
}

function badgeClassFromSeverity(severity) {
  if (severity === "CRITICAL" || severity === "HIGH") return "badge badge--critical";
  if (severity === "MEDIUM") return "badge badge--medium";
  if (severity === "LOW") return "badge badge--success";
  return "badge badge--secondary";
}

function priorityLabel(risk) {
  const map = {
    HIGH: "P1",
    MEDIUM: "P2",
    LOW: "P3"
  };

  return map[risk] ?? "P4";
}

function readinessClass(readiness) {
  if (readiness === "Ready") return "badge badge--medium";
  if (readiness === "Flying") return "badge badge--watch";
  return "badge badge--blocked";
}

function formatFlightRecency(zip) {
  return `${zip.minutesSinceFlight} min ago`;
}

function formatMissionAge(zip) {
  if (zip.missionAgeMinutes == null) {
    return "";
  }

  return `${zip.missionAgeMinutes} min`;
}

function displayOperationalStatus(zip) {
  if (zip.currentStatus === "MONITORING") {
    return "FLYING";
  }

  return zip.currentStatus;
}

function statusBadge(zip) {
  const label = displayOperationalStatus(zip);

  if (label === "FLYING" || label === "BLOCKED" || label === "READY") {
    return "";
  }

  return `<span class="badge badge--secondary">${label}</span>`;
}

function controllerBoardFleet(fleet) {
  const rank = { FLYING: 0, MONITORING: 1, READY: 2 };
  return fleet
    .filter((zip) => ["FLYING", "MONITORING", "READY"].includes(zip.currentStatus))
    .filter((zip) => computeReadiness(zip) !== "Blocked" && computeReadiness(zip) !== "Offline")
    .sort((a, b) => (rank[a.currentStatus] ?? 9) - (rank[b.currentStatus] ?? 9));
}

function sixPackFleet(fleet) {
  return fleet.filter((zip) => zip.towerDock >= 183 && zip.towerDock <= 188);
}

function ev3Fleet(fleet) {
  return fleet.filter(isEv3Zip);
}

function isEv3Zip(zip) {
  return zip.softwareDeployed.startsWith("ev3-");
}

function needsSixPack(zip) {
  return (!zip.airworthy || zip.needsWorkOrder) && zip.workOrders.length > 0 && !sixPackFleet([zip]).length;
}

function fleetHealthFleet(fleet, options = {}) {
  const source = options.ev3Only ? ev3Fleet(fleet) : fleet;

  return source
    .filter((zip) => noteworthyReasons(zip).length || needsSixPack(zip))
    .sort((a, b) => {
      const aScore = Number(needsSixPack(a)) * 4 + Number(!a.airworthy || a.needsWorkOrder) * 3 + noteworthyReasons(a).length;
      const bScore = Number(needsSixPack(b)) * 4 + Number(!b.airworthy || b.needsWorkOrder) * 3 + noteworthyReasons(b).length;
      return bScore - aScore;
    });
}

function findCardZips(cardId, fleet = zips) {
  return fleet.filter((zip) => zip.cards.includes(cardId));
}

function leaseLabel(zip) {
  if (!zip.lease) return "";

  if (zip.lease.team === "Fleet Scenario") {
    return `${zip.lease.team} · ${zip.lease.detail}`;
  }

  if (zip.lease.team === "Fleet Wrangler" || zip.lease.team === "Service Engineer") {
    return `${zip.lease.team} · ${zip.lease.detail}`;
  }

  return zip.lease.team;
}

function leaseBadge(zip) {
  const label = leaseLabel(zip);
  return label ? `<span class="badge badge--secondary">${label}</span>` : "";
}

function cardFlightStatus(cardId, fleet = zips) {
  const linked = findCardZips(cardId, fleet);
  const flying = linked.find((zip) => zip.currentStatus === "FLYING");

  if (flying) {
    return `<span class="badge badge--watch">Flying · ${flying.zipName}</span>`;
  }

  const active = linked.find((zip) => ["MONITORING", "READY", "BLOCKED"].includes(zip.currentStatus));

  if (active) {
    return `<span class="badge badge--secondary">Assigned zip · ${active.zipName}</span>`;
  }

  return `<span class="badge badge--secondary">No active zip</span>`;
}

function scenarioStatusTone(status) {
  const normalized = status.toUpperCase();

  if (["ACTIVE", "COMPLETED"].includes(normalized)) return "success";
  if (["READY", "WAITING", "BACKLOG", "DRAFT"].includes(normalized)) return "medium";
  if (["BLOCKED", "FAILED", "PAUSED", "CANCELLED"].includes(normalized)) return "critical";
  return "secondary";
}

function scenarioStatusBadge(status) {
  return `<span class="badge badge--${scenarioStatusTone(status)}">${status}</span>`;
}

function scenarioSummaryBadges(cardId) {
  const scenarios = scenariosForCard(cardId);
  const activeCount = scenarios.filter((scenario) => scenario.status === "ACTIVE").length;
  const blockedCount = scenarios.filter((scenario) => ["BLOCKED", "PAUSED"].includes(scenario.status)).length;

  return `
    <span class="badge badge--secondary">${scenarios.length} scenario${scenarios.length === 1 ? "" : "s"}</span>
    ${activeCount ? `<span class="badge badge--success">${activeCount} active</span>` : ""}
    ${blockedCount ? `<span class="badge badge--critical">${blockedCount} blocked</span>` : ""}
  `;
}

function renderScenarioCard(scenario) {
  const isExpanded = expandedScenarioIds.includes(scenario.id);
  const runOnceLabel = `Run Once: ${scenario.runOnce}`;

  return `
    <article class="scenario-card">
      <div class="fleet-row__top">
        <div>
          <strong>${scenario.title}</strong>
          <div class="pill-row scenario-card__tags">
            ${scenarioStatusBadge(scenario.status)}
            <span class="badge badge--secondary">SW · ${scenario.softwareVersion}</span>
            <span class="badge badge--secondary">HW · ${scenario.hardwareConfig}</span>
            <span class="badge badge--secondary">Max · ${scenario.maxSimultaneousRuns}</span>
            <span class="badge badge--secondary">${runOnceLabel}</span>
          </div>
        </div>
        <button type="button" class="assignment-button" data-toggle-scenario-expand="${scenario.id}">
          ${isExpanded ? "Hide Scenario" : "View Scenario"}
        </button>
      </div>
      <div class="pill-row scenario-card__summary">
        <span class="badge badge--success">Pass ${scenario.progress.passActual}/${scenario.progress.passNeed}</span>
        <span class="badge badge--critical">Fail ${scenario.progress.failActual}/${scenario.progress.failNeed}</span>
        <span class="badge badge--secondary">${scenario.runs.length} runs</span>
      </div>
      ${
        isExpanded
          ? `
            <div class="scenario-card__details">
              <div class="scenario-detail-grid">
                <div class="test-card-section">
                  <span class="label">Scenario Notes</span>
                  <p>${scenario.notes}</p>
                </div>
                <div class="test-card-section">
                  <span class="label">Run Progress</span>
                  <table class="table scenario-table">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Progress</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Pass</td>
                        <td>${scenario.progress.passActual}/${scenario.progress.passNeed}</td>
                      </tr>
                      <tr>
                        <td>Fail</td>
                        <td>${scenario.progress.failActual}/${scenario.progress.failNeed}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <div class="scenario-detail-grid">
                <div class="test-card-section">
                  <span class="label">Initial Context</span>
                  <div class="context-list">
                    ${Object.entries(scenario.context)
                      .map(
                        ([key, value]) => `
                          <div class="context-row">
                            <span class="label">${key}</span>
                            <strong>${value}</strong>
                          </div>
                        `
                      )
                      .join("")}
                  </div>
                </div>
                <div class="test-card-section">
                  <span class="label">Recent Runs</span>
                  <div class="scenario-run-list">
                    ${scenario.runs
                      .map(
                        (run) => `
                          <div class="focus-item">
                            <div class="fleet-row__top">
                              <strong>${run.label}</strong>
                              ${scenarioStatusBadge(run.status)}
                            </div>
                          </div>
                        `
                      )
                      .join("")}
                  </div>
                </div>
              </div>
            </div>
          `
          : ""
      }
    </article>
  `;
}

function controllerBadge(zip) {
  if (computeReadiness(zip) !== "Flying") {
    return "";
  }

  return `<span class="badge badge--secondary">Controller · ${zip.operator}</span>`;
}

function missionIdBadge(zip) {
  if (!zip.missionId || zip.currentStatus !== "FLYING") {
    return "";
  }

  const missionAge = formatMissionAge(zip);
  return `<span class="badge badge--secondary">Mission ID · ${zip.missionId}${missionAge ? ` · ${missionAge}` : ""}</span>`;
}

function stuckMissionIdBadge(zip) {
  if (!hasStuckMissionId(zip)) {
    return "";
  }

  const missionAge = formatMissionAge(zip);
  return `<span class="badge badge--secondary">Mission ID · ${zip.missionId}${missionAge ? ` · ${missionAge}` : ""}</span>`;
}

function recencyBadge(zip) {
  if (displayOperationalStatus(zip) === "FLYING") {
    return "";
  }

  return `<span class="badge badge--secondary">${formatFlightRecency(zip)}</span>`;
}

function sixPackTag(zip) {
  if (zip.currentStatus === "OFFLINE") {
    return `<span class="badge badge--critical">Offline</span>`;
  }

  if (!zip.airworthy) {
    return `<span class="badge badge--critical">Not Airworthy</span>`;
  }

  return `<span class="badge badge--success">Airworthy</span>`;
}

function airworthinessTag(zip, options = {}) {
  const needsWorkOrder = zip.needsWorkOrder || (!zip.airworthy && zip.workOrders.length === 0);
  const isAirworthy = zip.airworthy && !needsWorkOrder;

  if (isAirworthy) {
    return `<span class="badge badge--success">Airworthy</span>`;
  }

  if (options.linkToZerp) {
    return `<a class="badge badge--critical badge-link" href="${zerpZipUrl(zip)}" target="_blank" rel="noreferrer">Not Airworthy</a>`;
  }

  return `<span class="badge badge--critical">Not Airworthy</span>`;
}

function attentionCornerTag(zip) {
  if (zip.currentStatus === "OFFLINE") {
    return `<span class="badge badge--critical">Offline</span>`;
  }

  return `<span class="badge badge--success">Online</span>`;
}

function compactCountBadge(label, value, tone = "secondary") {
  return `<span class="badge badge--${tone}">${label}: ${value}</span>`;
}

function renderAttentionCard(zip) {
  const actions = ensureActions(zip);
  const nextSteps = uniquePendingSteps(zip);

  return `
    <article class="noteworthy-card">
      <div class="fleet-row__top noteworthy-card__header">
        <div>
          <strong>${zip.zipName}</strong>
          <div class="subtle">${zip.tailNumber} · ${zip.site} · ${zip.softwareDeployed}</div>
        </div>
        ${attentionCornerTag(zip)}
      </div>
      <div class="pill-row">
        ${noteworthyReasons(zip)
          .filter((reason, index, all) => all.findIndex((item) => item.label === reason.label) === index)
          .map((reason) => `<span class="${badgeClassFromSeverity(reason.severity)}">${reason.label}</span>`)
          .join("")}
        ${stuckMissionIdBadge(zip)}
        ${compactIssueBadges(zip)}
      </div>
      <div class="action-stack">
        <div class="action-panel">
          <span class="label">Steps Taken</span>
          <div class="pill-row">
            ${actions.stepsTaken.length
              ? actions.stepsTaken
                  .map((step) => `<button type="button" class="chip-button chip-button--muted" data-undo-step="${zip.id}" data-step="${step}">${step}</button>`)
                  .join("")
              : `<span class="subtle">No actions logged yet.</span>`}
          </div>
        </div>
        <div class="action-panel">
          <span class="label">Next Steps</span>
          <div class="pill-row">
            ${nextSteps.length
              ? nextSteps.map((step) => `<button type="button" class="chip-button" data-take-step="${zip.id}" data-step="${step}">${step}</button>`).join("")
              : `<span class="subtle">No pending next steps.</span>`}
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderControllerBoard(fleet) {
  const boardFleet = controllerBoardFleet(fleet);

  return `
    <div class="fleet-grid">
      ${boardFleet
        .map((zip) => `
          <article class="dense-row">
            <div class="dense-row__header">
              <div>
                <strong>${zip.zipName}</strong>
                <div class="subtle">${zip.tailNumber} · ${zip.program} · ${zip.site} · ${zip.softwareDeployed}</div>
              </div>
              <span class="${readinessClass(computeReadiness(zip))}">${computeReadiness(zip)}</span>
            </div>
            <div class="dense-row__body">
              <div class="pill-row">
                ${airworthinessTag(zip)}
                ${missionIdBadge(zip)}
                ${leaseBadge(zip)}
                ${controllerBadge(zip)}
                ${recencyBadge(zip)}
              </div>
            </div>
          </article>
        `)
        .join("") || `<article class="dense-row"><div class="subtle">No aircraft are currently active in this view.</div></article>`}
    </div>
  `;
}

function renderLeadFleet(fleet) {
  const atRiskCards = testCards.filter((card) => {
    const linked = findCardZips(card.id, fleet);
    return linked.length && (["HIGH", "CRITICAL"].includes(card.risk) || linked.some((zip) => !zip.airworthy || zip.blocked || zip.currentStatus === "OFFLINE"));
  });
  const decisionZips = fleet
    .filter((zip) => noteworthyReasons(zip).length)
    .sort((a, b) => noteworthyReasons(b).length - noteworthyReasons(a).length);

  return `
    <div class="lead-readiness-stack">
      <article class="focus-panel">
        <div class="fleet-row__top">
          <div>
            <strong>Cards at risk</strong>
            <div class="subtle">High-priority or blocked cards that need lead awareness.</div>
          </div>
          <span class="badge badge--secondary">${atRiskCards.length}</span>
        </div>
        <div class="focus-panel__list">
          ${atRiskCards
            .map((card) => `
              <div class="focus-item">
                <div class="fleet-row__top">
                  <strong>${card.id}</strong>
                  <span class="${badgeClassFromSeverity(card.risk)}">${card.status}</span>
                </div>
                <div class="subtle">${card.title}</div>
                <div class="pill-row focus-item__tags">
                  <span class="badge badge--secondary">${priorityLabel(card.risk)}</span>
                  <span class="${badgeClassFromSeverity(card.risk)}">Risk · ${card.risk}</span>
                  ${card.assigneeId ? `<span class="badge badge--secondary">Assignee · ${users.find((user) => user.id === card.assigneeId)?.name ?? "Unknown"}</span>` : ""}
                </div>
              </div>
            `)
            .join("") || `<div class="focus-item"><div class="subtle">No cards at risk right now.</div></div>`}
        </div>
      </article>
      <article class="focus-panel">
        <div class="fleet-row__top">
          <div>
            <strong>Lead decision queue</strong>
            <div class="subtle">Zips that need sequencing, escalation, or release awareness.</div>
          </div>
          <span class="badge badge--secondary">${decisionZips.length}</span>
        </div>
        <div class="focus-panel__list">
          ${decisionZips
            .map((zip) => `
              <div class="focus-item">
                <div class="fleet-row__top">
                  <div>
                    <strong>${zip.zipName}</strong>
                    <div class="subtle">${zip.tailNumber} · ${zip.site} · ${zip.softwareDeployed}</div>
                  </div>
                  ${attentionCornerTag(zip)}
                </div>
                <div class="pill-row focus-item__tags">
                  ${airworthinessTag(zip, { linkToZerp: true })}
                  ${leadDecisionTags(zip)}
                </div>
              </div>
            `)
            .join("") || `<div class="focus-item"><div class="subtle">No lead decisions pending right now.</div></div>`}
        </div>
      </article>
    </div>
  `;
}

function renderAvailableBoard(fleet) {
  const available = availableZipsFleet(fleet);

  return `
    <div class="fleet-grid">
      ${available
        .map((zip) => `
          <article class="dense-row">
            <div class="dense-row__header">
              <div>
                <strong>${zip.zipName}</strong>
                <div class="subtle">${zip.tailNumber} · ${zip.program} · ${zip.site} · ${zip.softwareDeployed}</div>
              </div>
              <span class="badge badge--success">Available</span>
            </div>
            <div class="dense-row__body">
              <div class="pill-row">
                ${zip.cards.slice(0, 2).map((cardId) => `<span class="badge badge--secondary">${cardId}</span>`).join("")}
                ${zip.minutesSinceFlight < STALE_AIRCRAFT_THRESHOLD_MINUTES ? `<span class="badge badge--secondary">${formatFlightRecency(zip)}</span>` : `<span class="badge badge--medium">Needs Fresh Sortie Soon</span>`}
                <a class="tool-link-chip" href="${wranglerZipUrl(zip)}" target="_blank" rel="noreferrer">Wrangler</a>
              </div>
            </div>
          </article>
        `)
        .join("") || `<article class="dense-row"><div class="subtle">No zips are currently available in this view.</div></article>`}
    </div>
  `;
}

function renderToolLinks() {
  elements.controllerSpecialSection.hidden = false;
  elements.controllerSpecialContent.innerHTML = `
    <article class="focus-panel">
      <div class="fleet-row__top">
        <div>
          <strong>Wrangler</strong>
          <div class="subtle">Asset location, lease context, and current usage.</div>
        </div>
        <a class="tool-link-chip" href="https://wrangler.flyzipline.com" target="_blank" rel="noreferrer">Open Wrangler</a>
      </div>
    </article>
    <article class="focus-panel">
      <div class="fleet-row__top">
        <div>
          <strong>SE Dashboard</strong>
          <div class="subtle">Engineering context and external resolution details.</div>
        </div>
        <a class="tool-link-chip" href="https://se-dashboard.flyzipline.com" target="_blank" rel="noreferrer">Open SE Dashboard</a>
      </div>
    </article>
    <article class="focus-panel">
      <div class="fleet-row__top">
        <div>
          <strong>Fleet Scenario</strong>
          <div class="subtle">Assigned tests, scenario details, and linked zip coverage.</div>
        </div>
        <a class="tool-link-chip" href="https://fleet-apps.integration.flyzipline.com/app/fleet-scenario/test-cards/" target="_blank" rel="noreferrer">Open Fleet Scenario</a>
      </div>
    </article>
  `;
}

function leadDecisionTags(zip) {
  return noteworthyReasons(zip)
    .filter((reason) => !["Offline", "Blocked", "Not Airworthy"].includes(reason.label))
    .map((reason) => {
      return `<span class="${badgeClassFromSeverity(reason.severity)}">${reason.label}</span>`;
    })
    .join("");
}

function renderSummary(fleet) {
  const config = roleConfig[selectedRole];
  elements.dashboardTitle.textContent = config.dashboardTitle;
  elements.mainPanelTitle.textContent = config.mainTitle;
  elements.roleCopy.textContent = config.heroCopy;
  elements.snapshotRole.textContent = roleLabel(selectedRole);
  elements.summaryGrid.parentElement.hidden = false;

  elements.summaryGrid.innerHTML = config.summary(fleet)
    .map(
      (item) => `
        <article class="summary-card">
          <span class="label">${item.label}</span>
          <strong>${item.value}</strong>
          <span class="subtle">${item.detail}</span>
        </article>
      `
    )
    .join("");

  elements.snapshotGrid.innerHTML = config.snapshot(fleet)
    .map(
      (item) => `
        <div class="snapshot-item">
          <span class="label">${item.label}</span>
          <span class="kpi">${item.value}</span>
          <p>${item.description}</p>
        </div>
      `
    )
    .join("");
}

function renderFleetHealthBoard(fleet, options = {}) {
  const boardFleet = fleetHealthFleet(fleet, options);

  return `
    <div class="fleet-grid">
      ${boardFleet
        .map((zip) => {
          const reasons = noteworthyReasons(zip).filter((reason) => reason.label !== "Not Airworthy");
          return `
            <article class="dense-row">
              <div class="dense-row__header">
                <div>
                  <strong>${zip.zipName}</strong>
                  <div class="subtle">${zip.tailNumber} · ${zip.program} · ${zip.site} · ${zip.softwareDeployed}</div>
                </div>
                <span class="${readinessClass(computeReadiness(zip))}">${computeReadiness(zip)}</span>
              </div>
              <div class="dense-row__body">
                <div class="pill-row">
                  ${airworthinessTag(zip)}
                  ${needsSixPack(zip) ? `<span class="badge badge--medium">Move to 6 Pack</span>` : ""}
                  ${zip.workOrders.length ? `<span class="badge badge--success">Work Order</span>` : ""}
                  ${leaseBadge(zip)}
                  ${reasons.map((reason) => `<span class="${badgeClassFromSeverity(reason.severity)}">${reason.label}</span>`).join("")}
                </div>
              </div>
            </article>
          `;
        })
        .join("") || `<article class="dense-row"><div class="subtle">No zips need fleet health action in the current slice.</div></article>`}
    </div>
  `;
}

function renderSixPackPanel(sourceFleet, title, subtitle) {
  return `
    <article class="focus-panel">
      <div class="fleet-row__top">
        <div>
          <strong>${title}</strong>
          <div class="subtle">${subtitle}</div>
        </div>
        <span class="badge badge--secondary">${sourceFleet.length} zips</span>
      </div>
      <div class="pill-row focus-panel__meta">
        ${compactCountBadge("Airworthy", sourceFleet.filter((zip) => zip.airworthy && zip.currentStatus !== "OFFLINE").length, "success")}
        ${compactCountBadge("Not Airworthy", sourceFleet.filter((zip) => (!zip.airworthy || zip.needsWorkOrder) && zip.currentStatus !== "OFFLINE").length, "critical")}
        ${compactCountBadge("Offline", sourceFleet.filter((zip) => zip.currentStatus === "OFFLINE").length, "critical")}
      </div>
      <div class="focus-panel__list">
        ${sourceFleet
          .map(
            (zip) => `
              <div class="focus-item">
                <div class="fleet-row__top">
                  <strong>${zip.zipName}</strong>
                  ${sixPackTag(zip)}
                </div>
                <div class="subtle">${zip.tailNumber} · Dock ${zip.towerDock} · ${zip.site} · ${zip.softwareDeployed}</div>
                <div class="pill-row focus-item__tags">
                  ${zip.cards.map((cardId) => `<span class="badge badge--secondary">${cardId}</span>`).join("")}
                  ${!zip.airworthy && zip.incident ? `<span class="badge badge--secondary">${zip.incident.event}</span>` : ""}
                </div>
              </div>
            `
          )
          .join("")}
      </div>
    </article>
  `;
}

function renderNeedsSixPackPanel(sourceFleet, title, subtitle) {
  const moveFleet = sourceFleet.filter(needsSixPack);

  return `
    <article class="focus-panel">
      <div class="fleet-row__top">
        <div>
          <strong>${title}</strong>
          <div class="subtle">${subtitle}</div>
        </div>
        <span class="badge badge--secondary">${moveFleet.length} zips</span>
      </div>
      <div class="focus-panel__list">
        ${moveFleet
          .map(
            (zip) => `
              <div class="focus-item">
                <div class="fleet-row__top">
                  <strong>${zip.zipName}</strong>
                  <span class="badge badge--medium">Move to 6 Pack</span>
                </div>
                <div class="subtle">${zip.tailNumber} · Dock ${zip.towerDock} · ${zip.site} · ${zip.softwareDeployed}</div>
                <div class="pill-row focus-item__tags">
                  ${airworthinessTag(zip)}
                  ${zip.workOrders.length ? `<span class="badge badge--success">Work Order</span>` : zip.needsWorkOrder ? `<span class="badge badge--critical">Needs Work Order</span>` : ""}
                </div>
              </div>
            `
          )
          .join("") || `<div class="focus-item"><div class="subtle">No zips need a 6 pack move right now.</div></div>`}
      </div>
    </article>
  `;
}

function renderControllerSpecialBoards(fleet) {
  if (selectedRole === "controller") {
    elements.controllerSpecialSection.hidden = false;
    elements.controllerSpecialContent.innerHTML = `
      ${renderSixPackPanel(sixPackFleet(fleet), "6 pack maintenance dock", "Tower 183-188")}
      <article class="focus-panel">
        <div class="fleet-row__top">
          <div>
            <strong>EV3 board</strong>
            <div class="subtle">EV3-configured zips tracked for controller awareness.</div>
          </div>
          <span class="badge badge--secondary">${ev3Fleet(fleet).length} zips</span>
        </div>
        <div class="focus-panel__list">
          ${ev3Fleet(fleet)
            .map((zip) => `
              <div class="focus-item">
                <div class="fleet-row__top">
                  <strong>${zip.zipName}</strong>
                  <span class="${readinessClass(computeReadiness(zip))}">${computeReadiness(zip)}</span>
                </div>
                <div class="subtle">${zip.tailNumber} · Dock ${zip.towerDock} · ${zip.site} · ${zip.softwareDeployed}</div>
                <div class="pill-row focus-item__tags">
                  ${airworthinessTag(zip)}
                  ${zip.cards.slice(0, 2).map((cardId) => `<span class="badge badge--secondary">${cardId}</span>`).join("")}
                </div>
              </div>
            `)
            .join("")}
        </div>
      </article>
    `;
    return;
  }

  if (selectedRole === "fleet_health") {
    elements.controllerSpecialSection.hidden = false;
    elements.controllerSpecialContent.innerHTML = `
      ${renderSixPackPanel(sixPackFleet(fleet), "6 pack maintenance dock", "Tower 183-188")}
      ${renderNeedsSixPackPanel(fleet, "Move to 6 pack", "Not airworthy, has work order, and not already in the 6 pack")}
    `;
    return;
  }

  if (selectedRole === "ev3_manager") {
    const ev3 = ev3Fleet(fleet);
    elements.controllerSpecialSection.hidden = false;
    elements.controllerSpecialContent.innerHTML = `
      ${renderSixPackPanel(sixPackFleet(ev3), "EV3 6 pack dock", "EV3 zips in tower 183-188")}
      ${renderNeedsSixPackPanel(ev3, "EV3 move to 6 pack", "EV3 zips that should be routed to the 6 pack")}
    `;
    return;
  }

  elements.controllerSpecialSection.hidden = true;
  elements.controllerSpecialContent.innerHTML = "";
}

function renderOperatorLane(fleet) {
  const linked = operatorLinkedZips(fleet);
  const compatibleSpare = operatorCompatibleSpareZips(fleet);
  const spare = operatorSpareZips(fleet);
  const requiredSoftware = operatorRequiredSoftwareVersions(fleet);
  return `
    <div class="stack">
      <article class="operator-card">
        <div class="fleet-row__top">
          <div>
            <strong>Connected zips</strong>
            <div class="subtle">${linked.length} zip${linked.length === 1 ? "" : "s"} in the current assignment slice</div>
          </div>
        </div>
        <div class="stack stack--tight">
          ${linked.length
            ? linked
                .map((zip) => `
                  <div class="focus-item">
                    <div class="fleet-row__top">
                      <div>
                        <strong>${zip.zipName}</strong>
                        <div class="subtle">${zip.tailNumber} · ${zip.program} · ${zip.site} · ${zip.softwareDeployed}</div>
                      </div>
                      <span class="${readinessClass(computeReadiness(zip))}">${computeReadiness(zip)}</span>
                    </div>
                    <div class="pill-row">
                      ${zip.cards.map((cardId) => `<span class="badge badge--secondary">${cardId}</span>`).join("")}
                      ${airworthinessTag(zip)}
                      ${
                        noteworthyReasons(zip).filter((reason) => reason.label !== "Not Airworthy").length
                          ? noteworthyReasons(zip).filter((reason) => reason.label !== "Not Airworthy").map((reason) => `<span class="${badgeClassFromSeverity(reason.severity)}">${reason.label}</span>`).join("")
                          : `<span class="badge badge--success">Clear</span>`
                      }
                    </div>
                  </div>
                `)
                .join("")
            : `<div class="focus-item"><div class="subtle">No zips connected to the current working cards.</div></div>`}
        </div>
      </article>
      <article class="operator-card">
        <div class="fleet-row__top">
          <div>
            <strong>Available extra zips</strong>
            <div class="subtle">${
              requiredSoftware.length
                ? `Matches required software for current working cards: ${requiredSoftware.join(", ")}`
                : "Select a working card to filter extra zips by required software."
            }</div>
          </div>
          <span class="badge badge--secondary">${compatibleSpare.length}</span>
        </div>
        <div class="focus-panel__list">
          ${compatibleSpare.length
            ? compatibleSpare
                .map((zip) => `
                  <div class="focus-item">
                    <div class="fleet-row__top">
                      <div>
                        <strong>${zip.zipName}</strong>
                        <div class="subtle">${zip.tailNumber} · ${zip.program} · ${zip.site} · ${zip.softwareDeployed}</div>
                      </div>
                      <span class="badge badge--success">Airworthy</span>
                    </div>
                  </div>
                `)
                .join("")
            : `<div class="focus-item"><div class="subtle">${
                requiredSoftware.length
                  ? "No extra zips match the current software requirements."
                  : "No software-matched extra zips yet. Pick a working card to narrow this list."
              }</div></div>`}
        </div>
      </article>
      <article class="operator-card">
        <div class="fleet-row__top">
          <div>
            <strong>General available extra zips</strong>
            <div class="subtle">Old availability criteria: no lease, no test card, airworthy, and not offline.</div>
          </div>
          <span class="badge badge--secondary">${spare.length}</span>
        </div>
        <div class="focus-panel__list">
          ${spare.length
            ? spare
                .map((zip) => `
                  <div class="focus-item">
                    <div class="fleet-row__top">
                      <div>
                        <strong>${zip.zipName}</strong>
                        <div class="subtle">${zip.tailNumber} · ${zip.program} · ${zip.site} · ${zip.softwareDeployed}</div>
                      </div>
                      <span class="badge badge--success">Airworthy</span>
                    </div>
                  </div>
                `)
                .join("")
            : `<div class="focus-item"><div class="subtle">No extra unleased zips available right now.</div></div>`}
        </div>
      </article>
    </div>
  `;
}

function renderMainPanel(fleet) {
  elements.cardFilterControl.hidden = true;
  elements.cardsPanel.classList.toggle("panel--cards-top", selectedRole === "operator");
  elements.cardsPanel.classList.toggle("panel--cards-default", selectedRole !== "operator");

  if (selectedRole === "lead") {
    elements.mainPanelContent.innerHTML = renderLeadFleet(fleet);
    return;
  }

  if (selectedRole === "controller") {
    elements.mainPanelContent.innerHTML = renderControllerBoard(fleet);
    return;
  }

  if (selectedRole === "fleet_health") {
    elements.mainPanelContent.innerHTML = renderFleetHealthBoard(fleet);
    return;
  }

  if (selectedRole === "ev3_manager") {
    elements.mainPanelContent.innerHTML = renderFleetHealthBoard(fleet, { ev3Only: true });
    return;
  }

  elements.mainPanelContent.innerHTML = renderOperatorLane(fleet);
}

function renderNoteworthy(fleet) {
  let sourceFleet = fleet;

  if (selectedRole === "operator") {
    sourceFleet = operatorLinkedZips(fleet);
  } else if (selectedRole === "ev3_manager") {
    sourceFleet = ev3Fleet(fleet);
  }

  const noteworthy = sourceFleet.filter((zip) => noteworthyReasons(zip).length);
  elements.noteworthyList.innerHTML = noteworthy.map((zip) => renderAttentionCard(zip)).join("");
}

function renderCardsPanel(fleet) {
  elements.cardsFilterRow.hidden = false;
  elements.savedViewsMenu.parentElement.hidden = false;
  elements.unassignVisibleButton.hidden = selectedRole !== "operator";
  elements.cardsPanelContent.innerHTML = filteredCards(fleet)
    .map((card) => {
      const linkedZips = findCardZips(card.id, fleet);
      const sites = cardSites(card, fleet);
      const isExpanded = expandedCardIds.includes(card.id);
      const showLeadAssign = selectedRole === "lead";
      const showOperatorWorking = selectedRole === "operator";
      const isWorking = selectedAssignedCardIds.includes(card.id);
      const scenarios = scenariosForCard(card.id);

      return `
        <article class="card-panel" data-card-id="${card.id}">
          <div class="fleet-row__top">
            <div>
              <strong><a class="card-panel__title-link" href="${fleetScenarioCardUrl(card.id)}" target="_blank" rel="noreferrer">${card.id} · ${card.title}</a></strong>
              <div class="pill-row card-panel__header-tags">
                <span class="badge badge--secondary">${priorityLabel(card.risk)}</span>
                <span class="${badgeClassFromSeverity(card.risk)}">${card.status}</span>
                <span class="badge badge--secondary">${selectedRole === "operator" ? "Assigned to me" : "In my coverage"}</span>
              </div>
            </div>
            <div class="pill-row">
              <button type="button" class="assignment-button" data-toggle-card-expand="${card.id}">
                ${isExpanded ? "Collapse" : "Expand"}
              </button>
              ${
                showOperatorWorking
                  ? `
                    <button type="button" class="assignment-button assignment-button--working ${isWorking ? "assignment-button--working-selected" : ""}" data-toggle-card-assignment="${card.id}">
                      ${isWorking ? "Working" : "Work"}
                    </button>
                  `
                  : ""
              }
              <span class="${badgeClassFromSeverity(card.risk)}">Risk · ${card.risk}</span>
            </div>
          </div>
          <div class="card-panel__meta">
            <div class="pill-row">
              <span class="badge badge--secondary">Sites · ${sites.slice(0, 2).join(", ") || "None"}</span>
              <span class="badge badge--secondary">Shift · ${card.shifts.join(", ")}</span>
              <span class="badge badge--secondary">Category · ${card.category}</span>
              <span class="badge badge--secondary">${linkedZips.length} linked zip${linkedZips.length === 1 ? "" : "s"}</span>
              ${scenarioSummaryBadges(card.id)}
              ${cardFlightStatus(card.id, fleet)}
              ${showLeadAssign ? `<span class="badge badge--secondary">Assignee · ${assigneeName(card)}</span>` : ""}
            </div>
          </div>
          ${
            showLeadAssign
              ? `
                <div class="card-panel__meta">
                  <div class="pill-row">
                    <label class="label" for="assign-${card.id}">Assign To</label>
                    <select class="assignment-select" id="assign-${card.id}" data-assign-card="${card.id}">
                      <option value="">Unassigned</option>
                      ${operatorOptions()
                        .map(
                          (operator) => `
                            <option value="${operator.id}" ${card.assigneeId === operator.id ? "selected" : ""}>
                              ${operator.name}
                            </option>
                          `
                        )
                        .join("")}
                    </select>
                  </div>
                </div>
              `
              : ""
          }
          ${
            isExpanded
              ? `
                <div class="test-card-layout">
                  <div class="test-card-main">
                    <div class="test-card-section">
                      <span class="label">Description</span>
                      <p>${card.description}</p>
                    </div>
                    <div class="test-card-section">
                      <span class="label">Restrictions</span>
                      <p>${card.restrictions}</p>
                    </div>
                    <div class="test-card-section">
                      <span class="label">Shift Notes</span>
                      <p>${card.shiftNotes}</p>
                    </div>
                  </div>
                  <aside class="test-card-side">
                    <div class="test-card-side__item">
                      <span class="label">Schedule Date</span>
                      <p>${card.scheduleDate}</p>
                    </div>
                    <div class="test-card-side__item">
                      <span class="label">Risk Level</span>
                      <p>${card.risk}</p>
                    </div>
                    <div class="test-card-side__item">
                      <span class="label">Category</span>
                      <p>${card.category}</p>
                    </div>
                    <div class="test-card-side__item">
                      <span class="label">Connected Zips</span>
                      <div class="pill-row">
                        ${linkedZips.length
                          ? linkedZips.slice(0, 4).map((zip) => `<span class="badge badge--secondary">${zip.zipName}</span>`).join("")
                          : `<span class="subtle">No visible zips</span>`}
                      </div>
                    </div>
                    <div class="test-card-side__item">
                      <span class="label">Open In</span>
                      <div class="tool-link-row">
                        <a class="tool-link-chip" href="${fleetScenarioCardUrl(card.id)}" target="_blank" rel="noreferrer">Fleet Scenario</a>
                      </div>
                    </div>
                  </aside>
                </div>
                <div class="scenario-section">
                  <div class="fleet-row__top">
                    <div>
                      <span class="label">Scenarios</span>
                      <p class="card-panel__objective">Each scenario keeps its own status, software requirement, progress, and recent runs.</p>
                    </div>
                  </div>
                  <div class="scenario-stack">
                    ${scenarios.length
                      ? scenarios.map((scenario) => renderScenarioCard(scenario)).join("")
                      : `<div class="focus-item"><div class="subtle">No scenarios linked to this test card.</div></div>`}
                  </div>
                </div>
              `
              : ""
          }
        </article>
      `;
    })
    .join("") || `<article class="card-panel"><div class="subtle">No test cards match the current filters.</div></article>`;
}

function render() {
  const fleet = getVisibleFleet();
  document.body.setAttribute("data-role", selectedRole);
  elements.latestUpdate.textContent = `Latest Update: ${new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit"
  })}`;
  elements.unassignVisibleButton.onclick = () => unassignVisibleCards(fleet);
  renderSummary(fleet);
  renderControllerSpecialBoards(fleet);
  renderMainPanel(fleet);
  renderNoteworthy(fleet);
  renderCardsPanel(fleet);
}

function init() {
  elements.opsDate.textContent = `Ops Date: ${new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  })}`;

  elements.roleFilter.addEventListener("change", (event) => {
    selectedRole = event.target.value;
    localStorage.setItem(ROLE_STORAGE_KEY, selectedRole);
    syncSelectedUserForRole();
    localStorage.setItem(USER_STORAGE_KEY, selectedUserId);
    initCardFilters();
    syncRoleInputs();
    updateRoleFilterLabel();
    elements.roleFilter.removeAttribute("open");
    render();
  });

  elements.siteFilter.addEventListener("change", (event) => {
    if (!event.target.matches('input[type="checkbox"]')) {
      return;
    }

    updateSiteFilterLabel();
    render();
  });

  elements.siteFilter.querySelectorAll("[data-site-action]").forEach((button) => {
    button.addEventListener("click", (event) => {
      const action = event.currentTarget.getAttribute("data-site-action");
      setAllSitesChecked(action === "all");
    });
  });

  elements.siteFilterSearch?.addEventListener("input", (event) => {
    filterSiteOptions(event.target.value);
  });

  ["click", "mousedown", "keydown"].forEach((eventName) => {
    elements.siteFilterSearch?.addEventListener(eventName, (event) => {
      event.stopPropagation();
    });
  });

  elements.siteFilter.querySelectorAll('.filter-chip input[type="checkbox"]').forEach((input) => {
    input.closest(".filter-chip")?.setAttribute("data-site-option", input.value);
  });

  elements.siteFilter.addEventListener("toggle", () => {
    if (elements.siteFilter.open) {
      elements.siteFilterSearch?.focus();
      return;
    }

    resetSiteFilterSearch();
  });

  [
    elements.cardSiteFilter,
    elements.cardShiftFilter,
    elements.cardPriorityFilter,
    elements.cardStatusFilter,
    elements.cardCategoryFilter
  ].forEach((menu) => {
    menu.addEventListener("change", (event) => {
      if (!event.target.matches('input[type="checkbox"]')) {
        return;
      }

      const group = event.target.getAttribute("data-card-group");
      cardFilterState[group] = Array.from(menu.querySelectorAll('input[type="checkbox"]:checked')).map((input) => input.value);
      selectedSavedView = "custom";
      updateCardFilterLabels();
      updateSavedViewsLabel();
      renderSavedViewsMenu();
      render();
    });
  });

  [
    elements.cardSiteFilterContent,
    elements.cardShiftFilterContent,
    elements.cardPriorityFilterContent,
    elements.cardStatusFilterContent,
    elements.cardCategoryFilterContent
  ].forEach((container) => {
    container.addEventListener("click", (event) => {
      const action = event.target.closest("[data-card-action]");

      if (!action) {
        return;
      }

      setCardFilterGroup(action.getAttribute("data-card-group"), action.getAttribute("data-card-action") === "all");
    });
  });

  elements.savedViewsContent.addEventListener("click", (event) => {
    const saveAction = event.target.closest("[data-save-current-view]");

    if (saveAction) {
      saveCurrentView();
      return;
    }

    const deleteAction = event.target.closest("[data-delete-saved-view]");

    if (deleteAction) {
      deleteSavedView(deleteAction.getAttribute("data-delete-saved-view"));
      return;
    }

    const button = event.target.closest("[data-saved-view]");

    if (!button) {
      return;
    }

    applySavedView(button.getAttribute("data-saved-view"));
  });

  elements.cardsPanelContent.addEventListener("click", (event) => {
    const expandButton = event.target.closest("[data-toggle-card-expand]");

    if (expandButton) {
      toggleExpandedCard(expandButton.getAttribute("data-toggle-card-expand"));
      return;
    }

    const scenarioButton = event.target.closest("[data-toggle-scenario-expand]");

    if (scenarioButton) {
      toggleExpandedScenario(scenarioButton.getAttribute("data-toggle-scenario-expand"));
      return;
    }

    const button = event.target.closest("[data-toggle-card-assignment]");

    if (!button || selectedRole !== "operator") {
      return;
    }

    toggleAssignedCard(button.getAttribute("data-toggle-card-assignment"));
  });

  elements.cardsPanelContent.addEventListener("change", (event) => {
    const select = event.target.closest("[data-card-assignee]");

    if (!select || selectedRole !== "lead") {
      return;
    }

    assignCardToOperator(select.getAttribute("data-card-assignee"), select.value);
  });

  document.addEventListener("click", closeOpenMenusOnOutsideClick);

  elements.cardsPanelContent.addEventListener("change", (event) => {
    const select = event.target.closest("[data-assign-card]");

    if (!select) {
      return;
    }

    assignCardToOperator(select.getAttribute("data-assign-card"), select.value);
  });
  elements.noteworthyList.addEventListener("click", (event) => {
    const takeButton = event.target.closest("[data-take-step]");

    if (takeButton) {
      moveNextStepToTaken(takeButton.getAttribute("data-take-step"), takeButton.getAttribute("data-step"));
      return;
    }

    const undoButton = event.target.closest("[data-undo-step]");

    if (!undoButton) {
      return;
    }

    moveTakenStepBack(undoButton.getAttribute("data-undo-step"), undoButton.getAttribute("data-step"));
  });

  const storedRole = localStorage.getItem(ROLE_STORAGE_KEY);
  if (storedRole && ["lead", "controller", "operator", "fleet_health", "ev3_manager"].includes(storedRole)) {
    selectedRole = storedRole;
  } else {
    selectedRole = "controller";
  }

  const storedUserId = localStorage.getItem(USER_STORAGE_KEY);
  if (storedUserId && users.some((user) => user.id === storedUserId)) {
    selectedUserId = storedUserId;
  }

  loadCustomSavedViews();
  loadHiddenBuiltInSavedViews();
  loadAssignedCardsForUser();
  syncSelectedUserForRole();
  syncRoleInputs();
  updateRoleFilterLabel();
  updateSiteFilterLabel();
  resetSiteFilterSearch();
  initCardFilters();
  render();

  window.setInterval(() => {
    render();
  }, AUTO_REFRESH_INTERVAL_MS);
}

init();
