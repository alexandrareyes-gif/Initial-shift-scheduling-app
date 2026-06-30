import { fileURLToPath } from "node:url";
import { prisma } from "@/lib/prisma";

export const DEMO_EMPLOYEE_NAMES = [
  "Jordan Lee",
  "Maria Santos",
  "Chris Walker",
  "Devin Brooks",
  "Taylor Kim",
  "Ashley Reed",
  "Marcus Hill",
  "Nina Patel"
] as const;

export type DemoEmployeeCleanupCandidate = {
  id: string;
  name: string;
  assignmentCount: number;
  futureAssignmentCount: number;
};

export type DemoEmployeeCleanupPlanItem = {
  employeeId: string;
  name: string;
  action: "delete" | "deactivate";
  futureAssignmentsToRemove: number;
};

export function planDemoEmployeeCleanup(candidates: DemoEmployeeCleanupCandidate[]) {
  return candidates
    .filter((candidate) => DEMO_EMPLOYEE_NAMES.includes(candidate.name as (typeof DEMO_EMPLOYEE_NAMES)[number]))
    .map((candidate) => ({
      employeeId: candidate.id,
      name: candidate.name,
      action: candidate.assignmentCount > 0 ? "deactivate" : "delete",
      futureAssignmentsToRemove: candidate.futureAssignmentCount
    })) satisfies DemoEmployeeCleanupPlanItem[];
}

export async function cleanupDemoEmployees(client: typeof prisma = prisma) {
  const today = new Date();
  const employees = await client.employee.findMany({
    where: {
      name: {
        in: [...DEMO_EMPLOYEE_NAMES]
      }
    },
    include: {
      assignments: {
        include: {
          staffingNeed: true
        }
      }
    },
    orderBy: { name: "asc" }
  });

  const plan = planDemoEmployeeCleanup(
    employees.map((employee) => ({
      id: employee.id,
      name: employee.name,
      assignmentCount: employee.assignments.length,
      futureAssignmentCount: employee.assignments.filter((assignment) => assignment.staffingNeed.date >= today).length
    }))
  );

  if (plan.length === 0) {
    return {
      plan,
      deleted: 0,
      deactivated: 0,
      futureAssignmentsRemoved: 0
    };
  }

  let deleted = 0;
  let deactivated = 0;
  let futureAssignmentsRemoved = 0;

  for (const item of plan) {
    const employee = employees.find((candidate) => candidate.id === item.employeeId);
    if (!employee) {
      continue;
    }

    if (item.action === "delete") {
      await client.employee.delete({
        where: { id: employee.id }
      });
      deleted += 1;
      continue;
    }

    const futureAssignments = employee.assignments.filter((assignment) => assignment.staffingNeed.date >= today);

    for (const assignment of futureAssignments) {
      await client.shiftAssignment.delete({
        where: { id: assignment.id }
      });

      await client.openRole.create({
        data: {
          staffingNeedId: assignment.staffingNeedId,
          openItemType: assignment.assignmentType === "ADDITIONAL_COVERAGE" ? "ADDITIONAL_COVERAGE" : "REQUIRED_ROLE",
          requiredRole: assignment.assignmentType === "ADDITIONAL_COVERAGE" ? null : assignment.assignedRole ?? null,
          reason: "Demo employee cleanup removed this employee from a future assignment.",
          status: "Unfilled",
          reasonCategory: null,
          notes: "Created by cleanup:demo-employees"
        }
      });

      futureAssignmentsRemoved += 1;
    }

    await client.employee.update({
      where: { id: employee.id },
      data: {
        isActive: false,
        removedAt: today,
        removalReason: "Removed by demo employee cleanup script."
      }
    });

    deactivated += 1;
  }

  return {
    plan,
    deleted,
    deactivated,
    futureAssignmentsRemoved
  };
}

export function formatDemoCleanupSummary(result: Awaited<ReturnType<typeof cleanupDemoEmployees>>) {
  if (result.plan.length === 0) {
    return "No known demo employees were found.";
  }

  return [
    "Demo employee cleanup plan:",
    ...result.plan.map((item) =>
      `- ${item.name}: ${item.action === "delete" ? "Delete" : "Deactivate"}${item.futureAssignmentsToRemove > 0 ? `, remove ${item.futureAssignmentsToRemove} future assignments` : ""}`
    ),
    `Deleted: ${result.deleted}`,
    `Deactivated: ${result.deactivated}`,
    `Future assignments removed: ${result.futureAssignmentsRemoved}`
  ].join("\n");
}

async function main() {
  const result = await cleanupDemoEmployees();
  console.log(formatDemoCleanupSummary(result));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main()
    .catch((error) => {
      console.error(error);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
