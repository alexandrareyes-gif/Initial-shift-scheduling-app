import { AppShell } from "@/components/layout/app-shell";

const approvedRoles = [
  "Flight Test Lead",
  "Flight Test Operator",
  "Controller",
  "EV3 Fleet Manager",
  "EV3 Service Engineer",
  "Visual Observer",
  "Nest Support"
];

const staffingRules = [
  "Flight test crew target: 4",
  "Visual Observer required: 1",
  "Total target headcount: 5",
  "Location: Nest Z only"
];

export default function SettingsPage() {
  return (
    <AppShell
      description="This page keeps the core Nest Z settings visible as a read-only baseline for the rebuild."
      title="Export / Settings"
    >
      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <section className="rounded-[28px] border bg-card/90 p-6 shadow-panel">
          <h2 className="text-xl font-semibold">Approved roles</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {approvedRoles.map((role) => (
              <div key={role} className="rounded-2xl border bg-background/80 px-4 py-3 text-sm text-muted-foreground">
                {role}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[28px] border bg-card/90 p-6 shadow-panel">
          <h2 className="text-xl font-semibold">Standard Nest Z staffing</h2>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            {staffingRules.map((rule) => (
              <li key={rule} className="rounded-2xl border bg-background/80 px-4 py-3">
                {rule}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}
