export const DEFAULT_SHIFT_EXTRA_ROLES = {
  Day: ["Flight Test Operator", "EV3 Service Engineer"],
  Night: ["Flight Test Operator"],
  Sunrise: ["Flight Test Operator"]
} as const;

export type ShiftSlotSelections = Record<string, string[]>;

export function buildShiftSlotStorageKey(weekStart: string) {
  return `shift-slot-plan:${weekStart}`;
}

export function serializeShiftSlotSelections(selections: ShiftSlotSelections) {
  return JSON.stringify(selections);
}

export function parseShiftSlotSelections(value: string | null | undefined): ShiftSlotSelections {
  if (!value) {
    return {};
  }

  try {
    const parsed = JSON.parse(value) as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(parsed).map(([shiftId, roles]) => [
        shiftId,
        Array.isArray(roles) ? roles.map((role) => String(role)).filter(Boolean) : []
      ])
    );
  } catch {
    return {};
  }
}
