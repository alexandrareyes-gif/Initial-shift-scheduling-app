"use server";

import { addDays } from "date-fns";
import { revalidatePath } from "next/cache";
import { serializeEmployeeProfile } from "@/lib/employee-profile";
import { prisma } from "@/lib/prisma";
import { seedInitialEmployees } from "@/scripts/seed-initial-employees";
import {
  ADDITIONAL_FLIGHT_TEST_COVERAGE_LABEL,
  autoScheduleWeek,
  canAssignNestSupport,
  chooseAdditionalCoverageRole,
  DEFAULT_NEST_Z_FLIGHT_TEST_CREW_TARGET,
  DEFAULT_NEST_Z_REQUIRED_ROLES,
  DEFAULT_NEST_Z_TARGET_HEADCOUNT,
  evaluateEmployeeForNeed,
  FIXED_WEEKLY_HOURS,
  FLIGHT_TEST_ROLE_NAMES,
  getAssignmentSet,
  getRotationWarningForAssignment,
  LEAD_PREFERENCE_SHIFT_TYPES,
  planEmployeeDeactivation,
  startOfBusinessWeek,
  type EmployeeRecord,
  type ScheduleWeekRecord
} from "@/lib/scheduling";

const APP_PATHS = ["/schedule", "/employees", "/shift-slots", "/dashboard", "/weekly-schedule", "/availability", "/open-roles", "/shift-rotation", "/settings"];

function refreshApp() {
  for (const path of APP_PATHS) {
    revalidatePath(path);
  }
}

function requiredString(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? "").trim();
  if (!value) {
    throw new Error(`Missing ${key}.`);
  }
  return value;
}

function numberValue(formData: FormData, key: string) {
  const value = Number(formData.get(key));
  if (Number.isNaN(value)) {
    throw new Error(`Invalid ${key}.`);
  }
  return value;
}

async function visualObserverRoleId() {
  const role = await prisma.role.findFirstOrThrow({
    where: { name: "Visual Observer" }
  });
  return role.id;
}

function roleIds(formData: FormData, key = "qualifiedRoleIds") {
  return formData
    .getAll(key)
    .map((value) => String(value))
    .filter(Boolean);
}

function leadPreferenceShiftTypes(formData: FormData, key = "preferredLeadShifts") {
  return formData
    .getAll(key)
    .map((value) => String(value))
    .filter((value): value is (typeof LEAD_PREFERENCE_SHIFT_TYPES)[number] =>
      LEAD_PREFERENCE_SHIFT_TYPES.includes(value as (typeof LEAD_PREFERENCE_SHIFT_TYPES)[number])
    );
}

function countsTowardFlightTestCrewForRole(roleName: string) {
  return roleName !== "Visual Observer";
}

async function loadNestZStandardRoles() {
  const roles = await prisma.role.findMany({
    where: {
      name: {
        in: [...DEFAULT_NEST_Z_REQUIRED_ROLES, "Flight Test Operator"]
      }
    }
  });

  return Object.fromEntries(roles.map((role) => [role.name, role]));
}

async function createAdditionalCoverageNeed(input: {
  scheduleWeekId: string;
  date: Date;
  shiftName: string;
  startMin: number;
  endMin: number;
  locationId: string;
  targetHeadcount: number;
  notes: string | null;
  roleId: string;
}) {
  await prisma.staffingNeed.create({
    data: {
      scheduleWeekId: input.scheduleWeekId,
      date: input.date,
      shiftName: input.shiftName,
      startMin: input.startMin,
      endMin: input.endMin,
      roleId: input.roleId,
      locationId: input.locationId,
      headcount: 1,
      targetHeadcount: input.targetHeadcount,
      assignmentType: "ADDITIONAL_COVERAGE",
      countsTowardFlightTestCrew: true,
      notes: input.notes ?? ADDITIONAL_FLIGHT_TEST_COVERAGE_LABEL
    }
  });
}

async function loadWeekWithEmployees(weekStartValue: string) {
  const weekStart = startOfBusinessWeek(new Date(weekStartValue));
  const [week, employees] = await Promise.all([
    prisma.scheduleWeek.findUniqueOrThrow({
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
    }),
    prisma.employee.findMany({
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
    })
  ]);

  return { week: week as ScheduleWeekRecord, employees: employees as EmployeeRecord[] };
}

export async function createEmployee(formData: FormData) {
  const qualifiedRoleIds = roleIds(formData);
  const coreLeadPreference = String(formData.get("coreLeadPreference") ?? "NONE");
  const preferredLeadShifts = coreLeadPreference === "DAY" || coreLeadPreference === "NIGHT" ? [coreLeadPreference] : [];
  const rotationShiftType = String(formData.get("rotationShiftType") ?? "NONE");
  const flightTestLeadRole = await prisma.role.findFirst({
    where: { name: "Flight Test Lead" }
  });
  const canUseLeadPreferences = flightTestLeadRole ? qualifiedRoleIds.includes(flightTestLeadRole.id) : false;
  await prisma.employee.create({
    data: {
      name: requiredString(formData, "name"),
      contact: String(formData.get("contact") ?? "").trim(),
      isActive: formData.get("isActive") === "on",
      maxWeeklyHours: Number(formData.get("maxWeeklyHours") ?? FIXED_WEEKLY_HOURS),
      preferredWeeklyHours: Number(formData.get("preferredWeeklyHours") ?? FIXED_WEEKLY_HOURS),
      notes: serializeEmployeeProfile({
        notesText: String(formData.get("notes") ?? ""),
        certificatesText: String(formData.get("certificates") ?? ""),
        preferredRole: String(formData.get("preferredRole") ?? ""),
        preferredRotation: String(formData.get("preferredRotation") ?? "NONE"),
        assignedRotation: String(formData.get("assignedRotation") ?? "NONE"),
        preferredWeekend: String(formData.get("preferredWeekend") ?? "NONE"),
        assignedWeekend: String(formData.get("assignedWeekend") ?? "NONE")
      }),
      leadPreferences: canUseLeadPreferences
        ? {
            create: preferredLeadShifts.map((shiftType) => ({ shiftType }))
          }
        : undefined,
      rotations:
        rotationShiftType === "DAY" || rotationShiftType === "NIGHT" || rotationShiftType === "SUNRISE"
          ? {
              create: {
                rotationStartDate: new Date(),
                currentShiftType: rotationShiftType,
                blockLengthWeeks: 6,
                postSunriseShiftPreference: rotationShiftType === "NIGHT" ? "NIGHT" : "DAY",
                active: true
              }
            }
          : undefined,
      qualifiedRoles: {
        create: qualifiedRoleIds.map((roleId) => ({ roleId }))
      }
    }
  });

  refreshApp();
}

export async function runInitialEmployeeSeed() {
  await seedInitialEmployees();
  refreshApp();
}

export async function updateEmployee(formData: FormData) {
  const employeeId = requiredString(formData, "employeeId");
  const qualifiedRoleIds = roleIds(formData);
  const coreLeadPreference = String(formData.get("coreLeadPreference") ?? "NONE");
  const preferredLeadShifts = coreLeadPreference === "DAY" || coreLeadPreference === "NIGHT" ? [coreLeadPreference] : [];
  const rotationShiftType = String(formData.get("rotationShiftType") ?? "NONE");
  const flightTestLeadRole = await prisma.role.findFirst({
    where: { name: "Flight Test Lead" }
  });
  const canUseLeadPreferences = flightTestLeadRole ? qualifiedRoleIds.includes(flightTestLeadRole.id) : false;

  await prisma.employeeRotation.updateMany({
    where: { employeeId },
    data: { active: false }
  });

  if (rotationShiftType === "DAY" || rotationShiftType === "NIGHT" || rotationShiftType === "SUNRISE") {
    const existingRotationId = String(formData.get("rotationId") ?? "").trim();
    if (existingRotationId) {
      await prisma.employeeRotation.update({
        where: { id: existingRotationId },
        data: {
          rotationStartDate: new Date(),
          currentShiftType: rotationShiftType,
          blockLengthWeeks: 6,
          postSunriseShiftPreference: rotationShiftType === "NIGHT" ? "NIGHT" : "DAY",
          active: true
        }
      });
    } else {
      await prisma.employeeRotation.create({
        data: {
          employeeId,
          rotationStartDate: new Date(),
          currentShiftType: rotationShiftType,
          blockLengthWeeks: 6,
          postSunriseShiftPreference: rotationShiftType === "NIGHT" ? "NIGHT" : "DAY",
          active: true
        }
      });
    }
  }

  await prisma.employee.update({
    where: { id: employeeId },
    data: {
      name: requiredString(formData, "name"),
      contact: String(formData.get("contact") ?? "").trim(),
      isActive: formData.get("isActive") === "on",
      maxWeeklyHours: Number(formData.get("maxWeeklyHours") ?? FIXED_WEEKLY_HOURS),
      preferredWeeklyHours: Number(formData.get("preferredWeeklyHours") ?? FIXED_WEEKLY_HOURS),
      notes: serializeEmployeeProfile({
        notesText: String(formData.get("notes") ?? ""),
        certificatesText: String(formData.get("certificates") ?? ""),
        preferredRole: String(formData.get("preferredRole") ?? ""),
        preferredRotation: String(formData.get("preferredRotation") ?? "NONE"),
        assignedRotation: String(formData.get("assignedRotation") ?? "NONE"),
        preferredWeekend: String(formData.get("preferredWeekend") ?? "NONE"),
        assignedWeekend: String(formData.get("assignedWeekend") ?? "NONE")
      }),
      removedAt: formData.get("isActive") === "on" ? null : undefined,
      removalReason: formData.get("isActive") === "on" ? null : undefined,
      leadPreferences: {
        deleteMany: {},
        create: canUseLeadPreferences ? preferredLeadShifts.map((shiftType) => ({ shiftType })) : []
      },
      qualifiedRoles: {
        deleteMany: {},
        create: qualifiedRoleIds.map((roleId) => ({ roleId }))
      }
    }
  });

  refreshApp();
}

export async function bulkAssignEmployeeRoles(formData: FormData) {
  const employeeIds = formData
    .getAll("employeeIds")
    .map((value) => String(value))
    .filter(Boolean);
  const qualifiedRoleIds = roleIds(formData, "bulkRoleIds");
  const mode = String(formData.get("assignmentMode") ?? "add");

  if (employeeIds.length === 0 || qualifiedRoleIds.length === 0) {
    refreshApp();
    return { updated: 0 };
  }

  await prisma.$transaction(async (tx) => {
    for (const employeeId of employeeIds) {
      const current = await tx.employeeRole.findMany({
        where: { employeeId },
        select: { roleId: true }
      });
      const nextRoleIds =
        mode === "replace" ? qualifiedRoleIds : Array.from(new Set([...current.map((role) => role.roleId), ...qualifiedRoleIds]));

      await tx.employeeRole.deleteMany({
        where: { employeeId }
      });

      await tx.employeeRole.createMany({
        data: nextRoleIds.map((roleId) => ({
          employeeId,
          roleId
        }))
      });
    }
  });

  refreshApp();
  return { updated: employeeIds.length };
}

export async function bulkSetLeadPreferences(formData: FormData) {
  const employeeIds = formData
    .getAll("employeeIds")
    .map((value) => String(value))
    .filter(Boolean);
  const preferredLeadShifts = leadPreferenceShiftTypes(formData, "bulkLeadShiftTypes");
  const mode = String(formData.get("leadPreferenceMode") ?? "add");
  if (employeeIds.length === 0 || preferredLeadShifts.length === 0) {
    refreshApp();
    return { updated: 0, skipped: 0 };
  }

  const flightTestLeadRole = await prisma.role.findFirstOrThrow({
    where: { name: "Flight Test Lead" }
  });

  await prisma.$transaction(async (tx) => {
    const employees = await tx.employee.findMany({
      where: { id: { in: employeeIds } },
      include: {
        qualifiedRoles: true,
        leadPreferences: true
      }
    });

    let updated = 0;
    let skipped = 0;

    for (const employee of employees) {
      const isQualifiedLead = employee.qualifiedRoles.some((role) => role.roleId === flightTestLeadRole.id);
      if (!isQualifiedLead) {
        skipped += 1;
        continue;
      }

      const nextShiftTypes =
        mode === "replace"
          ? preferredLeadShifts
          : Array.from(new Set([...employee.leadPreferences.map((preference) => preference.shiftType), ...preferredLeadShifts]));

      await tx.employeeLeadPreference.deleteMany({
        where: { employeeId: employee.id }
      });
      await tx.employeeLeadPreference.createMany({
        data: nextShiftTypes.map((shiftType) => ({
          employeeId: employee.id,
          shiftType
        }))
      });
      updated += 1;
    }

    return { updated, skipped };
  });

  refreshApp();
  const employees = await prisma.employee.findMany({
    where: { id: { in: employeeIds } },
    include: {
      qualifiedRoles: true
    }
  });
  const updated = employees.filter((employee) =>
    employee.qualifiedRoles.some((role) => role.roleId === flightTestLeadRole.id)
  ).length;
  return { updated, skipped: employeeIds.length - updated };
}

export async function setEmployeeRotation(formData: FormData) {
  await prisma.employeeRotation.create({
    data: {
      employeeId: requiredString(formData, "employeeId"),
      rotationStartDate: new Date(requiredString(formData, "rotationStartDate")),
      currentShiftType: requiredString(formData, "currentShiftType"),
      blockLengthWeeks: numberValue(formData, "blockLengthWeeks"),
      postSunriseShiftPreference: requiredString(formData, "postSunriseShiftPreference"),
      active: formData.get("active") === "on",
      notes: String(formData.get("notes") ?? "").trim() || null
    }
  });
  refreshApp();
}

export async function updateEmployeeRotation(formData: FormData) {
  await prisma.employeeRotation.update({
    where: { id: requiredString(formData, "rotationId") },
    data: {
      rotationStartDate: new Date(requiredString(formData, "rotationStartDate")),
      currentShiftType: requiredString(formData, "currentShiftType"),
      blockLengthWeeks: numberValue(formData, "blockLengthWeeks"),
      postSunriseShiftPreference: requiredString(formData, "postSunriseShiftPreference"),
      active: formData.get("active") === "on",
      notes: String(formData.get("notes") ?? "").trim() || null
    }
  });
  refreshApp();
}

export async function pauseEmployeeRotation(formData: FormData) {
  await prisma.employeeRotation.update({
    where: { id: requiredString(formData, "rotationId") },
    data: { active: false }
  });
  refreshApp();
}

export async function resumeEmployeeRotation(formData: FormData) {
  const rotationId = requiredString(formData, "rotationId");
  const rotation = await prisma.employeeRotation.findUniqueOrThrow({ where: { id: rotationId } });
  await prisma.employeeRotation.updateMany({
    where: { employeeId: rotation.employeeId },
    data: { active: false }
  });
  await prisma.employeeRotation.update({
    where: { id: rotationId },
    data: { active: true }
  });
  refreshApp();
}

export async function bulkSetEmployeeRotation(formData: FormData) {
  const employeeIds = formData.getAll("employeeIds").map((value) => String(value)).filter(Boolean);

  for (const employeeId of employeeIds) {
    await prisma.employeeRotation.create({
      data: {
        employeeId,
        rotationStartDate: new Date(requiredString(formData, "rotationStartDate")),
        currentShiftType: requiredString(formData, "currentShiftType"),
        blockLengthWeeks: numberValue(formData, "blockLengthWeeks"),
        postSunriseShiftPreference: requiredString(formData, "postSunriseShiftPreference"),
        active: true,
        notes: String(formData.get("notes") ?? "").trim() || null
      }
    });
  }

  refreshApp();
}

export async function deactivateEmployee(formData: FormData) {
  const employeeId = requiredString(formData, "employeeId");
  const removalDate = new Date(requiredString(formData, "removalDate"));
  const removalReason = String(formData.get("removalReason") ?? "").trim() || null;
  const futureHandling = String(formData.get("futureHandling") ?? "remove_future");

  const weekStart = startOfBusinessWeek(removalDate);
  const weekData = await prisma.scheduleWeek.findUnique({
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
  });

  if (futureHandling === "cancel") {
    refreshApp();
    return;
  }

  await prisma.employee.update({
    where: { id: employeeId },
    data: {
      isActive: false,
      removedAt: removalDate,
      removalReason
    }
  });

  if (futureHandling === "remove_future") {
    const plan = weekData ? planEmployeeDeactivation(weekData as ScheduleWeekRecord, employeeId, removalDate) : { assignmentIdsToRemove: [], openRolesToCreate: [] };
    for (const assignmentId of plan.assignmentIdsToRemove) {
      await prisma.shiftAssignment.delete({
        where: { id: assignmentId }
      });
    }
    for (const openRole of plan.openRolesToCreate) {
      await prisma.openRole.create({
        data: openRole
      });
    }
  }

  refreshApp();
}

export async function restoreEmployee(formData: FormData) {
  await prisma.employee.update({
    where: { id: requiredString(formData, "employeeId") },
    data: {
      isActive: true,
      removedAt: null,
      removalReason: null
    }
  });

  refreshApp();
}

export async function deleteEmployeePermanently(formData: FormData) {
  const employeeId = requiredString(formData, "employeeId");
  const assignmentCount = await prisma.shiftAssignment.count({
    where: { employeeId }
  });

  if (assignmentCount > 0) {
    throw new Error("Delete permanently is only allowed for employees with no schedule history.");
  }

  await prisma.employee.delete({
    where: { id: employeeId }
  });

  refreshApp();
}

export async function addAvailabilityRule(formData: FormData) {
  await prisma.availabilityRule.create({
    data: {
      employeeId: requiredString(formData, "employeeId"),
      dayOfWeek: numberValue(formData, "dayOfWeek"),
      startMin: numberValue(formData, "startMin"),
      endMin: numberValue(formData, "endMin")
    }
  });

  refreshApp();
}

export async function updateAvailabilityRule(formData: FormData) {
  await prisma.availabilityRule.update({
    where: { id: requiredString(formData, "availabilityRuleId") },
    data: {
      dayOfWeek: numberValue(formData, "dayOfWeek"),
      startMin: numberValue(formData, "startMin"),
      endMin: numberValue(formData, "endMin")
    }
  });

  refreshApp();
}

export async function deleteAvailabilityRule(formData: FormData) {
  await prisma.availabilityRule.delete({
    where: { id: requiredString(formData, "availabilityRuleId") }
  });

  refreshApp();
}

export async function addTimeOffBlock(formData: FormData) {
  await prisma.timeOffBlock.create({
    data: {
      employeeId: requiredString(formData, "employeeId"),
      startsAt: new Date(requiredString(formData, "startsAt")),
      endsAt: new Date(requiredString(formData, "endsAt")),
      reason: String(formData.get("reason") ?? "").trim() || null,
      approved: formData.get("approved") === "on"
    }
  });

  refreshApp();
}

export async function deleteTimeOffBlock(formData: FormData) {
  await prisma.timeOffBlock.delete({
    where: { id: requiredString(formData, "timeOffBlockId") }
  });

  refreshApp();
}

export async function createStaffingNeed(formData: FormData) {
  const weekStart = startOfBusinessWeek(new Date(requiredString(formData, "weekStart")));
  const scheduleWeek = await prisma.scheduleWeek.upsert({
    where: { weekStart },
    update: {},
    create: { weekStart }
  });

  await prisma.staffingNeed.create({
    data: {
      assignmentType: "REQUIRED_ROLE",
      countsTowardFlightTestCrew: countsTowardFlightTestCrewForRole(
        (
          await prisma.role.findUniqueOrThrow({
            where: { id: requiredString(formData, "roleId") }
          })
        ).name
      ),
      scheduleWeekId: scheduleWeek.id,
      date: new Date(requiredString(formData, "date")),
      shiftName: requiredString(formData, "shiftName"),
      startMin: numberValue(formData, "startMin"),
      endMin: numberValue(formData, "endMin"),
      roleId: requiredString(formData, "roleId"),
      locationId: requiredString(formData, "locationId"),
      headcount: numberValue(formData, "headcount"),
      targetHeadcount: numberValue(formData, "targetHeadcount"),
      notes: String(formData.get("notes") ?? "").trim() || null
    }
  });

  refreshApp();
}

export async function createStandardNestZShift(formData: FormData) {
  const weekStart = startOfBusinessWeek(new Date(requiredString(formData, "weekStart")));
  const scheduleWeek = await prisma.scheduleWeek.upsert({
    where: { weekStart },
    update: {},
    create: { weekStart }
  });
  const date = new Date(requiredString(formData, "date"));
  const shiftName = requiredString(formData, "shiftName");
  const location = await prisma.location.findFirstOrThrow({
    where: { name: "Nest Z" }
  });
  const targetHeadcount = numberValue(formData, "targetHeadcount");
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const shiftTimings = {
    "Day Shift": { startMin: 7 * 60 + 30, endMin: 16 * 60 },
    "Night Shift": { startMin: 15 * 60 + 30, endMin: 24 * 60 },
    "Sunrise Shift": { startMin: 23 * 60 + 30, endMin: 32 * 60 }
  } as const;
  const timing = shiftTimings[shiftName as keyof typeof shiftTimings];
  if (!timing) {
    throw new Error("Invalid standard Nest Z shift.");
  }

  const roleByName = await loadNestZStandardRoles();

  for (const roleName of DEFAULT_NEST_Z_REQUIRED_ROLES) {
    await prisma.staffingNeed.create({
      data: {
        scheduleWeekId: scheduleWeek.id,
        date,
        shiftName,
        startMin: timing.startMin,
        endMin: timing.endMin,
        roleId: roleByName[roleName].id,
        locationId: location.id,
        headcount: 1,
        targetHeadcount,
        assignmentType: "REQUIRED_ROLE",
        countsTowardFlightTestCrew: countsTowardFlightTestCrewForRole(roleName),
        notes
      }
    });
  }

  await createAdditionalCoverageNeed({
    scheduleWeekId: scheduleWeek.id,
    date,
    shiftName,
    startMin: timing.startMin,
    endMin: timing.endMin,
    locationId: location.id,
    targetHeadcount,
    notes,
    roleId: roleByName["Flight Test Operator"].id
  });

  refreshApp();
}

export async function createStandardWeek(formData: FormData) {
  const weekStart = startOfBusinessWeek(new Date(requiredString(formData, "weekStart")));
  const scheduleWeek = await prisma.scheduleWeek.upsert({
    where: { weekStart },
    update: {},
    create: { weekStart }
  });
  const location = await prisma.location.findFirstOrThrow({
    where: { name: "Nest Z" }
  });
  const roleByName = await loadNestZStandardRoles();
  const selectedDays = formData
    .getAll("days")
    .map((value) => Number(value))
    .filter((value) => !Number.isNaN(value));
  const days = selectedDays.length > 0 ? selectedDays : [0, 1, 2, 3, 4];
  const shiftTimings = {
    "Day Shift": { startMin: 7 * 60 + 30, endMin: 16 * 60 },
    "Night Shift": { startMin: 15 * 60 + 30, endMin: 24 * 60 },
    "Sunrise Shift": { startMin: 23 * 60 + 30, endMin: 32 * 60 }
  } as const;

  for (const dayOffset of days) {
    for (const [shiftName, timing] of Object.entries(shiftTimings)) {
      for (const roleName of DEFAULT_NEST_Z_REQUIRED_ROLES) {
        await prisma.staffingNeed.create({
          data: {
            scheduleWeekId: scheduleWeek.id,
            date: addDays(weekStart, dayOffset),
            shiftName,
            startMin: timing.startMin,
            endMin: timing.endMin,
            roleId: roleByName[roleName].id,
            locationId: location.id,
            headcount: 1,
            targetHeadcount: DEFAULT_NEST_Z_TARGET_HEADCOUNT,
            assignmentType: "REQUIRED_ROLE",
            countsTowardFlightTestCrew: countsTowardFlightTestCrewForRole(roleName),
            notes: `${shiftName} required role`
          }
        });
      }

      await createAdditionalCoverageNeed({
        scheduleWeekId: scheduleWeek.id,
        date: addDays(weekStart, dayOffset),
        shiftName,
        startMin: timing.startMin,
        endMin: timing.endMin,
        locationId: location.id,
        targetHeadcount: DEFAULT_NEST_Z_TARGET_HEADCOUNT,
        notes: ADDITIONAL_FLIGHT_TEST_COVERAGE_LABEL,
        roleId: roleByName["Flight Test Operator"].id
      });
    }
  }

  refreshApp();
}

export async function updateStaffingNeed(formData: FormData) {
  const existing = await prisma.staffingNeed.findUniqueOrThrow({
    where: { id: requiredString(formData, "staffingNeedId") },
    include: { role: true }
  });
  const nextRoleId = requiredString(formData, "roleId");
  const nextRole =
    existing.roleId === nextRoleId
      ? existing.role
      : await prisma.role.findUniqueOrThrow({
          where: { id: nextRoleId }
        });

  await prisma.staffingNeed.update({
    where: { id: existing.id },
    data: {
      date: new Date(requiredString(formData, "date")),
      shiftName: requiredString(formData, "shiftName"),
      startMin: numberValue(formData, "startMin"),
      endMin: numberValue(formData, "endMin"),
      roleId: nextRoleId,
      locationId: requiredString(formData, "locationId"),
      headcount: numberValue(formData, "headcount"),
      targetHeadcount: numberValue(formData, "targetHeadcount"),
      assignmentType: existing.assignmentType,
      countsTowardFlightTestCrew:
        existing.assignmentType === "ADDITIONAL_COVERAGE"
          ? true
          : countsTowardFlightTestCrewForRole(nextRole.name),
      notes: String(formData.get("notes") ?? "").trim() || null
    }
  });

  refreshApp();
}

export async function deleteStaffingNeed(formData: FormData) {
  await prisma.staffingNeed.delete({
    where: { id: requiredString(formData, "staffingNeedId") }
  });

  refreshApp();
}

export async function duplicateStaffingNeed(formData: FormData) {
  const staffingNeed = await prisma.staffingNeed.findUniqueOrThrow({
    where: { id: requiredString(formData, "staffingNeedId") }
  });
  await prisma.staffingNeed.create({
    data: {
      scheduleWeekId: staffingNeed.scheduleWeekId,
      date: new Date(requiredString(formData, "date")),
      shiftName: staffingNeed.shiftName,
      startMin: staffingNeed.startMin,
      endMin: staffingNeed.endMin,
      roleId: staffingNeed.roleId,
      locationId: staffingNeed.locationId,
      headcount: staffingNeed.headcount,
      targetHeadcount: staffingNeed.targetHeadcount,
      assignmentType: staffingNeed.assignmentType,
      countsTowardFlightTestCrew: staffingNeed.countsTowardFlightTestCrew,
      notes: staffingNeed.notes
    }
  });

  refreshApp();
}

export async function createWeekFromTemplate(formData: FormData) {
  const weekStart = startOfBusinessWeek(new Date(requiredString(formData, "weekStart")));
  const scheduleWeek = await prisma.scheduleWeek.upsert({
    where: { weekStart },
    update: {},
    create: { weekStart }
  });
  const template = await prisma.shiftTemplate.findUniqueOrThrow({
    where: { id: requiredString(formData, "templateId") },
    include: { needs: true }
  });

  for (let dayOffset = 0; dayOffset < 5; dayOffset += 1) {
    for (const need of template.needs) {
      await prisma.staffingNeed.create({
        data: {
          scheduleWeekId: scheduleWeek.id,
          date: new Date(weekStart.getTime() + dayOffset * 24 * 60 * 60 * 1000),
          shiftName: need.shiftName,
          startMin: need.startMin,
          endMin: need.endMin,
          roleId: need.roleId,
          locationId: template.locationId,
          headcount: need.headcount,
          targetHeadcount: need.targetHeadcount,
          assignmentType: need.assignmentType,
          countsTowardFlightTestCrew: need.countsTowardFlightTestCrew,
          notes: need.notes ?? template.notes
        }
      });
    }
  }

  refreshApp();
}

export async function copyPreviousWeekStaffingNeeds(formData: FormData) {
  const weekStart = startOfBusinessWeek(new Date(requiredString(formData, "weekStart")));
  const previousWeekStart = new Date(weekStart);
  previousWeekStart.setDate(weekStart.getDate() - 7);

  const previousWeek = await prisma.scheduleWeek.findUnique({
    where: { weekStart: previousWeekStart },
    include: { staffingNeeds: true }
  });

  if (!previousWeek) {
    refreshApp();
    return;
  }

  const scheduleWeek = await prisma.scheduleWeek.upsert({
    where: { weekStart },
    update: {},
    create: { weekStart }
  });

  for (const need of previousWeek.staffingNeeds) {
    const dayOffset = Math.round((need.date.getTime() - previousWeekStart.getTime()) / (24 * 60 * 60 * 1000));
    await prisma.staffingNeed.create({
      data: {
        scheduleWeekId: scheduleWeek.id,
        date: addDays(weekStart, dayOffset),
        shiftName: need.shiftName,
        startMin: need.startMin,
        endMin: need.endMin,
        roleId: need.roleId,
        locationId: need.locationId,
        headcount: need.headcount,
        targetHeadcount: need.targetHeadcount,
        assignmentType: need.assignmentType,
        countsTowardFlightTestCrew: need.countsTowardFlightTestCrew,
        notes: need.notes
      }
    });
  }

  refreshApp();
}

export async function copyPreviousWeekSchedule(formData: FormData) {
  return copyPreviousWeekStaffingNeeds(formData);
}

export async function createTemplate(formData: FormData) {
  const name = requiredString(formData, "name");
  const locationId = requiredString(formData, "locationId");
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const selectedRoles = formData
    .getAll("templateRoleIds")
    .map((value) => String(value))
    .filter(Boolean);

  if (selectedRoles.length === 0) {
    throw new Error("Select at least one role for the template.");
  }

  const startMin = numberValue(formData, "startMin");
  const endMin = numberValue(formData, "endMin");
  const headcount = numberValue(formData, "headcount");
  const visualObserverId = await visualObserverRoleId();

  await prisma.shiftTemplate.create({
    data: {
      name,
      locationId,
      notes,
      needs: {
        create: selectedRoles.map((roleId) => ({
          shiftName: requiredString(formData, "shiftName"),
          roleId,
          startMin,
          endMin,
          headcount,
          targetHeadcount: numberValue(formData, "targetHeadcount"),
          assignmentType: "REQUIRED_ROLE",
          countsTowardFlightTestCrew: roleId !== visualObserverId
        }))
      }
    }
  });

  refreshApp();
}

export async function clearSchedule(formData: FormData) {
  const weekStart = startOfBusinessWeek(new Date(requiredString(formData, "weekStart")));
  const week = await prisma.scheduleWeek.findUniqueOrThrow({
    where: { weekStart },
    include: { staffingNeeds: true }
  });

  for (const need of week.staffingNeeds) {
    await prisma.shiftAssignment.deleteMany({
      where: { staffingNeedId: need.id }
    });
    await prisma.openRole.deleteMany({
      where: { staffingNeedId: need.id }
    });
  }

  refreshApp();
}

export async function autoScheduleCurrentWeek(formData: FormData) {
  const { week, employees } = await loadWeekWithEmployees(requiredString(formData, "weekStart"));

  await prisma.openRole.deleteMany({
    where: {
      staffingNeed: {
        scheduleWeekId: week.id
      }
    }
  });

  const refreshed = await loadWeekWithEmployees(requiredString(formData, "weekStart"));
  const result = autoScheduleWeek(refreshed.week, refreshed.employees);

  if (result.assignmentsToCreate.length) {
    await prisma.shiftAssignment.createMany({
      data: result.assignmentsToCreate
    });
  }

  for (const openRole of result.openRolesToCreate) {
    await prisma.openRole.create({
      data: openRole
    });
  }

  refreshApp();
}

export async function publishSchedule(formData: FormData) {
  const weekStart = startOfBusinessWeek(new Date(requiredString(formData, "weekStart")));
  await prisma.scheduleWeek.update({
    where: { weekStart },
    data: { publishedAt: new Date() }
  });

  refreshApp();
}

export async function assignEmployeeToOpenRole(formData: FormData) {
  const openRoleId = requiredString(formData, "openRoleId");
  const employeeId = requiredString(formData, "employeeId");
  const weekStart = requiredString(formData, "weekStart");
  const allowOverride = formData.get("allowOverride") === "on";
  const overrideReason = String(formData.get("overrideReason") ?? "").trim() || null;

  const { week, employees } = await loadWeekWithEmployees(weekStart);
  const openRole = week.staffingNeeds.flatMap((need) => need.openRoles.map((item) => ({ item, need }))).find(({ item }) => item.id === openRoleId);
  const employee = employees.find((item) => item.id === employeeId);

  if (!openRole || !employee) {
    throw new Error("Open role or employee not found.");
  }

  const evaluation = evaluateEmployeeForNeed(employee, openRole.need, getAssignmentSet(week));
  if (!evaluation.eligible && !allowOverride) {
    throw new Error(`Override required: ${evaluation.reasons.join(" ")}`);
  }

  await prisma.shiftAssignment.create({
    data: {
      staffingNeedId: openRole.need.id,
      employeeId,
      createdByAuto: false,
      assignmentType: openRole.need.assignmentType,
      assignedRole:
        openRole.need.assignmentType === "ADDITIONAL_COVERAGE"
            ? chooseAdditionalCoverageRole(employee, openRole.need.date, getAssignmentSet(week), { allowWeekendNestSupport: allowOverride }) ??
              (allowOverride && employee.qualifiedRoles.some((role) => role.role.name === "Nest Support") ? "Nest Support" : ADDITIONAL_FLIGHT_TEST_COVERAGE_LABEL)
            : openRole.need.role.name,
      countsTowardFlightTestCrew: openRole.need.countsTowardFlightTestCrew,
      roleBalanceScore: evaluation.roleBalanceScore,
      assignmentReason: evaluation.assignmentReason,
      overrideReason,
      rotationMatched: evaluation.rotationMatches,
      rotationOverride:
        (allowOverride && !evaluation.rotationMatches) ||
        (allowOverride && openRole.need.assignmentType === "ADDITIONAL_COVERAGE" && !canAssignNestSupport(openRole.need.date) && employee.qualifiedRoles.some((role) => role.role.name === "Nest Support")),
      rotationWarning: getRotationWarningForAssignment(employee, openRole.need)
    }
  });

  await prisma.openRole.delete({
    where: { id: openRoleId }
  });

  refreshApp();
}

export async function assignEmployeeToNeed(formData: FormData) {
  const staffingNeedId = requiredString(formData, "staffingNeedId");
  const employeeId = requiredString(formData, "employeeId");
  const weekStart = requiredString(formData, "weekStart");
  const allowOverride = formData.get("allowOverride") === "on";
  const overrideReason = String(formData.get("overrideReason") ?? "").trim() || null;

  const { week, employees } = await loadWeekWithEmployees(weekStart);
  const need = week.staffingNeeds.find((item) => item.id === staffingNeedId);
  const employee = employees.find((item) => item.id === employeeId);

  if (!need || !employee) {
    throw new Error("Staffing need or employee not found.");
  }

  const evaluation = evaluateEmployeeForNeed(employee, need, getAssignmentSet(week));
  if (!evaluation.eligible && !allowOverride) {
    throw new Error(`Override required: ${evaluation.reasons.join(" ")}`);
  }

  await prisma.shiftAssignment.create({
    data: {
      staffingNeedId,
      employeeId,
      createdByAuto: false,
      assignmentType: need.assignmentType,
      assignedRole:
        need.assignmentType === "ADDITIONAL_COVERAGE"
          ? chooseAdditionalCoverageRole(employee, need.date, getAssignmentSet(week), { allowWeekendNestSupport: allowOverride }) ??
            (allowOverride && employee.qualifiedRoles.some((role) => role.role.name === "Nest Support") ? "Nest Support" : ADDITIONAL_FLIGHT_TEST_COVERAGE_LABEL)
          : need.role.name,
      countsTowardFlightTestCrew: need.countsTowardFlightTestCrew,
      roleBalanceScore: evaluation.roleBalanceScore,
      assignmentReason: evaluation.assignmentReason,
      overrideReason,
      rotationMatched: evaluation.rotationMatches,
      rotationOverride:
        (allowOverride && !evaluation.rotationMatches) ||
        (allowOverride && need.assignmentType === "ADDITIONAL_COVERAGE" && !canAssignNestSupport(need.date) && employee.qualifiedRoles.some((role) => role.role.name === "Nest Support")),
      rotationWarning: getRotationWarningForAssignment(employee, need)
    }
  });

  const openRole = await prisma.openRole.findFirst({
    where: { staffingNeedId }
  });
  if (openRole) {
    await prisma.openRole.delete({ where: { id: openRole.id } });
  }

  refreshApp();
}

export async function removeAssignment(formData: FormData) {
  const assignmentId = requiredString(formData, "assignmentId");
  const assignment = await prisma.shiftAssignment.findUniqueOrThrow({
    where: { id: assignmentId }
  });

  await prisma.shiftAssignment.delete({
    where: { id: assignmentId }
  });
  const need = await prisma.staffingNeed.findUniqueOrThrow({
    where: { id: assignment.staffingNeedId },
    include: {
      role: true,
      assignments: {
        include: {
          staffingNeed: true
        }
      }
    }
  });
  const currentFlightTestCrewCount = need.assignments.filter((item) => item.countsTowardFlightTestCrew).length;
  await prisma.openRole.create({
    data: {
      staffingNeedId: assignment.staffingNeedId,
      openItemType: need.assignmentType === "ADDITIONAL_COVERAGE" ? "ADDITIONAL_COVERAGE" : "REQUIRED_ROLE",
      requiredRole: need.assignmentType === "ADDITIONAL_COVERAGE" ? null : need.role.name,
      reason:
        need.assignmentType === "ADDITIONAL_COVERAGE"
          ? `Flight test crew target is ${DEFAULT_NEST_Z_FLIGHT_TEST_CREW_TARGET}, but only ${Math.max(
              0,
              currentFlightTestCrewCount
            )} flight test crew members are assigned.`
          : "Employee was removed from schedule.",
      status: "Unfilled"
    }
  });

  refreshApp();
}

export async function addOpenRoleNote(formData: FormData) {
  await prisma.openRole.update({
    where: { id: requiredString(formData, "openRoleId") },
    data: {
      notes: String(formData.get("notes") ?? "").trim() || null
    }
  });

  refreshApp();
}

export async function createLocation(formData: FormData) {
  await prisma.location.create({
    data: {
      name: requiredString(formData, "name")
    }
  });
  refreshApp();
}

export async function assertRoleListLocked() {
  const roles = await prisma.role.findMany({
    orderBy: { name: "asc" }
  });
  const names = roles.map((role) => role.name);
  if (JSON.stringify(names) !== JSON.stringify([...FLIGHT_TEST_ROLE_NAMES].sort())) {
    throw new Error("The role list no longer matches the locked flight test role set.");
  }
}
