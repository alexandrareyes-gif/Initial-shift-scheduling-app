import type {
  AvailabilityRule,
  Employee,
  EmployeeLeadPreference,
  EmployeeRotation,
  EmployeeRole,
  Location,
  OpenRole,
  Role,
  ScheduleWeek,
  ShiftAssignment,
  StaffingNeed,
  TimeOffBlock
} from "@prisma/client";
import { addDays, format, isWithinInterval } from "date-fns";

export const FLIGHT_TEST_ROLE_NAMES = [
  "Flight Test Lead",
  "Flight Test Operator",
  "Controller",
  "EV3 Fleet Manager",
  "EV3 Service Engineer",
  "Visual Observer",
  "Nest Support"
] as const;

export const DEFAULT_NEST_Z_REQUIRED_ROLES = [
  "Flight Test Lead",
  "Controller",
  "EV3 Fleet Manager",
  "Visual Observer"
] as const;

export const DEFAULT_NEST_Z_FLIGHT_TEST_CREW_TARGET = 4;
export const DEFAULT_NEST_Z_VISUAL_OBSERVER_TARGET = 1;
export const DEFAULT_NEST_Z_TARGET_HEADCOUNT = 5;
export const ADDITIONAL_FLIGHT_TEST_COVERAGE_LABEL = "Additional Flight Test Coverage";
export const STANDARD_NEST_Z_STAFFING = {
  location: "Nest Z",
  flightTestCrewTarget: DEFAULT_NEST_Z_FLIGHT_TEST_CREW_TARGET,
  visualObserverTarget: DEFAULT_NEST_Z_VISUAL_OBSERVER_TARGET,
  totalTargetHeadcount: DEFAULT_NEST_Z_TARGET_HEADCOUNT,
  requiredRoles: [...DEFAULT_NEST_Z_REQUIRED_ROLES],
  additionalCoverageSlots: 1
} as const;
export const ADDITIONAL_COVERAGE_ROLE_NAMES = [
  "Flight Test Lead",
  "Flight Test Operator",
  "Controller",
  "EV3 Fleet Manager",
  "Nest Support"
] as const;
export const OPERATIONAL_ROLE_NAMES = ["Flight Test Operator", "Controller", "EV3 Fleet Manager"] as const;
export const ROLE_BALANCE_LOOKBACK_WEEKS = 6;
export const LEAD_PREFERENCE_SHIFT_TYPES = ["DAY", "NIGHT", "SUNRISE"] as const;
export const ROTATION_SHIFT_TYPES = ["DAY", "NIGHT", "SUNRISE"] as const;
export const FIXED_WEEKLY_HOURS = 40;
export type RotationShiftType = (typeof ROTATION_SHIFT_TYPES)[number];
export type LeadPreferenceShiftType = (typeof LEAD_PREFERENCE_SHIFT_TYPES)[number];

const ROLE_PRIORITY = Object.fromEntries(
  DEFAULT_NEST_Z_REQUIRED_ROLES.map((name, index) => [name, index])
) as Record<string, number>;

const MINUTES_IN_HOUR = 60;
const MINUTES_IN_DAY = 24 * 60;

export type EmployeeRecord = Employee & {
  rotations: EmployeeRotation[];
  leadPreferences: EmployeeLeadPreference[];
  qualifiedRoles: (EmployeeRole & { role: Role })[];
  availabilityRules: AvailabilityRule[];
  timeOffBlocks: TimeOffBlock[];
  assignments: (ShiftAssignment & {
    staffingNeed: StaffingNeed & { role: Role; location: Location };
  })[];
};

export type StaffingNeedRecord = StaffingNeed & {
  role: Role;
  location: Location;
  assignments: (ShiftAssignment & { employee: EmployeeRecord })[];
  openRoles: OpenRole[];
};

export type ScheduleWeekRecord = ScheduleWeek & {
  staffingNeeds: StaffingNeedRecord[];
};

export type CandidateEvaluation = {
  employee: EmployeeRecord;
  eligible: boolean;
  reasons: string[];
  projectedHours: number;
  score: number;
  roleBalanceScore: number;
  recentRoleCount: number;
  roleBalanceWarning: boolean;
  suggestedAssignedRole: string | null;
  assignmentReason: string;
  leadPreferenceMatched: boolean;
  fullAvailability: boolean;
  rotationShift: RotationShiftType | null;
  rotationMatches: boolean;
};

export type AutoScheduleResult = {
  assignmentsToCreate: Array<{
    staffingNeedId: string;
    employeeId: string;
    createdByAuto: boolean;
    assignmentType: string;
    assignedRole: string;
    countsTowardFlightTestCrew: boolean;
    roleBalanceScore?: number | null;
    assignmentReason?: string | null;
    rotationMatched: boolean;
    rotationOverride: boolean;
    rotationWarning?: string | null;
  }>;
  openRolesToCreate: Array<{
    staffingNeedId: string;
    openItemType?: string;
    requiredRole?: string | null;
    reason: string;
    status: string;
    reasonCategory?: string | null;
    notes?: string | null;
  }>;
};

export type ScheduleConflict = {
  id: string;
  severity: "warning" | "error";
  title: string;
  detail: string;
  staffingNeedId?: string;
  employeeId?: string;
};

export type DeactivationPlan = {
  assignmentIdsToRemove: string[];
  openRolesToCreate: Array<{
    staffingNeedId: string;
    openItemType: string;
    requiredRole?: string | null;
    reason: string;
    status: string;
  }>;
};

export type ShiftGroup = {
  key: string;
  date: Date;
  shiftName: string;
  startMin: number;
  endMin: number;
  location: Location;
  targetHeadcount: number;
  flightTestCrewTarget: number;
  visualObserverTarget: number;
  staffingNeeds: StaffingNeedRecord[];
  assignedCount: number;
  flightTestCrewAssignedCount: number;
  visualObserverFilled: boolean;
  visualObserverOpen: boolean;
  requiredCount: number;
  openRoleCount: number;
  openShiftCount: number;
  requiredRoleStatus: Array<{
    roleName: string;
    filled: boolean;
    staffingNeed: StaffingNeedRecord | undefined;
    reason?: string;
  }>;
};

export type CsvScheduleRow = {
  date: string;
  shift: string;
  start: string;
  end: string;
  location: string;
  type: string;
  role: string;
  employee: string;
  countsTowardFlightTestCrew: string;
  status: string;
  notes: string;
};

export function isAdditionalCoverageNeed(need: Pick<StaffingNeed, "assignmentType">) {
  return need.assignmentType === "ADDITIONAL_COVERAGE";
}

export function countsTowardFlightTestCrewRole(roleName: string) {
  return roleName !== "Visual Observer";
}

export function employeeCanCoverAdditionalFlightTestCoverage(employee: EmployeeRecord) {
  return employee.qualifiedRoles.some((qualifiedRole) =>
    ADDITIONAL_COVERAGE_ROLE_NAMES.includes(qualifiedRole.role.name as (typeof ADDITIONAL_COVERAGE_ROLE_NAMES)[number])
  );
}

export function canAssignNestSupport(date: Date) {
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

function lookbackWindowForDate(selectedWeekStart: Date, lookbackWeeks = ROLE_BALANCE_LOOKBACK_WEEKS) {
  const weekStart = startOfBusinessWeek(selectedWeekStart);
  const start = addDays(weekStart, -lookbackWeeks * 7);
  const end = addDays(weekStart, 6);
  return { start, end };
}

export function getRecentRoleCounts(
  employee: EmployeeRecord,
  roleName: string,
  selectedWeekStart: Date,
  assignments: Array<ShiftAssignment & { staffingNeed: StaffingNeed }> = [],
  lookbackWeeks = ROLE_BALANCE_LOOKBACK_WEEKS
) {
  const { start, end } = lookbackWindowForDate(selectedWeekStart, lookbackWeeks);
  const combined = new Map<string, { date: Date; roleName: string }>();

  for (const assignment of employee.assignments) {
    combined.set(assignment.id, {
      date: assignment.staffingNeed.date,
      roleName: assignment.assignedRole ?? assignment.staffingNeed.role.name
    });
  }

  for (const assignment of assignments) {
    if (assignment.employeeId !== employee.id) {
      continue;
    }
    const staffingNeedRoleName =
      "role" in assignment.staffingNeed
        ? ((assignment.staffingNeed as StaffingNeed & { role: Role }).role.name ?? "")
        : "";
    combined.set(assignment.id, {
      date: assignment.staffingNeed.date,
      roleName: assignment.assignedRole ?? staffingNeedRoleName
    });
  }

  return [...combined.values()].filter((item) => item.date >= start && item.date <= end && item.roleName === roleName).length;
}

export function getEmployeeRoleBalance(
  employee: EmployeeRecord,
  selectedWeekStart: Date,
  assignments: Array<ShiftAssignment & { staffingNeed: StaffingNeed }> = [],
  lookbackWeeks = ROLE_BALANCE_LOOKBACK_WEEKS
) {
  const counts = Object.fromEntries(
    OPERATIONAL_ROLE_NAMES.map((roleName) => [roleName, getRecentRoleCounts(employee, roleName, selectedWeekStart, assignments, lookbackWeeks)])
  ) as Record<(typeof OPERATIONAL_ROLE_NAMES)[number], number>;

  const values = Object.values(counts);
  return {
    counts,
    spread: Math.max(...values) - Math.min(...values)
  };
}

export function chooseAdditionalCoverageRole(
  employee: EmployeeRecord,
  date: Date,
  assignments: Array<ShiftAssignment & { staffingNeed: StaffingNeed }> = [],
  options?: { allowWeekendNestSupport?: boolean }
) {
  const allowWeekendNestSupport = options?.allowWeekendNestSupport ?? false;
  const qualifiedRoles = employee.qualifiedRoles
    .map((qualifiedRole) => qualifiedRole.role.name)
    .filter((roleName) => ADDITIONAL_COVERAGE_ROLE_NAMES.includes(roleName as (typeof ADDITIONAL_COVERAGE_ROLE_NAMES)[number]));

  const allowedRoles = qualifiedRoles.filter((roleName) => roleName !== "Nest Support" || canAssignNestSupport(date) || allowWeekendNestSupport);
  if (allowedRoles.length === 0) {
    return null;
  }

  const operationalAllowed = allowedRoles.filter((roleName) => OPERATIONAL_ROLE_NAMES.includes(roleName as (typeof OPERATIONAL_ROLE_NAMES)[number]));
  if (operationalAllowed.length > 0) {
    return operationalAllowed.sort((left, right) => {
      const leftCount = getRecentRoleCounts(employee, left, date, assignments);
      const rightCount = getRecentRoleCounts(employee, right, date, assignments);
      return leftCount - rightCount || left.localeCompare(right);
    })[0] ?? null;
  }

  const preferredOrder = ["Flight Test Lead", "Nest Support"] as const;
  return preferredOrder.find((roleName) => allowedRoles.includes(roleName)) ?? allowedRoles[0] ?? null;
}

export function shiftTypeFromShiftName(shiftName: string): RotationShiftType | null {
  if (shiftName === "Day Shift") {
    return "DAY";
  }
  if (shiftName === "Night Shift") {
    return "NIGHT";
  }
  if (shiftName === "Sunrise Shift") {
    return "SUNRISE";
  }
  return null;
}

export function getActiveRotation(employee: Pick<EmployeeRecord, "rotations">) {
  return employee.rotations.find((rotation) => rotation.active) ?? null;
}

export function employeeHasLeadPreference(employee: Pick<EmployeeRecord, "leadPreferences">, shiftType: RotationShiftType | null) {
  if (!shiftType) {
    return false;
  }
  return employee.leadPreferences.some((preference) => preference.shiftType === shiftType);
}

export function formatShiftTypeLabel(shiftType: RotationShiftType | LeadPreferenceShiftType | null) {
  if (shiftType === "DAY") {
    return "Day";
  }
  if (shiftType === "NIGHT") {
    return "Night";
  }
  if (shiftType === "SUNRISE") {
    return "Sunrise";
  }
  return "";
}

export function getRotationShiftForDate(
  rotation: Pick<EmployeeRotation, "active" | "rotationStartDate" | "currentShiftType" | "blockLengthWeeks" | "postSunriseShiftPreference"> | null,
  date: Date
): RotationShiftType | null {
  if (!rotation || !rotation.active) {
    return null;
  }

  const start = new Date(rotation.rotationStartDate);
  start.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);

  const msPerDay = 24 * 60 * 60 * 1000;
  const dayDelta = Math.floor((target.getTime() - start.getTime()) / msPerDay);
  const blockLengthDays = rotation.blockLengthWeeks * 7;
  const blockIndex = dayDelta >= 0 ? Math.floor(dayDelta / blockLengthDays) : Math.ceil(dayDelta / blockLengthDays);

  const initial = rotation.currentShiftType as RotationShiftType;
  const preference = rotation.postSunriseShiftPreference as Exclude<RotationShiftType, "SUNRISE">;

  if (initial === "SUNRISE") {
    return Math.abs(blockIndex) % 2 === 0 ? "SUNRISE" : preference;
  }

  if (initial === "DAY" || initial === "NIGHT") {
    if (blockIndex === 0) {
      return initial;
    }
    return Math.abs(blockIndex) % 2 === 1 ? "SUNRISE" : preference;
  }

  return null;
}

export function getRotationBlockInfo(
  rotation: Pick<EmployeeRotation, "active" | "rotationStartDate" | "currentShiftType" | "blockLengthWeeks" | "postSunriseShiftPreference"> | null,
  date: Date
) {
  if (!rotation || !rotation.active) {
    return null;
  }

  const start = new Date(rotation.rotationStartDate);
  start.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  const msPerDay = 24 * 60 * 60 * 1000;
  const blockLengthDays = rotation.blockLengthWeeks * 7;
  const dayDelta = Math.floor((target.getTime() - start.getTime()) / msPerDay);
  const blockIndex = dayDelta >= 0 ? Math.floor(dayDelta / blockLengthDays) : Math.ceil(dayDelta / blockLengthDays);
  const currentBlockStart = new Date(start);
  currentBlockStart.setDate(start.getDate() + blockIndex * blockLengthDays);
  const currentBlockEnd = new Date(currentBlockStart);
  currentBlockEnd.setDate(currentBlockStart.getDate() + blockLengthDays - 1);
  const nextBlockStart = new Date(currentBlockStart);
  nextBlockStart.setDate(currentBlockEnd.getDate() + 1);
  const nextBlockEnd = new Date(nextBlockStart);
  nextBlockEnd.setDate(nextBlockStart.getDate() + blockLengthDays - 1);

  return {
    currentShift: getRotationShiftForDate(rotation, date),
    nextShift: getRotationShiftForDate(rotation, nextBlockStart),
    currentBlockStart,
    currentBlockEnd,
    nextBlockStart,
    nextBlockEnd
  };
}

export function startOfBusinessWeek(date = new Date()) {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function endOfBusinessWeek(date = new Date()) {
  return addDays(startOfBusinessWeek(date), 6);
}

export function previousBusinessWeek(date = new Date()) {
  return addDays(startOfBusinessWeek(date), -7);
}

export function nextBusinessWeek(date = new Date()) {
  return addDays(startOfBusinessWeek(date), 7);
}

export function scheduleWeekLabel(weekStart: Date) {
  const weekEnd = endOfBusinessWeek(weekStart);
  return `${format(weekStart, "MMMM d, yyyy")} - ${format(weekEnd, "MMMM d, yyyy")}`;
}

export function getWeekDates(weekStart: Date) {
  return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
}

export function toDateTime(date: Date, minuteOfDay: number) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  copy.setMinutes(minuteOfDay);
  return copy;
}

export function staffingNeedDurationHours(need: Pick<StaffingNeed, "startMin" | "endMin">) {
  return (need.endMin - need.startMin) / MINUTES_IN_HOUR;
}

export function formatMinutes(minuteOfDay: number) {
  const normalized = ((minuteOfDay % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  const suffix = hours >= 12 ? "PM" : "AM";
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${displayHour}:${minutes.toString().padStart(2, "0")} ${suffix}`;
}

export function formatNeedLabel(need: Pick<StaffingNeed, "date" | "startMin" | "endMin" | "shiftName">) {
  return `${format(need.date, "EEE MMM d")} ${need.shiftName} ${formatMinutes(need.startMin)}-${formatMinutes(need.endMin)}`;
}

export function needsOverlap(
  first: Pick<StaffingNeed, "date" | "startMin" | "endMin">,
  second: Pick<StaffingNeed, "date" | "startMin" | "endMin">
) {
  const firstStart = toDateTime(first.date, first.startMin).getTime();
  const firstEnd = toDateTime(first.date, first.endMin).getTime();
  const secondStart = toDateTime(second.date, second.startMin).getTime();
  const secondEnd = toDateTime(second.date, second.endMin).getTime();
  return firstStart < secondEnd && secondStart < firstEnd;
}

export function isNeedWithinAvailability(need: Pick<StaffingNeed, "date" | "startMin" | "endMin">, rules: AvailabilityRule[]) {
  const dayOfWeek = need.date.getDay();
  const matchingRules = rules.filter((rule) => rule.dayOfWeek === dayOfWeek);
  if (matchingRules.length === 0) {
    return false;
  }

  const normalizedEndMin = need.endMin > MINUTES_IN_DAY ? need.endMin - MINUTES_IN_DAY : need.endMin;
  return matchingRules.some((rule) => need.startMin >= rule.startMin && normalizedEndMin <= rule.endMin);
}

export function overlapsTimeOff(need: Pick<StaffingNeed, "date" | "startMin" | "endMin">, timeOffBlocks: TimeOffBlock[]) {
  const start = toDateTime(need.date, need.startMin);
  const end = toDateTime(need.date, need.endMin);
  return timeOffBlocks.some((block) => block.approved && start < block.endsAt && end > block.startsAt);
}

export function employeeCanPerformRole(employee: EmployeeRecord, roleId: string) {
  return employee.qualifiedRoles.some((qualifiedRole) => qualifiedRole.roleId === roleId);
}

export function getEmployeeAssignedHours(
  employee: EmployeeRecord,
  assignments: Array<ShiftAssignment & { staffingNeed: StaffingNeed }>
) {
  return assignments
    .filter((assignment) => assignment.employeeId === employee.id)
    .reduce((total, assignment) => total + staffingNeedDurationHours(assignment.staffingNeed), 0);
}

export function getAssignmentSet(week: ScheduleWeekRecord) {
  return week.staffingNeeds.flatMap((need) =>
    need.assignments.map((assignment) => ({
      id: assignment.id,
      employeeId: assignment.employeeId,
      staffingNeedId: assignment.staffingNeedId,
      createdByAuto: assignment.createdByAuto,
      overrideReason: assignment.overrideReason,
      assignmentType: assignment.assignmentType,
      assignedRole: assignment.assignedRole,
      countsTowardFlightTestCrew: assignment.countsTowardFlightTestCrew,
      roleBalanceScore: assignment.roleBalanceScore,
      assignmentReason: assignment.assignmentReason,
      rotationMatched: assignment.rotationMatched,
      rotationOverride: assignment.rotationOverride,
      rotationWarning: assignment.rotationWarning,
      createdAt: assignment.createdAt,
      staffingNeed: need
    }))
  );
}

export function evaluateEmployeeForNeed(
  employee: EmployeeRecord,
  need: StaffingNeedRecord | StaffingNeed,
  assignments: Array<ShiftAssignment & { staffingNeed: StaffingNeed }>
) {
  const reasons: string[] = [];
  const rotationShift = getRotationShiftForDate(getActiveRotation(employee), need.date);
  const shiftType = "shiftName" in need ? shiftTypeFromShiftName(need.shiftName) : null;
  const rotationMatches = rotationShift !== null && shiftType !== null ? rotationShift === shiftType : rotationShift === null;
  const leadPreferenceMatched = ("role" in need ? need.role.name === "Flight Test Lead" : false) && employeeHasLeadPreference(employee, shiftType);
  const suggestedAssignedRole = isAdditionalCoverageNeed(need)
    ? chooseAdditionalCoverageRole(employee, need.date, assignments)
    : "role" in need
      ? need.role.name
      : null;
  const usesWeekendNestSupport = isAdditionalCoverageNeed(need) && !canAssignNestSupport(need.date) && suggestedAssignedRole === null &&
    employee.qualifiedRoles.some((qualifiedRole) => qualifiedRole.role.name === "Nest Support");

  if (isAdditionalCoverageNeed(need)) {
    if (!employeeCanCoverAdditionalFlightTestCoverage(employee)) {
      reasons.push(`Not qualified for ${ADDITIONAL_FLIGHT_TEST_COVERAGE_LABEL}.`);
    } else if (!suggestedAssignedRole) {
      reasons.push("Nest Support is normally Monday-Friday only. Assigning Nest Support on a weekend requires manager override.");
    }
  } else if (!employeeCanPerformRole(employee, need.roleId)) {
    reasons.push(`Not qualified for ${"role" in need ? need.role.name : "this role"}.`);
  }

  if (!employee.isActive) {
    reasons.push("Employee is inactive.");
  }

  if (shiftType && rotationShift && rotationShift !== shiftType) {
    reasons.push(`Rotation mismatch: employee is currently on ${rotationShift} rotation for this date.`);
  }

  if (shiftType && rotationShift === null) {
    reasons.push("No active rotation is set for this employee.");
  }

  const fullAvailability = isNeedWithinAvailability(need, employee.availabilityRules);
  if (!fullAvailability) {
    reasons.push("Not available during this time.");
  }

  if (overlapsTimeOff(need, employee.timeOffBlocks)) {
    reasons.push("Has approved time off.");
  }

  const overlap = assignments.find(
    (assignment) => assignment.employeeId === employee.id && needsOverlap(assignment.staffingNeed, need)
  );
  if (overlap) {
    reasons.push("Already scheduled for an overlapping shift.");
  }

  const currentHours = getEmployeeAssignedHours(employee, assignments);
  const projectedHours = currentHours + staffingNeedDurationHours(need);
  if (projectedHours > FIXED_WEEKLY_HOURS) {
    reasons.push("This employee would exceed 40 weekly hours.");
  }

  const roleForScoring = suggestedAssignedRole ?? ("role" in need ? need.role.name : "");
  const recentRoleCount = roleForScoring ? getRecentRoleCounts(employee, roleForScoring, need.date, assignments) : 0;
  const roleBalance = getEmployeeRoleBalance(employee, need.date, assignments);
  const balancePenalty = OPERATIONAL_ROLE_NAMES.includes(roleForScoring as (typeof OPERATIONAL_ROLE_NAMES)[number])
    ? recentRoleCount * 6 + roleBalance.spread * 2
    : 0;
  const leadPenalty = roleForScoring === "Flight Test Lead"
    ? recentRoleCount * 4 + (leadPreferenceMatched ? -18 : 0)
    : 0;
  const preferredGap = Math.abs(FIXED_WEEKLY_HOURS - projectedHours);
  const score =
    preferredGap +
    currentHours * 2 +
    Math.max(0, projectedHours - FIXED_WEEKLY_HOURS) * 5 +
    (fullAvailability ? 0 : 20) +
    balancePenalty +
    leadPenalty;

  const roleBalanceWarning = OPERATIONAL_ROLE_NAMES.includes(roleForScoring as (typeof OPERATIONAL_ROLE_NAMES)[number]) && recentRoleCount >= 3;
  const assignmentReason = (() => {
    if (!suggestedAssignedRole && usesWeekendNestSupport) {
      return "Nest Support is Monday-Friday only, and no other qualified flight test crew member is available.";
    }

    if (roleForScoring === "Flight Test Lead") {
      const shiftLabel = formatShiftTypeLabel(shiftType);
      if (leadPreferenceMatched) {
        return recentRoleCount >= 3
          ? `Assigned as preferred ${shiftLabel} Shift lead and balanced against recent Flight Test Lead assignments.`
          : `Assigned as preferred ${shiftLabel} Shift lead.`;
      }
      if (recentRoleCount > 0) {
        return "Assigned because preferred lead was unavailable.";
      }
      return "Assigned because only qualified Flight Test Lead was available.";
    }

    if (OPERATIONAL_ROLE_NAMES.includes(roleForScoring as (typeof OPERATIONAL_ROLE_NAMES)[number]) && recentRoleCount > 0) {
      return recentRoleCount >= 3
        ? `Assigned despite repeated ${roleForScoring} role because no better-balanced qualified employee was available.`
        : `Assigned to balance recent ${roleForScoring} assignments.`;
    }

    return "Assigned because qualified and available.";
  })();

  return {
    employee,
    eligible: reasons.length === 0,
    reasons,
    projectedHours,
    score,
    roleBalanceScore: balancePenalty,
    recentRoleCount,
    roleBalanceWarning,
    suggestedAssignedRole,
    assignmentReason,
    leadPreferenceMatched,
    fullAvailability,
    rotationShift,
    rotationMatches
  } satisfies CandidateEvaluation;
}

export function requiredRoleOpenReason(need: StaffingNeedRecord, evaluations: CandidateEvaluation[]) {
  if (evaluations.length === 0) {
    return "No employees are available to schedule.";
  }

  if (isAdditionalCoverageNeed(need)) {
    if (!canAssignNestSupport(need.date) && evaluations.some((evaluation) => evaluation.reasons.some((reason) => reason.includes("Monday-Friday only")))) {
      return "Nest Support is Monday-Friday only, and no other qualified flight test crew member is available.";
    }
    return `Flight test crew target is ${DEFAULT_NEST_Z_FLIGHT_TEST_CREW_TARGET}, but only ${DEFAULT_NEST_Z_FLIGHT_TEST_CREW_TARGET - 1} flight test crew members are assigned.`;
  }

  const shiftType = shiftTypeFromShiftName(need.shiftName);
  const roleName = need.role.name;
  const anyQualified = evaluations.some((evaluation) => employeeCanPerformRole(evaluation.employee, need.roleId));
  const anyOnRotation = evaluations.some(
    (evaluation) => employeeCanPerformRole(evaluation.employee, need.roleId) && (shiftType ? evaluation.rotationShift === shiftType : true)
  );

  if (anyQualified && !anyOnRotation && shiftType) {
    return `No active employee on ${shiftType} rotation can fill ${roleName}.`;
  }

  if (need.role.name === "Visual Observer") {
    if (evaluations.every((evaluation) => !employeeCanPerformRole(evaluation.employee, need.roleId))) {
      return "Required Visual Observer role is not filled.";
    }

    if (evaluations.some((evaluation) => evaluation.reasons.some((reason) => reason.includes("max weekly hours") || reason.includes("time off")))) {
      return "Required Visual Observer role is not filled.";
    }

    return "Required Visual Observer role is not filled.";
  }

  if (evaluations.every((evaluation) => !employeeCanPerformRole(evaluation.employee, need.roleId))) {
    return `Required ${need.role.name} role is not filled.`;
  }

  if (evaluations.some((evaluation) => evaluation.reasons.some((reason) => reason.includes("max weekly hours") || reason.includes("time off")))) {
    return `Required ${need.role.name} role is not filled.`;
  }

  return `Required ${need.role.name} role is not filled.`;
}

export function getOpenRoleReasonCategory(need: StaffingNeedRecord, evaluations: CandidateEvaluation[]) {
  const shiftType = shiftTypeFromShiftName(need.shiftName);
  const qualifiedEvaluations = evaluations.filter((evaluation) =>
    isAdditionalCoverageNeed(need)
      ? employeeCanCoverAdditionalFlightTestCoverage(evaluation.employee)
      : employeeCanPerformRole(evaluation.employee, need.roleId)
  );

  if (qualifiedEvaluations.length === 0) {
    return "NO_QUALIFIED_EMPLOYEE";
  }

  if (shiftType && qualifiedEvaluations.every((evaluation) => evaluation.rotationShift !== shiftType)) {
    return "NO_EMPLOYEE_ON_ROTATION";
  }

  if (qualifiedEvaluations.some((evaluation) => evaluation.reasons.some((reason) => reason.includes("exceed 40 weekly hours")))) {
    return "MAX_HOURS";
  }

  if (qualifiedEvaluations.some((evaluation) => evaluation.reasons.some((reason) => reason.includes("Has approved time off")))) {
    return "TIME_OFF";
  }

  if (qualifiedEvaluations.some((evaluation) => evaluation.reasons.some((reason) => reason.includes("Already scheduled for an overlapping shift")))) {
    return "CONFLICT";
  }

  if (qualifiedEvaluations.some((evaluation) => evaluation.reasons.some((reason) => reason.includes("Rotation mismatch")))) {
    return "ROTATION_OVERRIDE_REQUIRED";
  }

  if (qualifiedEvaluations.some((evaluation) => evaluation.reasons.some((reason) => reason.includes("Monday-Friday only")))) {
    return "NO_QUALIFIED_EMPLOYEE";
  }

  return null;
}

export function autoScheduleWeek(week: ScheduleWeekRecord, employees: EmployeeRecord[]) {
  const assignments = getAssignmentSet(week);
  const pendingNeeds = [...week.staffingNeeds];
  const scheduledPairs = new Set(assignments.map((assignment) => `${assignment.staffingNeedId}:${assignment.employeeId}`));

  const eligibleCount = (need: StaffingNeedRecord) =>
    employees.filter((employee) => evaluateEmployeeForNeed(employee, need, assignments).eligible).length;

  pendingNeeds.sort((left, right) => {
    const priorityLeft = ROLE_PRIORITY[left.role.name] ?? 100;
    const priorityRight = ROLE_PRIORITY[right.role.name] ?? 100;
    if (priorityLeft !== priorityRight) {
      return priorityLeft - priorityRight;
    }

    const eligibleLeft = eligibleCount(left);
    const eligibleRight = eligibleCount(right);
    if (eligibleLeft !== eligibleRight) {
      return eligibleLeft - eligibleRight;
    }

    return staffingNeedDurationHours(right) - staffingNeedDurationHours(left);
  });

  const assignmentsToCreate: AutoScheduleResult["assignmentsToCreate"] = [];
  const openRolesToCreate: AutoScheduleResult["openRolesToCreate"] = [];

  for (const need of pendingNeeds) {
    const openSlots = need.headcount - need.assignments.length;
    if (openSlots <= 0) {
      continue;
    }

    for (let index = 0; index < openSlots; index += 1) {
      const evaluations = employees
        .map((employee) => evaluateEmployeeForNeed(employee, need, assignments))
        .filter((evaluation) => !scheduledPairs.has(`${need.id}:${evaluation.employee.id}`));

      const winner = evaluations
        .filter((evaluation) => evaluation.eligible)
        .sort((left, right) => left.score - right.score || left.employee.name.localeCompare(right.employee.name))[0];

      if (winner) {
        const assignedRole = isAdditionalCoverageNeed(need)
          ? winner.suggestedAssignedRole ?? ADDITIONAL_FLIGHT_TEST_COVERAGE_LABEL
          : need.role.name;
        assignments.push({
          id: `auto-${need.id}-${winner.employee.id}-${index}`,
          staffingNeedId: need.id,
          employeeId: winner.employee.id,
          createdByAuto: true,
          overrideReason: null,
          assignmentType: need.assignmentType,
          assignedRole,
          countsTowardFlightTestCrew: need.countsTowardFlightTestCrew,
          roleBalanceScore: winner.roleBalanceScore,
          assignmentReason: winner.assignmentReason,
          rotationMatched: winner.rotationMatches,
          rotationOverride: false,
          rotationWarning: getRotationWarningForAssignment(winner.employee, need),
          createdAt: new Date(),
          staffingNeed: need
        });
        scheduledPairs.add(`${need.id}:${winner.employee.id}`);
        assignmentsToCreate.push({
          staffingNeedId: need.id,
          employeeId: winner.employee.id,
          createdByAuto: true,
          assignmentType: need.assignmentType,
          assignedRole,
          countsTowardFlightTestCrew: need.countsTowardFlightTestCrew,
          roleBalanceScore: winner.roleBalanceScore,
          assignmentReason: winner.assignmentReason,
          rotationMatched: winner.rotationMatches,
          rotationOverride: false,
          rotationWarning: getRotationWarningForAssignment(winner.employee, need)
        });
        continue;
      }

      const coverageReason = isAdditionalCoverageNeed(need)
        ? evaluations.length === 0
          ? "No employees are available to schedule."
          : !canAssignNestSupport(need.date) &&
          evaluations.some((evaluation) => evaluation.reasons.some((reason) => reason.includes("Monday-Friday only")))
          ? "Nest Support is Monday-Friday only, and no other qualified flight test crew member is available."
          : `Flight test crew target is ${DEFAULT_NEST_Z_FLIGHT_TEST_CREW_TARGET}, but only ${
              assignments.filter(
                (assignment) =>
                  assignment.staffingNeed.date.getTime() === need.date.getTime() &&
                  assignment.staffingNeed.shiftName === need.shiftName &&
                  assignment.staffingNeed.startMin === need.startMin &&
                  assignment.staffingNeed.endMin === need.endMin &&
                  assignment.staffingNeed.locationId === need.locationId &&
                  assignment.countsTowardFlightTestCrew
              ).length
            } flight test crew members are assigned.`
        : requiredRoleOpenReason(need, evaluations);

      openRolesToCreate.push({
        staffingNeedId: need.id,
        openItemType: isAdditionalCoverageNeed(need) ? "ADDITIONAL_COVERAGE" : "REQUIRED_ROLE",
        requiredRole: isAdditionalCoverageNeed(need) ? null : need.role.name,
        reason: coverageReason,
        status: "Unfilled",
        reasonCategory: getOpenRoleReasonCategory(need, evaluations)
      });
    }
  }

  return { assignmentsToCreate, openRolesToCreate } satisfies AutoScheduleResult;
}

export function getRotationWarningForAssignment(employee: EmployeeRecord, need: Pick<StaffingNeed, "date" | "shiftName">) {
  const rotationShift = getRotationShiftForDate(getActiveRotation(employee), need.date);
  const shiftType = shiftTypeFromShiftName(need.shiftName);
  if (!rotationShift || !shiftType) {
    return null;
  }
  if (rotationShift === shiftType) {
    return null;
  }
  return `${employee.name} is currently on ${rotationShift} rotation, but this is a ${shiftType} shift. Assigning ${employee.name} will override the rotation.`;
}

export function summarizeRotationForDate(employees: EmployeeRecord[], date: Date) {
  const summary = {
    DAY: 0,
    NIGHT: 0,
    SUNRISE: 0,
    NONE: 0
  };

  for (const employee of employees) {
    const rotationShift = getRotationShiftForDate(getActiveRotation(employee), date);
    if (!rotationShift) {
      summary.NONE += 1;
    } else {
      summary[rotationShift] += 1;
    }
  }

  return summary;
}

export function planEmployeeDeactivation(week: ScheduleWeekRecord, employeeId: string, removalDate: Date) {
  const futureAssignments = week.staffingNeeds.flatMap((need) =>
    need.assignments
      .filter((assignment) => assignment.employeeId === employeeId && need.date >= removalDate)
      .map((assignment) => ({ assignment, need }))
  );

  return {
    assignmentIdsToRemove: futureAssignments.map(({ assignment }) => assignment.id),
    openRolesToCreate: futureAssignments.map(({ need }) => ({
      staffingNeedId: need.id,
      openItemType: isAdditionalCoverageNeed(need) ? "ADDITIONAL_COVERAGE" : "REQUIRED_ROLE",
      requiredRole: isAdditionalCoverageNeed(need) ? null : need.role.name,
      reason: isAdditionalCoverageNeed(need)
        ? `Flight test crew target is ${DEFAULT_NEST_Z_FLIGHT_TEST_CREW_TARGET}, but only ${Math.max(
            0,
            DEFAULT_NEST_Z_FLIGHT_TEST_CREW_TARGET - 1
          )} flight test crew members are assigned.`
        : `Required ${need.role.name} role is not filled.`,
      status: "Unfilled"
    }))
  } satisfies DeactivationPlan;
}

export function buildShiftGroups(staffingNeeds: StaffingNeedRecord[]) {
  const groups = new Map<string, ShiftGroup>();

  for (const need of staffingNeeds) {
    const key = [
      need.date.toISOString(),
      need.locationId,
      need.shiftName,
      need.startMin,
      need.endMin,
      need.targetHeadcount
    ].join(":");

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        date: need.date,
        shiftName: need.shiftName,
        startMin: need.startMin,
        endMin: need.endMin,
        location: need.location,
        targetHeadcount: need.targetHeadcount,
        flightTestCrewTarget: DEFAULT_NEST_Z_FLIGHT_TEST_CREW_TARGET,
        visualObserverTarget: DEFAULT_NEST_Z_VISUAL_OBSERVER_TARGET,
        staffingNeeds: [],
        assignedCount: 0,
        flightTestCrewAssignedCount: 0,
        visualObserverFilled: false,
        visualObserverOpen: false,
        requiredCount: 0,
        openRoleCount: 0,
        openShiftCount: 0,
        requiredRoleStatus: []
      });
    }

    const group = groups.get(key)!;
    group.staffingNeeds.push(need);
    group.assignedCount += need.assignments.length;
    group.flightTestCrewAssignedCount += need.assignments.filter((assignment) => assignment.countsTowardFlightTestCrew).length;
    if (!isAdditionalCoverageNeed(need)) {
      group.requiredCount += need.headcount;
      group.openRoleCount += need.openRoles.filter((openRole) => openRole.openItemType !== "ADDITIONAL_COVERAGE").length;
      if (need.role.name === "Visual Observer") {
        group.visualObserverFilled = need.assignments.length >= need.headcount;
        group.visualObserverOpen = need.openRoles.length > 0;
      }
    } else {
      group.openShiftCount += need.openRoles.length;
    }
  }

  for (const group of groups.values()) {
    group.staffingNeeds.sort((left, right) => (ROLE_PRIORITY[left.role.name] ?? 100) - (ROLE_PRIORITY[right.role.name] ?? 100) || left.role.name.localeCompare(right.role.name));
    group.requiredRoleStatus = group.staffingNeeds.filter((need) => !isAdditionalCoverageNeed(need)).map((need) => ({
      roleName: need.role.name,
      filled: need.assignments.length >= need.headcount,
      staffingNeed: need,
      reason: need.openRoles[0]?.reason
    }));
  }

  return [...groups.values()].sort((left, right) => left.date.getTime() - right.date.getTime() || left.startMin - right.startMin || left.shiftName.localeCompare(right.shiftName));
}

export function collectScheduleConflicts(week: ScheduleWeekRecord, employees: EmployeeRecord[]) {
  const conflicts: ScheduleConflict[] = [];
  const assignmentSet = getAssignmentSet(week);

  for (const need of week.staffingNeeds) {
    if (need.openRoles.length > 0) {
      conflicts.push({
        id: `open-role-${need.id}`,
        severity: "warning",
        title: isAdditionalCoverageNeed(need) ? "Flight test crew target missing" : "Required roles missing",
        detail: `${isAdditionalCoverageNeed(need) ? ADDITIONAL_FLIGHT_TEST_COVERAGE_LABEL : need.role.name} is open for ${formatNeedLabel(need)} at ${need.location.name}.`,
        staffingNeedId: need.id
      });
    }

    for (const assignment of need.assignments) {
      const employee = employees.find((item) => item.id === assignment.employeeId);
      if (!employee) {
        continue;
      }

      if (
        (isAdditionalCoverageNeed(need) && !employeeCanCoverAdditionalFlightTestCoverage(employee)) ||
        (!isAdditionalCoverageNeed(need) && !employeeCanPerformRole(employee, need.roleId))
      ) {
        conflicts.push({
          id: `qualification-${assignment.id}`,
          severity: "error",
          title: "Employee not qualified for assigned role",
          detail: `${employee.name} is assigned to ${assignment.assignedRole ?? need.role.name} without that role in qualified roles.`,
          staffingNeedId: need.id,
          employeeId: employee.id
        });
      }

      if (!isNeedWithinAvailability(need, employee.availabilityRules)) {
        conflicts.push({
          id: `availability-${assignment.id}`,
          severity: "warning",
          title: "Assignment outside availability",
          detail: `${employee.name} is scheduled outside availability on ${formatNeedLabel(need)}.`,
          staffingNeedId: need.id,
          employeeId: employee.id
        });
      }

      if (overlapsTimeOff(need, employee.timeOffBlocks)) {
        conflicts.push({
          id: `timeoff-${assignment.id}`,
          severity: "error",
          title: "Assignment overlaps approved time off",
          detail: `${employee.name} is assigned during approved time off on ${formatNeedLabel(need)}.`,
          staffingNeedId: need.id,
          employeeId: employee.id
        });
      }
    }
  }

  for (const employee of employees) {
    const employeeAssignments = assignmentSet.filter((assignment) => assignment.employeeId === employee.id);
    for (let index = 0; index < employeeAssignments.length; index += 1) {
      for (let nextIndex = index + 1; nextIndex < employeeAssignments.length; nextIndex += 1) {
        const first = employeeAssignments[index];
        const second = employeeAssignments[nextIndex];
        if (needsOverlap(first.staffingNeed, second.staffingNeed)) {
          conflicts.push({
            id: `overlap-${first.id}-${second.id}`,
            severity: "error",
            title: "Employee already scheduled",
            detail: `${employee.name} is double-booked on ${formatNeedLabel(first.staffingNeed)} and ${formatNeedLabel(second.staffingNeed)}.`,
            employeeId: employee.id
          });
        }
      }
    }

    const hours = getEmployeeAssignedHours(employee, assignmentSet);
    if (hours > FIXED_WEEKLY_HOURS) {
      conflicts.push({
        id: `hours-${employee.id}`,
        severity: "warning",
        title: "Employee over max weekly hours",
        detail: `${employee.name} is scheduled for ${hours} hours, above the 40 hour limit.`,
        employeeId: employee.id
      });
    }
  }

  return conflicts;
}

export function buildScheduleCsvRows(week: ScheduleWeekRecord) {
  const groups = buildShiftGroups(week.staffingNeeds);
  const rows: CsvScheduleRow[] = [];

  for (const group of groups) {
    for (const need of group.staffingNeeds) {
      const slotType = isAdditionalCoverageNeed(need) ? "Additional Coverage" : "Required Role";
      const roleLabel = isAdditionalCoverageNeed(need) ? ADDITIONAL_FLIGHT_TEST_COVERAGE_LABEL : need.role.name;
      if (need.assignments.length === 0 && need.openRoles.length > 0) {
        rows.push({
          date: format(group.date, "yyyy-MM-dd"),
          shift: group.shiftName,
          start: formatMinutes(group.startMin),
          end: formatMinutes(group.endMin),
          location: group.location.name,
          type: slotType,
          role: roleLabel,
          employee: isAdditionalCoverageNeed(need) ? "OPEN SHIFT" : "OPEN ROLE",
          countsTowardFlightTestCrew: need.countsTowardFlightTestCrew ? "Yes" : "No",
          status: "Unfilled",
          notes: need.openRoles[0]?.reason ?? `Required ${need.role.name} role is not filled`
        });
      } else {
        need.assignments.forEach((assignment) =>
          rows.push({
            date: format(group.date, "yyyy-MM-dd"),
            shift: group.shiftName,
            start: formatMinutes(group.startMin),
            end: formatMinutes(group.endMin),
            location: group.location.name,
            type: slotType,
            role: assignment.assignedRole ?? roleLabel,
            employee: assignment.employee.name,
            countsTowardFlightTestCrew: assignment.countsTowardFlightTestCrew ? "Yes" : "No",
            status: "Filled",
            notes: need.notes ?? ""
          })
        );
      }
    }
  }

  return [["Date", "Shift", "Start Time", "End Time", "Location", "Type", "Role", "Employee", "Counts Toward Flight Test Crew", "Status", "Notes"], ...rows.map((row) => Object.values(row))];
}

export function buildOpenRolesCsvRows(week: ScheduleWeekRecord) {
  const rows = week.staffingNeeds.flatMap((need) =>
    need.openRoles.map((openRole) => [
      format(need.date, "yyyy-MM-dd"),
      need.shiftName,
      formatMinutes(need.startMin),
      formatMinutes(need.endMin),
      need.location.name,
      openRole.openItemType === "ADDITIONAL_COVERAGE" ? "Additional Coverage" : "Required Role",
      openRole.openItemType === "ADDITIONAL_COVERAGE" ? ADDITIONAL_FLIGHT_TEST_COVERAGE_LABEL : need.role.name,
      openRole.openItemType === "ADDITIONAL_COVERAGE" ? "OPEN SHIFT" : "OPEN ROLE",
      need.countsTowardFlightTestCrew ? "Yes" : "No",
      openRole.status,
      openRole.reason
    ])
  );

  return [["Date", "Shift", "Start Time", "End Time", "Location", "Type", "Role", "Employee", "Counts Toward Flight Test Crew", "Status", "Notes"], ...rows];
}

export function buildEmployeeCsvRows(employees: EmployeeRecord[]) {
  return [
    ["Name", "Contact", "Status", "Qualified Roles", "Max Weekly Hours", "Preferred Weekly Hours", "Notes"],
    ...employees.map((employee) => [
      employee.name,
      employee.contact,
      employee.isActive ? "Active" : "Inactive",
      employee.qualifiedRoles.map((qualifiedRole) => qualifiedRole.role.name).join("; "),
      String(FIXED_WEEKLY_HOURS),
      String(FIXED_WEEKLY_HOURS),
      employee.notes ?? ""
    ])
  ];
}

export function toCsvContent(rows: string[][]) {
  return rows.map((row) => row.map((value) => `"${value.replaceAll("\"", "\"\"")}"`).join(",")).join("\n");
}

export function currentWeekLabel(weekStart: Date) {
  return scheduleWeekLabel(weekStart);
}

export function isDateWithinWeek(date: Date, weekStart: Date) {
  return isWithinInterval(date, {
    start: weekStart,
    end: addDays(weekStart, 6)
  });
}
