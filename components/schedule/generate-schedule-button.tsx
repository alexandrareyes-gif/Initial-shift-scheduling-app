"use client";

import { useRouter } from "next/navigation";
import { buildShiftSlotStorageKey } from "@/lib/shift-slot-plan";

export function GenerateScheduleButton({
  weekStart
}: {
  weekStart: string;
}) {
  const router = useRouter();

  function handleGenerate() {
    const params = new URLSearchParams({
      scheduleWeek: weekStart,
      generated: "1"
    });

    if (typeof window !== "undefined") {
      const savedSlotPlan = window.localStorage.getItem(buildShiftSlotStorageKey(weekStart));
      if (savedSlotPlan) {
        params.set("slotPlan", savedSlotPlan);
      }
    }

    router.push(`/schedule?${params.toString()}`);
  }

  return (
    <button
      className="rounded-2xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
      onClick={handleGenerate}
      type="button"
    >
      Generate Schedule
    </button>
  );
}
