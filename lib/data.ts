import { prisma } from "@/lib/prisma";
import {
  buildEmployeeCsvRows,
  buildOpenRolesCsvRows,
  buildScheduleCsvRows,
  buildShiftGroups,
  collectScheduleConflicts,
  currentWeekLabel,
  getAssignmentSet,
  getEmployeeAssignedHours,
  getRecentRoleCounts,
  getWeekDates,
  OPERATIONAL_ROLE_NAMES,
  getRotationShiftForDate,
  isDateWithinWeek,
  startOfBusinessWeek,
  summarizeRotationForDate,
  type EmployeeRecord,
  type ScheduleWeekRecord
} from "@/lib/scheduling";

export async function getAppData(input?: {
  weekStart?: string;
  scheduleWeek?: string;
  employeeId?: string;
  roleId?: string;
  locationId?: string;
  active?: string;
}) {
  const selectedWeekValue = input?.scheduleWeek ?? input?.weekStart;
  const parsedWeekStart = selectedWeekValue ? new Date(selectedWeekValue) : startOfBusinessWeek();
  const weekStart = startOfBusinessWeek(parsedWeekStart);

  const [roles, locations, templates, employees, weekMaybe] = await Promise.all([
    prisma.role.findMany({ orderBy: { name: "asc" } }),
    prisma.location.findMany({ orderBy: { name: "asc" } }),
    prisma.shiftTemplate.findMany({
      include: {
        location: true,
        needs: {
          include: { role: true },
          orderBy: [{ startMin: "asc" }, { role: { name: "asc" } }]
        }
      },
      orderBy: { name: "asc" }
    }),
    prisma.employee.findMany({
      include: {
        rotations: {
          orderBy: { createdAt: "desc" }
        },
        leadPreferences: {
          orderBy: { shiftType: "asc" }
        },
        qualifiedRoles: {
          include: { role: true },
          orderBy: { role: { name: "asc" } }
        },
        availabilityRules: { orderBy: [{ dayOfWeek: "asc" }, { startMin: "asc" }] },
        timeOffBlocks: { orderBy: { startsAt: "asc" } },
        assignments: {
          include: {
            staffingNeed: {
              include: { role: true, location: true }
            }
          }
        }
      },
      orderBy: { name: "asc" }
    }),
    prisma.scheduleWeek.findUnique({
      where: { weekStart },
      include: {
        staffingNeeds: {
          include: {
            role: true,
            location: true,
            assignments: {
              include: {
                employee: {
                  include: {
                    rotations: true,
                    leadPreferences: true,
                    qualifiedRoles: {
                      include: { role: true }
                    },
                    availabilityRules: true,
                    timeOffBlocks: true,
                    assignments: {
                      include: {
                        staffingNeed: {
                          include: { role: true, location: true }
                        }
                      }
                    }
                  }
                }
              }
            },
            openRoles: true
          },
          orderBy: [{ date: "asc" }, { startMin: "asc" }, { role: { name: "asc" } }]
        }
      }
    })
  ]);

  const week =
    weekMaybe ??
    (await prisma.scheduleWeek.upsert({
      where: { weekStart },
      update: {},
      create: { weekStart },
      include: {
        staffingNeeds: {
          include: {
            role: true,
            location: true,
            assignments: {
              include: {
                employee: {
                  include: {
                    rotations: true,
                    leadPreferences: true,
                    qualifiedRoles: { include: { role: true } },
                    availabilityRules: true,
                    timeOffBlocks: true,
                    assignments: {
                      include: {
                        staffingNeed: {
                          include: { role: true, location: true }
                        }
                      }
                    }
                  }
                }
              }
            },
            openRoles: true
          }
        }
      }
    }));

  const typedWeek = week as ScheduleWeekRecord;
  const typedEmployees = employees as EmployeeRecord[];
  const conflicts = collectScheduleConflicts(typedWeek, typedEmployees);
  const assignmentSet = getAssignmentSet(typedWeek);
  const assignmentsOutsideRotation = typedWeek.staffingNeeds.flatMap((need) =>
    need.assignments.filter((assignment) => assignment.rotationOverride || !assignment.rotationMatched).map((assignment) => ({ assignment, need }))
  );

  const filteredNeeds = typedWeek.staffingNeeds.filter((need) => {
    if (input?.employeeId && !need.assignments.some((assignment) => assignment.employeeId === input.employeeId)) {
      return false;
    }
    if (input?.roleId && need.roleId !== input.roleId) {
      return false;
    }
    if (input?.locationId && need.locationId !== input.locationId) {
      return false;
    }
    return true;
  });

  const shiftGroups = buildShiftGroups(filteredNeeds);

  const dayGroups = getWeekDates(weekStart).map((date) => {
    const shifts = shiftGroups.filter((shift) => shift.date.toDateString() === date.toDateString());
    return {
      date,
      shifts,
      assignedCount: shifts.reduce((total, shift) => total + shift.assignedCount, 0),
      openRoleCount: shifts.reduce((total, shift) => total + shift.openRoleCount, 0)
    };
  });

  const employeeHours = typedEmployees.map((employee) => ({
    employee,
    hours: getEmployeeAssignedHours(employee, assignmentSet),
    rotationShift: getRotationShiftForDate(employee.rotations.find((rotation) => rotation.active) ?? null, weekStart)
  }));

  const today = new Date();
  const todaysNeeds = typedWeek.staffingNeeds.filter((need) => need.date.toDateString() === today.toDateString());
  const todaysShiftGroups = buildShiftGroups(todaysNeeds);
  const todaysAssigned = todaysNeeds.flatMap((need) =>
    need.assignments.map((assignment) => ({
      assignment,
      need
    }))
  );
  const todaysOpenRoles = todaysNeeds.flatMap((need) =>
    need.openRoles.map((openRole) => ({
      openRole,
      need
    }))
  );

  const employeesNotScheduled = typedEmployees.filter((employee) => getEmployeeAssignedHours(employee, assignmentSet) === 0);
  const inactiveEmployees = typedEmployees.filter((employee) => !employee.isActive);
  const activeEmployees = typedEmployees.filter((employee) => employee.isActive);
  const employeesNeedingRoleAssignment = activeEmployees.filter((employee) => employee.qualifiedRoles.length === 0);
  const openRoles = typedWeek.staffingNeeds.flatMap((need) =>
    need.openRoles.map((openRole) => ({
      ...openRole,
      staffingNeed: need
    }))
  );
  const rotationSummary = summarizeRotationForDate(typedEmployees, weekStart);
  const roleBalanceWarnings = typedEmployees
    .map((employee) => {
      const repeatedRoles = OPERATIONAL_ROLE_NAMES.filter((roleName) => getRecentRoleCounts(employee, roleName, weekStart, assignmentSet) >= 3);
      return {
        employee,
        repeatedRoles
      };
    })
    .filter((item) => item.repeatedRoles.length > 0);

  return {
    week: typedWeek,
    weekStart,
    weekLabel: currentWeekLabel(weekStart),
    roles,
    locations,
    templates,
    employees: typedEmployees,
    activeEmployees,
    inactiveEmployees,
    employeesNeedingRoleAssignment,
    conflicts,
    dayGroups,
    shiftGroups,
    employeeHours,
    rotationSummary,
    roleBalanceWarnings,
    assignmentsOutsideRotation,
    openRoles,
    todaysNeeds,
    todaysAssigned,
    todaysOpenRoles,
    todaysShiftGroups,
    employeesNotScheduled,
    totalScheduledHours: assignmentSet.reduce((total, assignment) => total + (assignment.staffingNeed.endMin - assignment.staffingNeed.startMin) / 60, 0),
    openRolesThisWeek: openRoles.length,
    peopleWorkingToday: new Set(todaysAssigned.map(({ assignment }) => assignment.employeeId)).size,
    rolesThisWeekOpenToday: todaysOpenRoles.length,
    employeesNeedingRoleAssignmentCount: employeesNeedingRoleAssignment.length,
    filteredNeeds,
    staffingNeedsInWeek: typedWeek.staffingNeeds.filter((need) => isDateWithinWeek(need.date, weekStart)),
    scheduleCsvRows: buildScheduleCsvRows(typedWeek),
    openRolesCsvRows: buildOpenRolesCsvRows(typedWeek),
    employeeCsvRows: buildEmployeeCsvRows(typedEmployees)
  };
}
