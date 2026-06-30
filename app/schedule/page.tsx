import Link from "next/link";
import { addDays, addWeeks, format, isValid, parseISO, startOfWeek } from "date-fns";
import { AppShell } from "@/components/layout/app-shell";
import { GenerateScheduleButton } from "@/components/schedule/generate-schedule-button";
import { parseEmployeeProfile } from "@/lib/employee-profile";
import { ScheduleEditor } from "@/components/schedule/schedule-editor";
import { prisma } from "@/lib/prisma";
import { DEFAULT_SHIFT_EXTRA_ROLES, parseShiftSlotSelections } from "@/lib/shift-slot-plan";

const shiftTemplates = [
  { name: "Day", time: "7:30 AM - 4:00 PM", startHourLabel: "day" },
  { name: "Night", time: "3:30 PM - 12:00 AM", startHourLabel: "night" },
  { name: "Sunrise", time: "11:30 PM - 8:00 AM", startHourLabel: "sunrise" }
] as const;

const requiredRoles = ["Flight Test Lead", "Controller", "EV3 Fleet Manager", "Visual Observer"] as const;
const optionalRoles = ["Flight Test Operator", "EV3 Service Engineer"] as const;
const rotatingOperationalRoles = ["Controller", "EV3 Fleet Manager", "Flight Test Operator"] as const;
const fixedWeekdayBlock = ["Steve Udd", "Michael Rigby", "Fabiola Urwibutso", "Mat Priest", "Imai Bates-Domingo"] as const;
const fixedWeekdayAliases = new Map([
  ["Steve Udd", "Steve Udd"],
  ["Michael Rigby", "Michael Rigby"],
  ["Fabiola Urwibutso", "Fabiola Urwibutso"],
  ["Mat Priest", "Mat Priest"],
  ["Imai BatesDomingo", "Imai Bates-Domingo"],
  ["Imai Bates-Domingo", "Imai Bates-Domingo"]
]);
const shiftHours = 8.5;

type ShiftName = (typeof shiftTemplates)[number]["name"];

type EmployeeRecord = {
  id: string;
  name: string;
  maxWeeklyHours: number;
  preferredWeeklyHours: number;
  qualifiedRoles: string[];
  certificateNames: string[];
  timeOffBlocks: Array<{
    startsAt: Date;
    endsAt: Date;
    reason: string;
    approved: boolean;
  }>;
  preferredRole: string;
  preferredRotation: string;
  assignedRotation: string;
  preferredWeekend: string;
  assignedWeekend: string;
};

type GeneratedAssignment = {
  employeeName: string;
  role: string;
  kind: "required" | "optional";
};

type GeneratedShift = {
  name: ShiftName;
  time: string;
  assignments: GeneratedAssignment[];
  openRequiredRoles: string[];
  openRequiredRoleReasons: Record<string, string>;
  optionalUnfilledRoles: string[];
  fixedVisualBlock: string[];
};

function getWeekStart(value?: string) {
  if (!value) {
    return startOfWeek(new Date(), { weekStartsOn: 1 });
  }

  const parsed = parseISO(value);
  return isValid(parsed) ? startOfWeek(parsed, { weekStartsOn: 1 }) : startOfWeek(new Date(), { weekStartsOn: 1 });
}

function buildScheduleHref(weekStart: Date, generated: boolean) {
  const params = new URLSearchParams({
    scheduleWeek: format(weekStart, "yyyy-MM-dd")
  });

  if (generated) {
    params.set("generated", "1");
  }

  return `/schedule?${params.toString()}`;
}

function isWeekday(date: Date) {
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

function getFixedWeekdayName(name: string) {
  return fixedWeekdayAliases.get(name) ?? null;
}

function hasControllerCertificates(employee: EmployeeRecord) {
  return employee.certificateNames.includes("Part 107") && employee.certificateNames.includes("Medical Certificate");
}

function matchesAssignedWeekend(employee: EmployeeRecord, date: Date) {
  if (!employee.assignedWeekend || employee.assignedWeekend === "NONE") {
    return true;
  }

  const day = date.getDay();
  const allowedDaysByPattern = weekendPatternDays();

  return !(allowedDaysByPattern[employee.assignedWeekend] ?? []).includes(day);
}

function matchesAssignedRotation(employee: EmployeeRecord, shiftName: ShiftName) {
  if (!employee.assignedRotation || employee.assignedRotation === "NONE") {
    return true;
  }

  const shiftRotationKey = shiftName === "Day" ? "DAY" : shiftName === "Night" ? "NIGHT" : "SUNRISE";
  return employee.assignedRotation === shiftRotationKey;
}

function weekendPatternDays(): Record<string, number[]> {
  return {
    "THU-FRI": [4, 5],
    "FRI-SAT": [5, 6],
    "SAT-SUN": [6, 0],
    "SUN-MON": [0, 1],
    "MON-TUE": [1, 2],
    "TUE-WED": [2, 3],
    "WED-THU": [3, 4]
  };
}

function matchesPreferredWeekend(employee: EmployeeRecord, date: Date) {
  if (!employee.preferredWeekend || employee.preferredWeekend === "NONE") {
    return false;
  }

  return !(weekendPatternDays()[employee.preferredWeekend] ?? []).includes(date.getDay());
}

function canPerformGeneratedRole(employee: EmployeeRecord, role: string) {
  if (!employee.qualifiedRoles.includes(role)) {
    return false;
  }

  if (role === "Controller") {
    return hasControllerCertificates(employee);
  }

  return true;
}

function shiftBounds(date: Date, shiftName: ShiftName) {
  const start = new Date(date);
  const end = new Date(date);

  if (shiftName === "Day") {
    start.setHours(7, 30, 0, 0);
    end.setHours(16, 0, 0, 0);
    return { start, end };
  }

  if (shiftName === "Night") {
    start.setHours(15, 30, 0, 0);
    end.setHours(24, 0, 0, 0);
    return { start, end };
  }

  start.setHours(23, 30, 0, 0);
  end.setDate(end.getDate() + 1);
  end.setHours(8, 0, 0, 0);
  return { start, end };
}

function overlapsPto(employee: EmployeeRecord, date: Date, shiftName: ShiftName) {
  const { start, end } = shiftBounds(date, shiftName);
  return employee.timeOffBlocks.some((block) => block.approved && start < block.endsAt && end > block.startsAt);
}

function generateWeekSchedule(employees: EmployeeRecord[], weekStart: Date, slotSelections: Record<string, string[]>) {
  const hoursByEmployee = new Map<string, number>();
  const assignmentCountByEmployee = new Map<string, number>();
  const roleCountByEmployee = new Map<string, Map<string, number>>();
  const dailyAssignments = new Map<string, Set<string>>();

  const schedulerPool = employees.filter((employee) => !getFixedWeekdayName(employee.name));

  return Array.from({ length: 7 }, (_, dayIndex) => {
    const date = addDays(weekStart, dayIndex);
    const dateKey = format(date, "yyyy-MM-dd");
    const dayAssignments = dailyAssignments.get(dateKey) ?? new Set<string>();
    dailyAssignments.set(dateKey, dayAssignments);

    const shifts = shiftTemplates.map<GeneratedShift>((shift) => {
      const shiftId = `${format(date, "yyyy-MM-dd")}-${shift.name}`;
      const selectedOptionalRoles = slotSelections[shiftId] ?? [...DEFAULT_SHIFT_EXTRA_ROLES[shift.name]];
      const assignments: GeneratedAssignment[] = [];
      const openRequiredRoles: string[] = [];
      const openRequiredRoleReasons: Record<string, string> = {};
      const optionalUnfilledRoles: string[] = [];

      const pickEmployeeForRole = (role: string) => {
        const qualifiedCandidates = schedulerPool.filter((employee) => canPerformGeneratedRole(employee, role));
        const nonPtoQualifiedCandidates = qualifiedCandidates.filter((employee) => !overlapsPto(employee, date, shift.name));
        const candidates = nonPtoQualifiedCandidates
          .filter((employee) => matchesAssignedWeekend(employee, date))
          .filter((employee) => matchesAssignedRotation(employee, shift.name))
          .filter((employee) => !dayAssignments.has(employee.id))
          .filter((employee) => (hoursByEmployee.get(employee.id) ?? 0) + shiftHours <= employee.maxWeeklyHours)
          .sort((left, right) => {
            const leftHours = hoursByEmployee.get(left.id) ?? 0;
            const rightHours = hoursByEmployee.get(right.id) ?? 0;
            const leftProjectedHours = leftHours + shiftHours;
            const rightProjectedHours = rightHours + shiftHours;
            const leftPreferredGap = Math.abs(left.preferredWeeklyHours - leftProjectedHours);
            const rightPreferredGap = Math.abs(right.preferredWeeklyHours - rightProjectedHours);

            if (leftHours !== rightHours) {
              return leftHours - rightHours;
            }

            if (leftPreferredGap !== rightPreferredGap) {
              return leftPreferredGap - rightPreferredGap;
            }

            const leftAssignments = assignmentCountByEmployee.get(left.id) ?? 0;
            const rightAssignments = assignmentCountByEmployee.get(right.id) ?? 0;

            if (leftAssignments !== rightAssignments) {
              return leftAssignments - rightAssignments;
            }

            const leftRoleCount = roleCountByEmployee.get(left.id)?.get(role) ?? 0;
            const rightRoleCount = roleCountByEmployee.get(right.id)?.get(role) ?? 0;

            if (leftRoleCount !== rightRoleCount) {
              return leftRoleCount - rightRoleCount;
            }

            if (rotatingOperationalRoles.includes(role as (typeof rotatingOperationalRoles)[number])) {
              const leftOperationalLoad = [...roleCountByEmployee.get(left.id)?.entries() ?? []]
                .filter(([roleName]) => rotatingOperationalRoles.includes(roleName as (typeof rotatingOperationalRoles)[number]))
                .reduce((total, [, count]) => total + count, 0);
              const rightOperationalLoad = [...roleCountByEmployee.get(right.id)?.entries() ?? []]
                .filter(([roleName]) => rotatingOperationalRoles.includes(roleName as (typeof rotatingOperationalRoles)[number]))
                .reduce((total, [, count]) => total + count, 0);

              if (leftOperationalLoad !== rightOperationalLoad) {
                return leftOperationalLoad - rightOperationalLoad;
              }
            }

            const leftPreferredRoleMatch = left.preferredRole === role;
            const rightPreferredRoleMatch = right.preferredRole === role;

            if (leftPreferredRoleMatch !== rightPreferredRoleMatch) {
              return leftPreferredRoleMatch ? -1 : 1;
            }

            const shiftRotationKey =
              shift.name === "Day" ? "DAY" : shift.name === "Night" ? "NIGHT" : "SUNRISE";
            const leftPreferredRotationMatch = left.preferredRotation === shiftRotationKey;
            const rightPreferredRotationMatch = right.preferredRotation === shiftRotationKey;

            if (leftPreferredRotationMatch !== rightPreferredRotationMatch) {
              return leftPreferredRotationMatch ? -1 : 1;
            }

            const leftPreferredWeekendMatch = matchesPreferredWeekend(left, date);
            const rightPreferredWeekendMatch = matchesPreferredWeekend(right, date);

            if (leftPreferredWeekendMatch !== rightPreferredWeekendMatch) {
              return leftPreferredWeekendMatch ? -1 : 1;
            }

            return left.name.localeCompare(right.name);
          });

        if (candidates[0]) {
          return { employee: candidates[0], reason: "" };
        }

        let reason = "No qualified employee is available.";

        if (qualifiedCandidates.length === 0) {
          reason = `No employee is qualified for ${role}.`;
        } else if (nonPtoQualifiedCandidates.length === 0) {
          reason = `No qualified employee is available because all qualified ${role} coverage is on PTO.`;
        } else if (nonPtoQualifiedCandidates.every((employee) => !matchesAssignedWeekend(employee, date))) {
          reason = `No qualified ${role} coverage is available because assigned weekend rules block this day.`;
        } else if (nonPtoQualifiedCandidates.every((employee) => !matchesAssignedRotation(employee, shift.name))) {
          reason = `No qualified ${role} coverage is available on the assigned rotation for this shift.`;
        } else if (nonPtoQualifiedCandidates.every((employee) => dayAssignments.has(employee.id))) {
          reason = `All qualified ${role} coverage is already assigned on this day.`;
        } else if (
          nonPtoQualifiedCandidates.every(
            (employee) => (hoursByEmployee.get(employee.id) ?? 0) + shiftHours > employee.maxWeeklyHours
          )
        ) {
          reason = `All qualified ${role} coverage would exceed weekly hours.`;
        }

        return { employee: null, reason };
      };

      const assignRole = (role: string, kind: "required" | "optional") => {
        const { employee, reason } = pickEmployeeForRole(role);

        if (!employee) {
          if (kind === "required") {
            openRequiredRoles.push(role);
            openRequiredRoleReasons[role] = reason;
          } else {
            optionalUnfilledRoles.push(role);
          }
          return;
        }

        assignments.push({
          employeeName: employee.name,
          role,
          kind
        });

        dayAssignments.add(employee.id);
        hoursByEmployee.set(employee.id, (hoursByEmployee.get(employee.id) ?? 0) + shiftHours);
        assignmentCountByEmployee.set(employee.id, (assignmentCountByEmployee.get(employee.id) ?? 0) + 1);

        const employeeRoleCounts = roleCountByEmployee.get(employee.id) ?? new Map<string, number>();
        employeeRoleCounts.set(role, (employeeRoleCounts.get(role) ?? 0) + 1);
        roleCountByEmployee.set(employee.id, employeeRoleCounts);
      };

      requiredRoles.forEach((role) => assignRole(role, "required"));
      selectedOptionalRoles.forEach((role) => assignRole(role, "optional"));

      return {
        name: shift.name,
        time: shift.time,
        assignments,
        openRequiredRoles,
        openRequiredRoleReasons,
        optionalUnfilledRoles,
        fixedVisualBlock: shift.name === "Day" && isWeekday(date) ? [...fixedWeekdayBlock] : []
      };
    });

    return {
      day: format(date, "EEE"),
      date,
      shifts
    };
  });
}

export default async function SchedulePage({
  searchParams
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = (await searchParams) ?? {};
  const scheduleWeek = typeof params.scheduleWeek === "string" ? params.scheduleWeek : undefined;
  const generated = typeof params.generated === "string" && params.generated === "1";
  const slotPlan = typeof params.slotPlan === "string" ? parseShiftSlotSelections(params.slotPlan) : {};
  const weekStart = getWeekStart(scheduleWeek);
  const previousWeek = addWeeks(weekStart, -1);
  const nextWeek = addWeeks(weekStart, 1);
  const thisWeek = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekLabel = `${format(weekStart, "MMMM d")} - ${format(addDays(weekStart, 6), "MMMM d, yyyy")}`;

  const employees = await prisma.employee.findMany({
    where: {
      isActive: true
    },
    include: {
      timeOffBlocks: true,
      qualifiedRoles: {
        include: {
          role: true
        }
      }
    },
    orderBy: {
      name: "asc"
    }
  });

  const employeeRecords: EmployeeRecord[] = employees.map((employee) => ({
    id: employee.id,
    name: employee.name,
    maxWeeklyHours: employee.maxWeeklyHours,
    preferredWeeklyHours: employee.preferredWeeklyHours,
    qualifiedRoles: employee.qualifiedRoles.map((qualifiedRole) => qualifiedRole.role.name),
    certificateNames: parseEmployeeProfile(employee.notes).certificates,
    timeOffBlocks: employee.timeOffBlocks.map((block) => ({
      startsAt: block.startsAt,
      endsAt: block.endsAt,
      reason: block.reason ?? "",
      approved: block.approved
    })),
    preferredRole: parseEmployeeProfile(employee.notes).preferredRole,
    preferredRotation: parseEmployeeProfile(employee.notes).preferredRotation,
    assignedRotation: parseEmployeeProfile(employee.notes).assignedRotation,
    preferredWeekend: parseEmployeeProfile(employee.notes).preferredWeekend,
    assignedWeekend: parseEmployeeProfile(employee.notes).assignedWeekend
  }));

  const calendarDays = generateWeekSchedule(employeeRecords, weekStart, slotPlan);

  return (
    <AppShell
      description="This is the main weekly planning surface. It will hold the weekly schedule and the generate-schedule workflow."
      title="Schedule"
    >
      <div className="space-y-6">
        <section className="rounded-[28px] border bg-card/90 p-6 shadow-panel">
          <h2 className="text-xl font-semibold">Weekly schedule workspace</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              This page is now the single place for building the week. The generator now uses your real employee list and
              separates the fixed weekday Day Shift support block from the generated staffing coverage.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <GenerateScheduleButton weekStart={format(weekStart, "yyyy-MM-dd")} />
              <form className="flex flex-wrap items-center gap-3" method="get">
                <label className="text-sm font-medium text-muted-foreground" htmlFor="scheduleWeek">
                  Select Week
              </label>
              <input
                className="rounded-2xl border bg-background px-4 py-2 text-sm text-foreground outline-none transition focus:border-primary"
                defaultValue={format(weekStart, "yyyy-MM-dd")}
                id="scheduleWeek"
                name="scheduleWeek"
                type="date"
              />
              {generated ? <input name="generated" type="hidden" value="1" /> : null}
              <button
                className="rounded-2xl border bg-background px-4 py-2 text-sm font-medium transition hover:bg-muted"
                type="submit"
              >
                Go
              </button>
            </form>
          </div>
        </section>

        <section className="rounded-[28px] border bg-card/90 p-6 shadow-panel">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Weekly calendar</h2>
              <p className="mt-2 text-sm text-muted-foreground">{weekLabel}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                className="rounded-2xl border bg-background px-4 py-2 text-sm font-medium transition hover:bg-muted"
                href={buildScheduleHref(previousWeek, generated)}
              >
                Previous Week
              </Link>
              <Link
                className="rounded-2xl border bg-background px-4 py-2 text-sm font-medium transition hover:bg-muted"
                href={buildScheduleHref(thisWeek, generated)}
              >
                This Week
              </Link>
              <Link
                className="rounded-2xl border bg-background px-4 py-2 text-sm font-medium transition hover:bg-muted"
                href={buildScheduleHref(nextWeek, generated)}
              >
                Next Week
              </Link>
            </div>
          </div>

          {!generated ? (
            <div className="mt-5 rounded-[24px] border border-dashed bg-background/70 px-6 py-12 text-center">
              <h3 className="text-lg font-semibold">No generated schedule yet</h3>
              <p className="mt-3 text-sm text-muted-foreground">
                Click <span className="font-medium text-foreground">Generate Schedule</span> to build the required shift
                coverage for this week using the current employee roster.
              </p>
            </div>
          ) : (
            <ScheduleEditor
              days={calendarDays.map((day) => ({
                id: format(day.date, "yyyy-MM-dd"),
                day: day.day,
                dateLabel: format(day.date, "MMM d"),
                shifts: day.shifts.map((shift) => ({
                  id: `${format(day.date, "yyyy-MM-dd")}-${shift.name}`,
                  name: shift.name,
                  time: shift.time,
                  assignments: shift.assignments,
                  openRequiredRoles: shift.openRequiredRoles,
                  openRequiredRoleReasons: shift.openRequiredRoleReasons,
                  optionalUnfilledRoles: shift.optionalUnfilledRoles,
                  fixedVisualBlock: shift.fixedVisualBlock
                }))
              }))}
              employees={employeeRecords.map((employee) => ({
                id: employee.id,
                name: employee.name,
                qualifiedRoles: employee.qualifiedRoles
              }))}
            />
          )}
        </section>
      </div>
    </AppShell>
  );
}
