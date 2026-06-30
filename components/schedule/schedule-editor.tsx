"use client";

import { addDays, format, parseISO } from "date-fns";
import { useMemo, useState } from "react";

type EmployeeOption = {
  id: string;
  name: string;
  qualifiedRoles: string[];
};

type Assignment = {
  employeeName: string;
  role: string;
  kind: "required" | "optional";
};

type Shift = {
  id: string;
  name: string;
  time: string;
  assignments: Assignment[];
  openRequiredRoles: string[];
  openRequiredRoleReasons: Record<string, string>;
  optionalUnfilledRoles: string[];
  fixedVisualBlock: string[];
};

type DaySchedule = {
  id: string;
  day: string;
  dateLabel: string;
  shifts: Shift[];
};

const editableRoles = [
  "Flight Test Lead",
  "Controller",
  "EV3 Fleet Manager",
  "Visual Observer",
  "Flight Test Operator",
  "EV3 Service Engineer",
  "Nest Support"
];

function csvEscape(value: string) {
  if (/[",\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

function downloadCsv(filename: string, rows: string[][]) {
  const content = rows.map((row) => row.map((cell) => csvEscape(cell)).join(",")).join("\n");
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function rowsToCsv(rows: string[][]) {
  return rows.map((row) => row.map((cell) => csvEscape(cell)).join(",")).join("\n");
}

function getShiftWindow(dayId: string, shiftName: string) {
  const date = parseISO(dayId);
  const endDate = new Date(date);
  let startTime = "";
  let endTime = "";

  if (shiftName === "Day") {
    startTime = "7:30 AM";
    endTime = "4:00 PM";
  } else if (shiftName === "Night") {
    startTime = "3:30 PM";
    endTime = "12:00 AM";
    endDate.setDate(endDate.getDate() + 1);
  } else {
    startTime = "11:30 PM";
    endTime = "8:00 AM";
    endDate.setDate(endDate.getDate() + 1);
  }

  return {
    startDate: format(date, "M/d/yyyy"),
    endDate: format(endDate, "M/d/yyyy"),
    startTime,
    endTime
  };
}

export function ScheduleEditor({
  days,
  employees
}: {
  days: DaySchedule[];
  employees: EmployeeOption[];
}) {
  const [schedule, setSchedule] = useState(days);
  const [editingShiftId, setEditingShiftId] = useState<string | null>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [editorMessage, setEditorMessage] = useState<string | null>(null);
  const [shiftFilter, setShiftFilter] = useState("ALL");
  const [employeeFilter, setEmployeeFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [exportPanel, setExportPanel] = useState<null | "spreadsheet" | "wheniwork">(null);
  const [copiedExport, setCopiedExport] = useState<null | "spreadsheet" | "wheniwork">(null);

  const employeeById = useMemo(() => new Map(employees.map((employee) => [employee.id, employee])), [employees]);
  const employeeFilterOptions = useMemo(() => {
    const names = new Set<string>();

    for (const employee of employees) {
      names.add(employee.name);
    }

    for (const day of schedule) {
      for (const shift of day.shifts) {
        for (const assignment of shift.assignments) {
          names.add(assignment.employeeName);
        }
        for (const employeeName of shift.fixedVisualBlock) {
          names.add(employeeName);
        }
      }
    }

    return Array.from(names).sort((left, right) => left.localeCompare(right));
  }, [employees, schedule]);

  const roleFilterOptions = useMemo(() => {
    const roles = new Set<string>(editableRoles);

    for (const day of schedule) {
      for (const shift of day.shifts) {
        for (const assignment of shift.assignments) {
          roles.add(assignment.role);
        }
        for (const role of shift.openRequiredRoles) {
          roles.add(role);
        }
        for (const role of shift.optionalUnfilledRoles) {
          roles.add(role);
        }
        if (shift.fixedVisualBlock.length > 0) {
          roles.add("Nest Support");
        }
      }
    }

    return Array.from(roles).sort((left, right) => left.localeCompare(right));
  }, [schedule]);

  const filteredDays = useMemo(() => {
    return schedule
      .map((day) => {
        const shifts = day.shifts.filter((shift) => {
          if (shiftFilter !== "ALL" && shift.name !== shiftFilter) {
            return false;
          }

          if (employeeFilter !== "ALL") {
            const hasEmployeeMatch =
              shift.assignments.some((assignment) => assignment.employeeName === employeeFilter) ||
              shift.fixedVisualBlock.includes(employeeFilter);

            if (!hasEmployeeMatch) {
              return false;
            }
          }

          if (roleFilter !== "ALL") {
            const hasRoleMatch =
              shift.assignments.some((assignment) => assignment.role === roleFilter) ||
              shift.openRequiredRoles.includes(roleFilter) ||
              shift.optionalUnfilledRoles.includes(roleFilter) ||
              (roleFilter === "Nest Support" && shift.fixedVisualBlock.length > 0);

            if (!hasRoleMatch) {
              return false;
            }
          }

          return true;
        });

        return {
          ...day,
          shifts
        };
      })
      .filter((day) => day.shifts.length > 0);
  }, [employeeFilter, roleFilter, schedule, shiftFilter]);

  function resetEditor() {
    setSelectedEmployeeId("");
    setSelectedRole("");
    setEditorMessage(null);
  }

  function openEditor(shiftId: string) {
    setEditingShiftId((current) => {
      const next = current === shiftId ? null : shiftId;
      if (next !== shiftId) {
        resetEditor();
      }
      return next;
    });
  }

  function removeAssignment(dayId: string, shiftId: string, employeeName: string, role: string) {
    setSchedule((current) =>
      current.map((day) =>
        day.id !== dayId
          ? day
          : {
              ...day,
              shifts: day.shifts.map((shift) =>
                shift.id !== shiftId
                  ? shift
                  : {
                      ...shift,
                      assignments: shift.assignments.filter(
                        (assignment) => !(assignment.employeeName === employeeName && assignment.role === role)
                      )
                    }
              )
            }
      )
    );
  }

  function addAssignment(dayId: string, shiftId: string) {
    const employee = employeeById.get(selectedEmployeeId);

    if (!employee || !selectedRole) {
      setEditorMessage("Choose an employee and role first.");
      return;
    }

    if (!employee.qualifiedRoles.includes(selectedRole)) {
      setEditorMessage(`${employee.name} is not listed as qualified for ${selectedRole}.`);
      return;
    }

    setSchedule((current) =>
      current.map((day) =>
        day.id !== dayId
          ? day
          : {
              ...day,
              shifts: day.shifts.map((shift) => {
                if (shift.id !== shiftId) {
                  return shift;
                }

                const alreadyAssigned = shift.assignments.some((assignment) => assignment.employeeName === employee.name);
                if (alreadyAssigned) {
                  return shift;
                }

                return {
                  ...shift,
                  assignments: [
                    ...shift.assignments,
                    {
                      employeeName: employee.name,
                      role: selectedRole,
                      kind: shift.openRequiredRoles.includes(selectedRole) ? "required" : "optional"
                    }
                  ],
                  openRequiredRoles: shift.openRequiredRoles.filter((role) => role !== selectedRole),
                  optionalUnfilledRoles: shift.optionalUnfilledRoles.filter((role) => role !== selectedRole)
                };
              })
            }
      )
    );

    resetEditor();
  }

  function buildSpreadsheetRows() {
    const rows: string[][] = [["Date", "Shift", "Start Time", "End Time", "Employee", "Role", "Type", "Status", "Notes"]];

    for (const day of schedule) {
      for (const shift of day.shifts) {
        const window = getShiftWindow(day.id, shift.name);

        for (const assignment of shift.assignments) {
          rows.push([
            window.startDate,
            shift.name,
            window.startTime,
            window.endTime,
            assignment.employeeName,
            assignment.role,
            assignment.kind === "required" ? "Required Role" : "Extra Role",
            "Assigned",
            ""
          ]);
        }

        for (const employeeName of shift.fixedVisualBlock) {
          rows.push([
            window.startDate,
            shift.name,
            window.startTime,
            window.endTime,
            employeeName,
            "Nest Support",
            "Fixed Support",
            "Assigned",
            "Fixed weekday Day Shift support"
          ]);
        }

        for (const role of shift.openRequiredRoles) {
          rows.push([
            window.startDate,
            shift.name,
            window.startTime,
            window.endTime,
            "OPEN ROLE",
            role,
            "Required Role",
            "Open",
            shift.openRequiredRoleReasons[role] || ""
          ]);
        }

        for (const role of shift.optionalUnfilledRoles) {
          rows.push([
            window.startDate,
            shift.name,
            window.startTime,
            window.endTime,
            "OPEN ROLE",
            role,
            "Extra Role",
            "Open",
            "Optional role not filled"
          ]);
        }
      }
    }

    return rows;
  }

  function buildWhenIWorkRows() {
    const rows: string[][] = [["Employee", "Position", "Start Date", "Start Time", "End Date", "End Time", "Location", "Notes"]];

    for (const day of schedule) {
      for (const shift of day.shifts) {
        const window = getShiftWindow(day.id, shift.name);

        for (const assignment of shift.assignments) {
          rows.push([
            assignment.employeeName,
            assignment.role,
            window.startDate,
            window.startTime,
            window.endDate,
            window.endTime,
            "Nest Z",
            ""
          ]);
        }

        for (const employeeName of shift.fixedVisualBlock) {
          rows.push([
            employeeName,
            "Nest Support",
            window.startDate,
            window.startTime,
            window.endDate,
            window.endTime,
            "Nest Z",
            "Fixed weekday Day Shift support"
          ]);
        }
      }
    }

    return rows;
  }

  const spreadsheetCsv = useMemo(() => rowsToCsv(buildSpreadsheetRows()), [schedule]);
  const whenIWorkCsv = useMemo(() => rowsToCsv(buildWhenIWorkRows()), [schedule]);

  async function copyExport(kind: "spreadsheet" | "wheniwork") {
    const content = kind === "spreadsheet" ? spreadsheetCsv : whenIWorkCsv;

    try {
      await navigator.clipboard.writeText(content);
      setCopiedExport(kind);
      window.setTimeout(() => {
        setCopiedExport((current) => (current === kind ? null : current));
      }, 2000);
    } catch {
      setCopiedExport(null);
    }
  }

  return (
    <div className="mt-5 space-y-4">
      <div className="rounded-[20px] border bg-background/80 p-3">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold text-foreground">Export</span>
            <span className="text-muted-foreground">Spreadsheet or When I Work</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition hover:bg-muted ${
                exportPanel === "spreadsheet" ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-background"
              }`}
              onClick={() => setExportPanel((current) => (current === "spreadsheet" ? null : "spreadsheet"))}
              type="button"
            >
              Spreadsheet CSV
            </button>
            <button
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition hover:bg-muted ${
                exportPanel === "wheniwork" ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-background"
              }`}
              onClick={() => setExportPanel((current) => (current === "wheniwork" ? null : "wheniwork"))}
              type="button"
            >
              When I Work
            </button>
          </div>
        </div>
      </div>

      {exportPanel ? (
        <div className="rounded-[20px] border bg-background/80 p-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-semibold text-foreground">
                {exportPanel === "spreadsheet" ? "Spreadsheet CSV" : "When I Work CSV"}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {exportPanel === "spreadsheet"
                  ? "Copy this CSV into Google Sheets or Excel."
                  : "Copy this CSV into a When I Work import file."}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className="rounded-full border bg-background px-3 py-1.5 text-xs font-medium transition hover:bg-muted"
                onClick={() => copyExport(exportPanel)}
                type="button"
              >
                {copiedExport === exportPanel ? "Copied" : "Copy CSV"}
              </button>
              <button
                className="rounded-full border bg-background px-3 py-1.5 text-xs font-medium transition hover:bg-muted"
                onClick={() =>
                  downloadCsv(
                    exportPanel === "spreadsheet" ? "weekly-schedule.csv" : "when-i-work-import.csv",
                    exportPanel === "spreadsheet" ? buildSpreadsheetRows() : buildWhenIWorkRows()
                  )
                }
                type="button"
              >
                Download CSV
              </button>
              <button
                className="rounded-full border bg-background px-3 py-1.5 text-xs font-medium transition hover:bg-muted"
                onClick={() => setExportPanel(null)}
                type="button"
              >
                Close
              </button>
            </div>
          </div>

          <textarea
            className="mt-3 min-h-[220px] w-full rounded-2xl border bg-card p-3 font-mono text-[11px] text-foreground"
            readOnly
            value={exportPanel === "spreadsheet" ? spreadsheetCsv : whenIWorkCsv}
          />
        </div>
      ) : null}

      <div className="rounded-[20px] border bg-background/80 p-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold text-foreground">Filters</span>
            <span className="text-muted-foreground">Shift, employee, role</span>
          </div>
          <button
            className="rounded-full border bg-background px-3 py-1.5 text-xs font-medium transition hover:bg-muted"
            onClick={() => {
              setShiftFilter("ALL");
              setEmployeeFilter("ALL");
              setRoleFilter("ALL");
            }}
            type="button"
          >
            Clear Filters
          </button>
        </div>

        <div className="mt-3 grid gap-2 md:grid-cols-3">
          <label className="grid gap-1 text-xs">
            <span className="font-medium text-muted-foreground">Shift</span>
            <select
              className="rounded-xl border bg-background px-3 py-2 text-sm text-foreground"
              onChange={(event) => setShiftFilter(event.target.value)}
              value={shiftFilter}
            >
              <option value="ALL">All shifts</option>
              <option value="Day">Day</option>
              <option value="Night">Night</option>
              <option value="Sunrise">Sunrise</option>
            </select>
          </label>

          <label className="grid gap-1 text-xs">
            <span className="font-medium text-muted-foreground">Employee</span>
            <select
              className="rounded-xl border bg-background px-3 py-2 text-sm text-foreground"
              onChange={(event) => setEmployeeFilter(event.target.value)}
              value={employeeFilter}
            >
              <option value="ALL">All employees</option>
              {employeeFilterOptions.map((employeeName) => (
                <option key={employeeName} value={employeeName}>
                  {employeeName}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 text-xs">
            <span className="font-medium text-muted-foreground">Role</span>
            <select
              className="rounded-xl border bg-background px-3 py-2 text-sm text-foreground"
              onChange={(event) => setRoleFilter(event.target.value)}
              value={roleFilter}
            >
              <option value="ALL">All roles</option>
              {roleFilterOptions.map((roleName) => (
                <option key={roleName} value={roleName}>
                  {roleName}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {filteredDays.length === 0 ? (
        <div className="rounded-[24px] border border-dashed bg-background/70 px-6 py-10 text-center">
          <h3 className="text-lg font-semibold">No shifts match these filters</h3>
          <p className="mt-2 text-sm text-muted-foreground">Try clearing one of the filters to see more of the weekly calendar.</p>
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-7">
      {filteredDays.map((day) => (
        <div key={day.id} className="min-h-[260px] rounded-[24px] border bg-background/80 p-4">
          <div className="border-b pb-3">
            <div className="text-xs font-semibold uppercase tracking-[0.24em] text-primary">{day.day}</div>
            <div className="mt-1 text-sm font-medium text-foreground">{day.dateLabel}</div>
          </div>

          <div className="mt-4 space-y-3">
            {day.shifts.map((shift) => {
              const currentEmployee = selectedEmployeeId ? employeeById.get(selectedEmployeeId) ?? null : null;

              return (
                <div key={shift.id} className="rounded-2xl border bg-card px-3 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold">{shift.name}</div>
                      <div className="mt-1 text-xs text-muted-foreground">{shift.time}</div>
                    </div>
                    <button
                      className="rounded-xl border bg-background px-2 py-1 text-[11px] font-medium transition hover:bg-muted"
                      onClick={() => openEditor(shift.id)}
                      type="button"
                    >
                      {editingShiftId === shift.id ? "Close" : "Edit Shift"}
                    </button>
                  </div>

                  <div className="mt-3 space-y-2 text-xs text-muted-foreground">
                    {shift.assignments.map((assignment) => (
                      <div
                        key={`${shift.id}-${assignment.role}-${assignment.employeeName}`}
                        className="rounded-xl border bg-background/70 px-2 py-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-medium text-foreground">{assignment.role}</div>
                            <div>{assignment.employeeName}</div>
                          </div>
                          <button
                            className="rounded-lg border px-2 py-1 text-[11px] transition hover:bg-muted"
                            onClick={() => removeAssignment(day.id, shift.id, assignment.employeeName, assignment.role)}
                            type="button"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}

                    {shift.fixedVisualBlock.length > 0 ? (
                      <div className="rounded-xl border border-dashed bg-background/70 px-2 py-2">
                        <div className="font-medium text-foreground">Nest Support</div>
                        <div className="mt-1">{shift.fixedVisualBlock.join(", ")}</div>
                      </div>
                    ) : null}

                    {shift.openRequiredRoles.map((role) => (
                      <div key={`${shift.id}-open-${role}`} className="rounded-xl border border-amber-300 bg-amber-50 px-2 py-2 text-amber-900">
                        <div>OPEN ROLE - {role}</div>
                        {shift.openRequiredRoleReasons[role] ? (
                          <div className="mt-1 text-[11px] text-amber-800">{shift.openRequiredRoleReasons[role]}</div>
                        ) : null}
                      </div>
                    ))}

                    {shift.optionalUnfilledRoles.length > 0 ? (
                      <div className="rounded-xl border border-dashed bg-background/70 px-2 py-2">
                        <div className="font-medium text-foreground">Optional roles not filled</div>
                        <div className="mt-1">{shift.optionalUnfilledRoles.join(", ")}</div>
                      </div>
                    ) : null}
                  </div>

                  {editingShiftId === shift.id ? (
                    <div className="mt-3 rounded-2xl border bg-background/70 p-3">
                      <div className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Manual edit</div>
                      <div className="mt-3 grid gap-3">
                        <label className="grid gap-1 text-xs">
                          <span className="font-medium text-foreground">Employee</span>
                          <select
                            className="rounded-xl border bg-background px-3 py-2 text-sm text-foreground"
                            onChange={(event) => {
                              setSelectedEmployeeId(event.target.value);
                              setEditorMessage(null);
                            }}
                            value={selectedEmployeeId}
                          >
                            <option value="">Select employee</option>
                            {employees.map((employee) => (
                              <option key={employee.id} value={employee.id}>
                                {employee.name}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="grid gap-1 text-xs">
                          <span className="font-medium text-foreground">Role</span>
                          <select
                            className="rounded-xl border bg-background px-3 py-2 text-sm text-foreground"
                            onChange={(event) => {
                              setSelectedRole(event.target.value);
                              setEditorMessage(null);
                            }}
                            value={selectedRole}
                          >
                            <option value="">Select role</option>
                            {editableRoles.map((role) => (
                              <option key={role} value={role}>
                                {role}
                              </option>
                            ))}
                          </select>
                        </label>

                        {currentEmployee ? (
                          <div className="rounded-xl border bg-card px-3 py-2 text-xs text-muted-foreground">
                            Qualified roles: {currentEmployee.qualifiedRoles.join(", ") || "None"}
                          </div>
                        ) : null}

                        {editorMessage ? <p className="text-xs text-amber-700">{editorMessage}</p> : null}

                        <div className="flex gap-2">
                          <button
                            className="rounded-xl bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition hover:bg-primary/90"
                            onClick={() => addAssignment(day.id, shift.id)}
                            type="button"
                          >
                            Add Assignment
                          </button>
                          <button
                            className="rounded-xl border px-3 py-2 text-xs font-medium transition hover:bg-muted"
                            onClick={() => {
                              setEditingShiftId(null);
                              resetEditor();
                            }}
                            type="button"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      </div>
    </div>
  );
}
