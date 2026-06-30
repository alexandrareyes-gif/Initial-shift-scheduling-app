"use client";

import { useEffect, useMemo, useState } from "react";
import { buildShiftSlotStorageKey, serializeShiftSlotSelections } from "@/lib/shift-slot-plan";

type ShiftSlotPlan = {
  id: string;
  name: "Day" | "Night" | "Sunrise";
  time: string;
  requiredRoles: string[];
  includesAdditionalCoverage: boolean;
  defaultExtras: string[];
  nestSupportAvailable: boolean;
};

type DaySlotPlan = {
  id: string;
  day: string;
  dateLabel: string;
  shifts: ShiftSlotPlan[];
};

const EXTRA_ROLE_OPTIONS = ["Flight Test Operator", "EV3 Service Engineer", "Nest Support"] as const;

type ExtraRoleName = (typeof EXTRA_ROLE_OPTIONS)[number];

export function WeeklySlotPlanner({
  days,
  weekStartKey
}: {
  days: DaySlotPlan[];
  weekStartKey: string;
}) {
  const [extraSelections, setExtraSelections] = useState<Record<string, ExtraRoleName[]>>(() =>
    Object.fromEntries(days.flatMap((day) => day.shifts.map((shift) => [shift.id, shift.defaultExtras])))
  );

  const totals = useMemo(() => {
    const shiftCount = days.reduce((total, day) => total + day.shifts.length, 0);
    const requiredRoleSlots = days.reduce(
      (total, day) => total + day.shifts.reduce((shiftTotal, shift) => shiftTotal + shift.requiredRoles.length, 0),
      0
    );
    const additionalCoverageSlots = days.reduce(
      (total, day) => total + day.shifts.filter((shift) => shift.includesAdditionalCoverage).length,
      0
    );
    const nestSupportWindows = days.reduce(
      (total, day) => total + day.shifts.filter((shift) => shift.nestSupportAvailable).length,
      0
    );

    return {
      shiftCount,
      requiredRoleSlots,
      additionalCoverageSlots,
      nestSupportWindows
    };
  }, [days]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(buildShiftSlotStorageKey(weekStartKey), serializeShiftSlotSelections(extraSelections));
  }, [extraSelections, weekStartKey]);

  function toggleExtraRole(shiftId: string, role: ExtraRoleName) {
    setExtraSelections((current) => {
      const currentRoles = current[shiftId] ?? [];
      const nextRoles = currentRoles.includes(role)
        ? currentRoles.filter((item) => item !== role)
        : [...currentRoles, role];

      return {
        ...current,
        [shiftId]: nextRoles
      };
    });
  }

  return (
    <div className="space-y-4">
      <section className="rounded-[24px] border bg-card/90 p-4 shadow-panel">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Weekly Shift Slot Planner</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every shift starts with the fixed required slots. Use the extra-role toggles to preview the common coverage
              you want available before building the schedule.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <div className="rounded-full border bg-background/80 px-3 py-1.5 text-muted-foreground">
              {totals.shiftCount} shifts
            </div>
            <div className="rounded-full border bg-background/80 px-3 py-1.5 text-muted-foreground">
              {totals.requiredRoleSlots} required role slots
            </div>
            <div className="rounded-full border bg-background/80 px-3 py-1.5 text-muted-foreground">
              {totals.additionalCoverageSlots} additional coverage slots
            </div>
            <div className="rounded-full border bg-background/80 px-3 py-1.5 text-muted-foreground">
              {totals.nestSupportWindows} Nest Support windows
            </div>
            <div className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-emerald-900">
              Saves into this week's generator rules
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-3 xl:grid-cols-7">
          {days.map((day) => (
            <div key={day.id} className="rounded-[20px] border bg-background/80 p-3">
              <div className="border-b pb-2">
                <div className="text-xs font-semibold uppercase tracking-[0.24em] text-primary">{day.day}</div>
                <div className="mt-1 text-sm font-medium text-foreground">{day.dateLabel}</div>
              </div>

              <div className="mt-3 space-y-2.5">
                {day.shifts.map((shift) => {
                  const selectedExtras = extraSelections[shift.id] ?? [];

                  return (
                    <div key={shift.id} className="rounded-[18px] border bg-card px-3 py-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold">{shift.name}</div>
                          <div className="mt-0.5 text-[11px] text-muted-foreground">{shift.time}</div>
                        </div>
                        <div className="text-[11px] text-muted-foreground">Nest Z</div>
                      </div>

                      <div className="mt-2">
                        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Required Slots</div>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
                          {shift.requiredRoles.map((role) => (
                            <div key={`${shift.id}-${role}`} className="rounded-full border bg-background/80 px-2.5 py-1">
                              {role}
                            </div>
                          ))}
                          {shift.includesAdditionalCoverage ? (
                            <div className="rounded-full border border-dashed bg-background/80 px-2.5 py-1">
                              Additional Flight Test Coverage
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <div className="mt-3">
                        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Extra Roles</div>
                        <div className="mt-2 space-y-1.5">
                          {EXTRA_ROLE_OPTIONS.map((role) => {
                            const disabled = role === "Nest Support" && !shift.nestSupportAvailable;

                            return (
                              <label key={`${shift.id}-${role}-extra`} className="flex items-center gap-2 text-xs text-muted-foreground">
                                <input
                                  checked={selectedExtras.includes(role)}
                                  className="h-4 w-4 rounded border-input"
                                  disabled={disabled}
                                  onChange={() => toggleExtraRole(shift.id, role)}
                                  type="checkbox"
                                />
                                <span>{role}</span>
                                {disabled ? (
                                  <span className="rounded-full border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] text-amber-900">
                                    Weekday day only
                                  </span>
                                ) : null}
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-3 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">Selected extras:</span>{" "}
                        <span>
                          {selectedExtras.length > 0 ? selectedExtras.join(", ") : "No extra roles selected for this shift."}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
      </section>
    </div>
  );
}
