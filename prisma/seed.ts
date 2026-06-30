import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const ROLE_NAMES = [
  "Flight Test Lead",
  "Flight Test Operator",
  "Controller",
  "EV3 Fleet Manager",
  "EV3 Service Engineer",
  "Visual Observer",
  "Nest Support"
] as const;

const REQUIRED_NEST_Z_ROLES = [
  "Flight Test Lead",
  "Controller",
  "EV3 Fleet Manager",
  "Visual Observer"
] as const;

const SHIFT_TIMES = {
  "Day Shift": { startMin: 7 * 60 + 30, endMin: 16 * 60 },
  "Night Shift": { startMin: 15 * 60 + 30, endMin: 24 * 60 },
  "Sunrise Shift": { startMin: 23 * 60 + 30, endMin: 32 * 60 }
} as const;

async function main() {
  const roles = await Promise.all(
    ROLE_NAMES.map((name) =>
      prisma.role.upsert({
        where: { name },
        update: {},
        create: { name }
      })
    )
  );
  const roleByName = Object.fromEntries(roles.map((role) => [role.name, role]));

  const nestZ = await prisma.location.upsert({
    where: { name: "Nest Z" },
    update: {},
    create: { name: "Nest Z" }
  });

  const templates = [
    {
      name: "Standard Nest Z Flight Test Day",
      locationId: nestZ.id,
      notes: "Base Nest Z staffing template with 4 flight test crew plus 1 Visual Observer.",
      needs: Object.entries(SHIFT_TIMES).flatMap(([shiftName, timing]) => [
        ...REQUIRED_NEST_Z_ROLES.map((roleName) => ({
          shiftName,
          roleId: roleByName[roleName].id,
          startMin: timing.startMin,
          endMin: timing.endMin,
          headcount: 1,
          targetHeadcount: 5,
          assignmentType: "REQUIRED_ROLE",
          countsTowardFlightTestCrew: roleName !== "Visual Observer",
          notes: `${shiftName} required role`
        })),
        {
          shiftName,
          roleId: roleByName["Flight Test Operator"].id,
          startMin: timing.startMin,
          endMin: timing.endMin,
          headcount: 1,
          targetHeadcount: 5,
          assignmentType: "ADDITIONAL_COVERAGE",
          countsTowardFlightTestCrew: true,
          notes: "Additional Flight Test Coverage"
        }
      ])
    }
  ] as const;

  await Promise.all(
    templates.map((template) =>
      prisma.shiftTemplate.upsert({
        where: { name: template.name },
        update: {
          locationId: template.locationId,
          notes: template.notes,
          needs: {
            deleteMany: {},
            create: [...template.needs]
          }
        },
        create: {
          name: template.name,
          locationId: template.locationId,
          notes: template.notes,
          needs: {
            create: [...template.needs]
          }
        }
      })
    )
  );

  console.log("Seeded base Nest Z staffing configuration with no demo employees.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
