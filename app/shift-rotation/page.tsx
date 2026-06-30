import { AppShell } from "@/components/layout/app-shell";

const rotationRules = [
  "Employees rotate in 6-week blocks by default.",
  "Shift rotation still controls Day, Night, and Sunrise placement.",
  "Role assignment remains separate from shift rotation.",
  "Sunrise continues to alternate with the employee's post-Sunrise Day or Night preference."
];

export default function ShiftRotationPage() {
  return (
    <AppShell
      description="This page keeps the 6-week rotation model visible while the detailed rotation tooling is rebuilt."
      title="Shift Rotation"
    >
      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <section className="rounded-[28px] border bg-card/90 p-6 shadow-panel">
          <h2 className="text-xl font-semibold">Rotation rules preserved</h2>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            {rotationRules.map((rule) => (
              <li key={rule} className="rounded-2xl border bg-background/80 px-4 py-3">
                {rule}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-[28px] border bg-card/90 p-6 shadow-panel">
          <h2 className="text-xl font-semibold">Reset note</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            The old rotation controls have been removed from the active UI so the rotation workflow can be rebuilt more
            intentionally on top of the same core rules.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
