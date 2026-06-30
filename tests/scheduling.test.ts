import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { appTabs } from "@/lib/navigation";

const dashboardSource = readFileSync("/Users/alexandra.reyes/Documents/Playground/app/dashboard/page.tsx", "utf8");
const weeklyScheduleSource = readFileSync("/Users/alexandra.reyes/Documents/Playground/app/weekly-schedule/page.tsx", "utf8");
const employeesSource = readFileSync("/Users/alexandra.reyes/Documents/Playground/app/employees/page.tsx", "utf8");
const availabilitySource = readFileSync("/Users/alexandra.reyes/Documents/Playground/app/availability/page.tsx", "utf8");
const openRolesSource = readFileSync("/Users/alexandra.reyes/Documents/Playground/app/open-roles/page.tsx", "utf8");
const shiftRotationSource = readFileSync("/Users/alexandra.reyes/Documents/Playground/app/shift-rotation/page.tsx", "utf8");
const settingsSource = readFileSync("/Users/alexandra.reyes/Documents/Playground/app/settings/page.tsx", "utf8");
const staffingNeedsSource = readFileSync("/Users/alexandra.reyes/Documents/Playground/app/staffing-needs/page.tsx", "utf8");
const readmeSource = readFileSync("/Users/alexandra.reyes/Documents/Playground/README.md", "utf8");

test("navigation keeps the cleaned baseline tabs", () => {
  assert.deepEqual(
    appTabs.map((tab) => tab.label),
    ["Schedule", "Employees", "Shift Slots"]
  );
});

test("dashboard redirects into the new schedule tab", () => {
  assert.match(dashboardSource, /redirect\("\/schedule"\)/);
});

test("weekly schedule keeps the standard Nest Z shift structure visible", () => {
  assert.match(weeklyScheduleSource, /Standard shift structure/);
  assert.match(weeklyScheduleSource, /Fixed staffing pattern/);
  assert.match(weeklyScheduleSource, /Day Shift/);
  assert.match(weeklyScheduleSource, /Sunrise Shift/);
});

test("employees page is reset to a clean roster baseline", () => {
  assert.match(employeesSource, /Roster reset/);
  assert.match(employeesSource, /Approved employee roles/);
  assert.match(employeesSource, /Needs Role Assignment/);
});

test("supporting pages stay available in the rebuild shell", () => {
  assert.match(availabilitySource, /Availability \/ Time Off/);
  assert.match(openRolesSource, /Open Roles/);
  assert.match(shiftRotationSource, /Shift Rotation/);
  assert.match(settingsSource, /Export \/ Settings/);
});

test("legacy staffing needs route redirects to the weekly schedule", () => {
  assert.match(staffingNeedsSource, /redirect\("\/weekly-schedule"\)/);
});

test("readme documents the restart baseline", () => {
  assert.match(readmeSource, /Clean restart baseline/);
  assert.match(readmeSource, /npm run dev/);
  assert.match(readmeSource, /npm test/);
});
