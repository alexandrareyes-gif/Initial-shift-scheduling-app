"use client";

import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { assignEmployeeToNeed, assignEmployeeToOpenRole } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type CandidateOption = {
  id: string;
  label: string;
  warnings: string[];
};

export function AssignmentSelector({
  weekStart,
  staffingNeedId,
  openRoleId,
  candidates
}: {
  weekStart: string;
  staffingNeedId?: string;
  openRoleId?: string;
  candidates: CandidateOption[];
}) {
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(candidates[0]?.id ?? "");
  const selected = useMemo(
    () => candidates.find((candidate) => candidate.id === selectedEmployeeId) ?? null,
    [candidates, selectedEmployeeId]
  );

  return (
    <form action={openRoleId ? assignEmployeeToOpenRole : assignEmployeeToNeed} className="space-y-3 rounded-2xl border bg-background/80 p-3">
      <input name="weekStart" type="hidden" value={weekStart} />
      {staffingNeedId ? <input name="staffingNeedId" type="hidden" value={staffingNeedId} /> : null}
      {openRoleId ? <input name="openRoleId" type="hidden" value={openRoleId} /> : null}

      <div className="space-y-1">
        <label className="text-sm font-medium" htmlFor={`employee-${openRoleId ?? staffingNeedId}`}>
          Assign Employee
        </label>
        <Select
          id={`employee-${openRoleId ?? staffingNeedId}`}
          name="employeeId"
          onChange={(event) => setSelectedEmployeeId(event.target.value)}
          value={selectedEmployeeId}
        >
          {candidates.length === 0 ? <option value="">No qualified employee found</option> : null}
          {candidates.map((candidate) => (
            <option key={candidate.id} value={candidate.id}>
              {candidate.label}
            </option>
          ))}
        </Select>
      </div>

      {selected?.warnings.length ? (
        <div className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm text-warning-foreground">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4" />
            Override warning
          </div>
          <p className="mt-1">{selected.warnings.join(" ")}</p>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input className="h-4 w-4 rounded border-input" name="allowOverride" type="checkbox" />
            Continue with manager override
          </label>
          <Input name="overrideReason" placeholder="Why are you overriding this assignment?" />
        </div>
      ) : null}

      <Button className="w-full" disabled={!selectedEmployeeId} type="submit">
        Assign Employee
      </Button>
    </form>
  );
}
