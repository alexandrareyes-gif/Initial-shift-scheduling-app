import { fileURLToPath } from "node:url";
import { prisma } from "@/lib/prisma";

export type InitialEmployeeSeed = {
  name: string;
  contact: string;
  qualifiedRoles: string[];
  preferredLeadShifts?: Array<"DAY" | "NIGHT" | "SUNRISE">;
  maxWeeklyHours: number;
  preferredWeeklyHours: number;
  active: boolean;
  notes: string;
};

export const initialEmployees: InitialEmployeeSeed[] = [
  {
    name: "Fabiola Urwibutso",
    contact: "fabiola.urwibutso@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Mat Priest",
    contact: "mathew.priest@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Julian Landaiche",
    contact: "julian.landaiche@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Imai Bates-Domingo",
    contact: "adrian.batesdomingo@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Ryan Voll",
    contact: "ryan.voll@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Michael Vigo",
    contact: "michael.vigo@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Alonso Morales",
    contact: "alonso.morales@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Hassan Khalil",
    contact: "hassan.khalil@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Seth Beames",
    contact: "seth.beames@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Steve Udd",
    contact: "steve.udd@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Evan Augst",
    contact: "evan.augst@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Jeremy Downs",
    contact: "jeremy.downs@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Evan Dimitrov",
    contact: "evan.dimitrov@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Faguni Gupta",
    contact: "faguni.gupta@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Robin Lodholm",
    contact: "robin.lodholm@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Johannes Martinez",
    contact: "johannes.martinez@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Chris Napoli",
    contact: "christopher.napoli@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Eric Koo",
    contact: "zhehao.koo@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Brandon Rolfing",
    contact: "brandon.rolfing@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Sean-Patrick Thelwell",
    contact: "seanpatrick.thelwell@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Mitch MacKenzie",
    contact: "mitch.mackenzie@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Alex Reyes",
    contact: "alexandra.reyes@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Rajesh Bodas",
    contact: "rajesh.bodas@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  },
  {
    name: "Kevin Thomas Fernandez",
    contact: "kevin.fernandez@flyzipline.com",
    qualifiedRoles: [],
    maxWeeklyHours: 40,
    preferredWeeklyHours: 32,
    active: true,
    notes: "Imported from initial roster. Add qualified roles before scheduling."
  }
];

export type ExistingSeedEmployee = {
  id: string;
  name: string;
  contact: string;
  qualifiedRoleNames: string[];
  isActive: boolean;
  maxWeeklyHours: number;
  preferredWeeklyHours: number;
  notes: string | null;
};

export type InitialEmployeeSeedStats = {
  created: number;
  updated: number;
  skipped: number;
  employeesNeedingRoleAssignment: number;
  errors: number;
};

export type InitialEmployeeSeedPlanItem = {
  action: "create" | "update" | "skip";
  employee: InitialEmployeeSeed;
  existingEmployeeId?: string;
  matchedByName?: boolean;
};

function normalizeContact(contact: string) {
  return contact.trim().toLowerCase();
}

function normalizeName(name: string) {
  return name.trim();
}

export function planInitialEmployeeRosterSync(
  roster: InitialEmployeeSeed[],
  existingEmployees: ExistingSeedEmployee[]
) {
  const planned = new Set<string>();
  const items: InitialEmployeeSeedPlanItem[] = [];

  for (const employee of roster) {
    const byContact = employee.contact
      ? existingEmployees.find((existing) => normalizeContact(existing.contact) === normalizeContact(employee.contact))
      : null;
    const byName = !employee.contact
      ? existingEmployees.find((existing) => normalizeName(existing.name) === normalizeName(employee.name))
      : null;
    const existing = byContact ?? byName ?? null;
    const planKey = existing ? existing.id : `${normalizeContact(employee.contact)}:${normalizeName(employee.name)}`;

    if (planned.has(planKey)) {
      items.push({ action: "skip", employee, existingEmployeeId: existing?.id });
      continue;
    }

    planned.add(planKey);

    if (!existing) {
      items.push({ action: "create", employee });
      continue;
    }

    const sameData =
      existing.name === employee.name &&
      existing.contact === (employee.contact || existing.contact) &&
      existing.isActive === employee.active &&
      existing.maxWeeklyHours === employee.maxWeeklyHours &&
      existing.preferredWeeklyHours === employee.preferredWeeklyHours &&
      (existing.notes ?? "") === employee.notes &&
      employee.qualifiedRoles.length === 0;

    items.push({
      action: sameData ? "skip" : "update",
      employee,
      existingEmployeeId: existing.id,
      matchedByName: Boolean(byName)
    });
  }

  return items;
}

export async function seedInitialEmployees(
  client: typeof prisma = prisma,
  roster: InitialEmployeeSeed[] = initialEmployees
) {
  const roles = await client.role.findMany();
  const roleByName = Object.fromEntries(roles.map((role) => [role.name, role]));
  const flightTestLeadRole = roleByName["Flight Test Lead"] ?? null;
  const existingEmployees = await client.employee.findMany({
    include: {
      qualifiedRoles: {
        include: { role: true }
      }
    }
  });

  const plan = planInitialEmployeeRosterSync(
    roster,
    existingEmployees.map((employee) => ({
      id: employee.id,
      name: employee.name,
      contact: employee.contact,
      qualifiedRoleNames: employee.qualifiedRoles.map((role) => role.role.name),
      isActive: employee.isActive,
      maxWeeklyHours: employee.maxWeeklyHours,
      preferredWeeklyHours: employee.preferredWeeklyHours,
      notes: employee.notes
    }))
  );

  const stats: InitialEmployeeSeedStats = {
    created: 0,
    updated: 0,
    skipped: 0,
    employeesNeedingRoleAssignment: roster.filter((employee) => employee.qualifiedRoles.length === 0).length,
    errors: 0
  };

  for (const item of plan) {
    try {
      if (item.action === "skip") {
        stats.skipped += 1;
        continue;
      }

      const qualifiedRoles = item.employee.qualifiedRoles
        .map((roleName) => roleByName[roleName])
        .filter(Boolean)
        .map((role) => ({ roleId: role.id }));
      const preferredLeadShifts = (item.employee.preferredLeadShifts ?? []).filter((shiftType) =>
        ["DAY", "NIGHT", "SUNRISE"].includes(shiftType)
      );
      const canUseLeadPreferences =
        flightTestLeadRole !== null &&
        item.employee.qualifiedRoles.includes("Flight Test Lead") &&
        preferredLeadShifts.length > 0;

      if (preferredLeadShifts.length > 0 && !canUseLeadPreferences) {
        console.warn(`Ignored preferred lead shifts for ${item.employee.name} because Flight Test Lead is not in qualified roles.`);
      }

      if (item.action === "create") {
        await client.employee.create({
          data: {
            name: item.employee.name,
            contact: item.employee.contact,
            isActive: item.employee.active,
            maxWeeklyHours: item.employee.maxWeeklyHours,
            preferredWeeklyHours: item.employee.preferredWeeklyHours,
            notes: item.employee.notes,
            leadPreferences: canUseLeadPreferences
              ? {
                  create: preferredLeadShifts.map((shiftType) => ({ shiftType }))
                }
              : undefined,
            qualifiedRoles: {
              create: qualifiedRoles
            }
          }
        });
        stats.created += 1;
        continue;
      }

      const updateData = {
        name: item.employee.name,
        contact: item.matchedByName && !item.employee.contact ? undefined : item.employee.contact,
        isActive: item.employee.active,
        maxWeeklyHours: item.employee.maxWeeklyHours,
        preferredWeeklyHours: item.employee.preferredWeeklyHours,
        notes: item.employee.notes
      };

      if (qualifiedRoles.length === 0) {
        await client.employee.update({
          where: { id: item.existingEmployeeId! },
          data: {
            ...updateData,
            leadPreferences: canUseLeadPreferences
              ? {
                  deleteMany: {},
                  create: preferredLeadShifts.map((shiftType) => ({ shiftType }))
                }
              : undefined
          }
        });
      } else {
        await client.employee.update({
          where: { id: item.existingEmployeeId! },
          data: {
            ...updateData,
            leadPreferences: {
              deleteMany: {},
              create: canUseLeadPreferences ? preferredLeadShifts.map((shiftType) => ({ shiftType })) : []
            },
            qualifiedRoles: {
              deleteMany: {},
              create: qualifiedRoles
            }
          }
        });
      }

      stats.updated += 1;
    } catch {
      stats.errors += 1;
    }
  }

  return stats;
}

export function formatInitialEmployeeSeedSummary(stats: InitialEmployeeSeedStats) {
  return [
    "Initial employee seed complete:",
    `- Created: ${stats.created}`,
    `- Updated: ${stats.updated}`,
    `- Skipped: ${stats.skipped}`,
    `- Employees needing role assignment: ${stats.employeesNeedingRoleAssignment}`,
    `- Errors: ${stats.errors}`
  ].join("\n");
}

async function main() {
  const stats = await seedInitialEmployees();
  console.log(formatInitialEmployeeSeedSummary(stats));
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
