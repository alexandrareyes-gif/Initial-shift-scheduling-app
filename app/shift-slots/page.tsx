import Link from "next/link";
import { addDays, addWeeks, format, isValid, parseISO, startOfWeek } from "date-fns";
import { AppShell } from "@/components/layout/app-shell";
import { WeeklySlotPlanner } from "@/components/shift-slots/weekly-slot-planner";
import { DEFAULT_SHIFT_EXTRA_ROLES } from "@/lib/shift-slot-plan";

const shiftTemplates = [
  { name: "Day", time: "7:30 AM - 4:00 PM" },
  { name: "Night", time: "3:30 PM - 12:00 AM" },
  { name: "Sunrise", time: "11:30 PM - 8:00 AM" }
] as const;

const requiredRoles = ["Flight Test Lead", "Controller", "EV3 Fleet Manager", "Visual Observer"] as const;

function getWeekStart(value?: string) {
  if (!value) {
    return startOfWeek(new Date(), { weekStartsOn: 1 });
  }

  const parsed = parseISO(value);
  return isValid(parsed) ? startOfWeek(parsed, { weekStartsOn: 1 }) : startOfWeek(new Date(), { weekStartsOn: 1 });
}

function buildShiftSlotsHref(weekStart: Date) {
  const params = new URLSearchParams({
    scheduleWeek: format(weekStart, "yyyy-MM-dd")
  });

  return `/shift-slots?${params.toString()}`;
}

function isWeekday(date: Date) {
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

export default async function ShiftSlotsPage({
  searchParams
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = (await searchParams) ?? {};
  const scheduleWeek = typeof params.scheduleWeek === "string" ? params.scheduleWeek : undefined;
  const weekStart = getWeekStart(scheduleWeek);
  const previousWeek = addWeeks(weekStart, -1);
  const nextWeek = addWeeks(weekStart, 1);
  const thisWeek = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekLabel = `${format(weekStart, "MMMM d")} - ${format(addDays(weekStart, 6), "MMMM d, yyyy")}`;

  const days = Array.from({ length: 7 }, (_, dayIndex) => {
    const date = addDays(weekStart, dayIndex);

    return {
      id: format(date, "yyyy-MM-dd"),
      day: format(date, "EEE"),
      dateLabel: format(date, "MMM d"),
      shifts: shiftTemplates.map((shift) => ({
        id: `${format(date, "yyyy-MM-dd")}-${shift.name}`,
        name: shift.name,
        time: shift.time,
        requiredRoles: [...requiredRoles],
        includesAdditionalCoverage: true,
        defaultExtras: [...DEFAULT_SHIFT_EXTRA_ROLES[shift.name]],
        nestSupportAvailable: shift.name === "Day" && isWeekday(date)
      }))
    };
  });

  return (
    <AppShell
      description="Use this page to plan the weekly shift slots before generating the schedule."
      title="Shift Slots"
    >
      <div className="space-y-4">
        <section className="rounded-[24px] border bg-card/90 p-4 shadow-panel">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Weekly Slot Setup</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Build the shift-slot plan for the selected week. Every Day, Night, and Sunrise shift starts with the same
                fixed required staffing, and you can preview the extra roles you want on top of that.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                className="rounded-2xl border bg-background px-4 py-2 text-sm font-medium transition hover:bg-muted"
                href={buildShiftSlotsHref(previousWeek)}
              >
                Previous Week
              </Link>
              <Link
                className="rounded-2xl border bg-background px-4 py-2 text-sm font-medium transition hover:bg-muted"
                href={buildShiftSlotsHref(thisWeek)}
              >
                This Week
              </Link>
              <Link
                className="rounded-2xl border bg-background px-4 py-2 text-sm font-medium transition hover:bg-muted"
                href={buildShiftSlotsHref(nextWeek)}
              >
                Next Week
              </Link>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <div className="rounded-full border bg-background/80 px-3 py-1.5 text-sm font-medium text-foreground">
              Schedule Week: {weekLabel}
            </div>
            <form className="flex flex-wrap items-center gap-3" method="get">
              <label className="text-sm font-medium text-muted-foreground" htmlFor="scheduleWeek">
                Select Week
              </label>
              <input
                className="rounded-2xl border bg-background px-4 py-2 text-sm text-foreground outline-none transition focus:border-primary"
                defaultValue={format(weekStart, "yyyy-MM-dd")}
                id="scheduleWeek"
                name="scheduleWeek"
                type="date"
              />
              <button
                className="rounded-2xl border bg-background px-4 py-2 text-sm font-medium transition hover:bg-muted"
                type="submit"
              >
                Go
              </button>
            </form>
          </div>
        </section>

        <WeeklySlotPlanner days={days} weekStartKey={format(weekStart, "yyyy-MM-dd")} />
      </div>
    </AppShell>
  );
}
