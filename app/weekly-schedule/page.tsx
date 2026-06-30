import { AppShell } from "@/components/layout/app-shell";

const shiftCards = [
  {
    name: "Day Shift",
    time: "7:30 AM to 4:00 PM",
    summary: "Use this shift for daytime flight test coverage at Nest Z."
  },
  {
    name: "Night Shift",
    time: "3:30 PM to 12:00 AM",
    summary: "Use this shift for evening launch support and control room staffing."
  },
  {
    name: "Sunrise Shift",
    time: "11:30 PM to 8:00 AM next day",
    summary: "Use this shift for overnight and early-morning flight test coverage."
  }
];

const staffingChecklist = [
  "1 Flight Test Lead",
  "1 Controller",
  "1 EV3 Fleet Manager",
  "1 Visual Observer",
  "1 Additional Flight Test Coverage slot"
];

export default function WeeklySchedulePage() {
  return (
    <AppShell
      description="This page is the clean starting point for rebuilding the Nest Z weekly scheduling workflow."
      title="Weekly Schedule"
    >
      <div className="space-y-6">
        <section className="rounded-[28px] border bg-card/90 p-6 shadow-panel">
          <h2 className="text-xl font-semibold">Standard shift structure</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Every Nest Z shift continues to follow the fixed 5-person staffing model. This reset page keeps that rule
            visible while we rebuild the scheduling workflow from a simpler base.
          </p>
          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            {shiftCards.map((shift) => (
              <div key={shift.name} className="rounded-2xl border bg-background/80 p-4">
                <div className="text-base font-semibold">{shift.name}</div>
                <div className="mt-1 text-sm text-primary">{shift.time}</div>
                <p className="mt-3 text-sm text-muted-foreground">{shift.summary}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[28px] border bg-card/90 p-6 shadow-panel">
            <h2 className="text-xl font-semibold">Fixed staffing pattern</h2>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              {staffingChecklist.map((item) => (
                <li key={item} className="rounded-2xl border bg-background/80 px-4 py-3">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[28px] border bg-card/90 p-6 shadow-panel">
            <h2 className="text-xl font-semibold">Reset notes</h2>
            <div className="mt-4 space-y-4 text-sm leading-6 text-muted-foreground">
              <p>The old scheduling UI has been cleared out so we can rebuild the weekly flow in smaller, safer steps.</p>
              <p>
                The selected-week concept, shift rotation rules, Nest Z-only location rule, approved roles, and the
                5-person staffing model remain part of the project baseline.
              </p>
              <p>The next iteration can layer in creation, assignment, and publishing on top of this simpler structure.</p>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
