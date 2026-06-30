import { AppShell } from "@/components/layout/app-shell";

const openItemTypes = [
  {
    title: "Open required roles",
    examples: "Flight Test Lead, Controller, EV3 Fleet Manager, and Visual Observer."
  },
  {
    title: "Open additional coverage",
    examples: "Additional Flight Test Coverage to complete the 4-person flight test crew target."
  }
];

export default function OpenRolesPage() {
  return (
    <AppShell
      description="This reset page keeps the open-role concepts visible while the detailed assignment workflow is rebuilt."
      title="Open Roles"
    >
      <div className="space-y-6">
        <section className="rounded-[28px] border bg-card/90 p-6 shadow-panel">
          <h2 className="text-xl font-semibold">What stays true</h2>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {openItemTypes.map((item) => (
              <div key={item.title} className="rounded-2xl border bg-background/80 p-4">
                <div className="font-medium">{item.title}</div>
                <p className="mt-2 text-sm text-muted-foreground">{item.examples}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[28px] border bg-card/90 p-6 shadow-panel">
          <h2 className="text-xl font-semibold">Reset note</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Open-role handling will be rebuilt from this simpler base without changing the underlying Nest Z staffing
            rules or the 5-person staffing model.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
