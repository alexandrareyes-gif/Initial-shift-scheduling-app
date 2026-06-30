import { AppShell } from "@/components/layout/app-shell";
import { EmployeesManager } from "@/components/employees/employees-manager";
import { parseEmployeeProfile } from "@/lib/employee-profile";
import { prisma } from "@/lib/prisma";
import { FIXED_WEEKLY_HOURS, formatShiftTypeLabel, getRecentRoleCounts, getRotationShiftForDate } from "@/lib/scheduling";

export default async function EmployeesPage() {
  await prisma.role.upsert({
    where: { name: "EV3 Service Engineer" },
    update: {},
    create: { name: "EV3 Service Engineer" }
  });

  const [roles, employees] = await Promise.all([
    prisma.role.findMany({
      orderBy: {
        name: "asc"
      }
    }),
    prisma.employee.findMany({
      include: {
        rotations: true,
        leadPreferences: true,
        qualifiedRoles: {
          include: {
            role: true
          }
        },
        availabilityRules: true,
        timeOffBlocks: true,
        assignments: {
          include: {
            staffingNeed: {
              include: {
                role: true,
                location: true
              }
            }
          }
        }
      },
      orderBy: {
        name: "asc"
      }
    })
  ]);

  const now = new Date();

  const employeeItems = employees.map((employee) => {
    const rotationShift = getRotationShiftForDate(employee.rotations.find((rotation) => rotation.active) ?? null, now);
    const scheduledHoursThisWeek = employee.assignments.length * 8.5;
    const futureAssignedShifts = employee.assignments.filter((assignment) => assignment.staffingNeed.date >= now).length;
    const needsRoleAssignment = employee.qualifiedRoles.length === 0;
    const profile = parseEmployeeProfile(employee.notes);
    const certificateNames = profile.certificates;
    const otherCertificates = certificateNames.filter(
      (certificate) => certificate !== "Part 107" && certificate !== "Medical Certificate"
    );
    const leadPreferenceSummary = employee.leadPreferences.map((preference) =>
      formatShiftTypeLabel(preference.shiftType as "DAY" | "NIGHT" | "SUNRISE")
    );

    return {
      id: employee.id,
      name: employee.name,
      contact: employee.contact,
      isActive: employee.isActive,
      maxWeeklyHours: employee.maxWeeklyHours,
      preferredWeeklyHours: employee.preferredWeeklyHours,
      notes: profile.notesText,
      certificatesText: profile.certificates.join(", "),
      certificateNames,
      otherCertificatesText: otherCertificates.join(", "),
      preferredRole: profile.preferredRole,
      preferredRotation: profile.preferredRotation,
      assignedRotation: profile.assignedRotation,
      preferredWeekend: profile.preferredWeekend,
      assignedWeekend: profile.assignedWeekend,
      qualifiedRoleIds: employee.qualifiedRoles.map((role) => role.roleId),
      qualifiedRoleNames: employee.qualifiedRoles.map((role) => role.role.name),
      leadPreferenceShiftTypes: employee.leadPreferences.map((preference) => preference.shiftType),
      leadPreferenceSummary,
      coreLeadPreference:
        employee.leadPreferences.find((preference) => preference.shiftType === "DAY")?.shiftType ??
        employee.leadPreferences.find((preference) => preference.shiftType === "NIGHT")?.shiftType ??
        "NONE",
      isFlightTestLeadQualified: employee.qualifiedRoles.some((role) => role.role.name === "Flight Test Lead"),
      scheduledHoursThisWeek,
      scheduledThisWeek: scheduledHoursThisWeek > 0,
      outsideRotation: false,
      futureAssignedShifts,
      needsRoleAssignment,
      rotationShift,
      rotationId: employee.rotations.find((rotation) => rotation.active)?.id ?? null,
      timeOffBlocks: employee.timeOffBlocks.map((block) => ({
        id: block.id,
        startsAt: block.startsAt.toISOString(),
        endsAt: block.endsAt.toISOString(),
        reason: block.reason ?? "",
        approved: block.approved
      })),
      recentRoleHistory: {
        flightTestLead: getRecentRoleCounts(employee, "Flight Test Lead", now),
        controller: getRecentRoleCounts(employee, "Controller", now),
        ev3: getRecentRoleCounts(employee, "EV3 Fleet Manager", now),
        flightTestOperator: getRecentRoleCounts(employee, "Flight Test Operator", now),
        visualObserver: getRecentRoleCounts(employee, "Visual Observer", now),
        nestSupport: getRecentRoleCounts(employee, "Nest Support", now)
      }
    };
  });

  return (
    <AppShell
      description="Manage the real employee roster here: add people, edit their qualified roles, and set lead preferences."
      title="Employees"
    >
      <EmployeesManager
        employees={employeeItems}
        fixedWeeklyHours={FIXED_WEEKLY_HOURS}
        roles={roles.map((role) => ({ id: role.id, name: role.name }))}
        summary={{
          total: employees.length,
          active: employees.filter((employee) => employee.isActive).length,
          inactive: employees.filter((employee) => !employee.isActive).length,
          needsRole: employees.filter((employee) => employee.qualifiedRoles.length === 0).length,
          flightTestLead: employees.filter((employee) =>
            employee.qualifiedRoles.some((role) => role.role.name === "Flight Test Lead")
          ).length,
          controller: employees.filter((employee) =>
            employee.qualifiedRoles.some((role) => role.role.name === "Controller")
          ).length,
          ev3: employees.filter((employee) =>
            employee.qualifiedRoles.some((role) => role.role.name === "EV3 Fleet Manager")
          ).length,
          visualObserver: employees.filter((employee) =>
            employee.qualifiedRoles.some((role) => role.role.name === "Visual Observer")
          ).length
        }}
      />
    </AppShell>
  );
}
