import { AppShell } from "@/components/layout/app-shell";

export default function AvailabilityPage() {
  return (
    <AppShell
      description="This page is the clean starting point for rebuilding weekly availability and time-off management."
      title="Availability / Time Off"
    >
      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-[28px] border bg-card/90 p-6 shadow-panel">
          <h2 className="text-xl font-semibold">What this page will manage</h2>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li className="rounded-2xl border bg-background/80 px-4 py-3">Weekly availability windows by employee</li>
            <li className="rounded-2xl border bg-background/80 px-4 py-3">Time-off blocks that should block scheduling</li>
            <li className="rounded-2xl border bg-background/80 px-4 py-3">Clear visibility into who can work each Nest Z shift</li>
          </ul>
        </section>

        <section className="rounded-[28px] border bg-card/90 p-6 shadow-panel">
          <h2 className="text-xl font-semibold">Reset status</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            The old availability UI has been intentionally removed from the active surface so this flow can be rebuilt
            cleanly alongside the new schedule and employee experience.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
