"use client";

import { useMemo, useState } from "react";
import {
  addTimeOffBlock,
  bulkAssignEmployeeRoles,
  bulkSetLeadPreferences,
  createEmployee,
  deactivateEmployee,
  deleteTimeOffBlock,
  deleteEmployeePermanently,
  restoreEmployee,
  runInitialEmployeeSeed,
  updateEmployee
} from "@/lib/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useRouter } from "next/navigation";

type RoleOption = {
  id: string;
  name: string;
};

type EmployeeItem = {
  id: string;
  name: string;
  contact: string;
  isActive: boolean;
  maxWeeklyHours: number;
  preferredWeeklyHours: number;
  notes: string;
  certificatesText: string;
  certificateNames: string[];
  otherCertificatesText: string;
  preferredRole: string;
  preferredRotation: string;
  assignedRotation: string;
  preferredWeekend: string;
  assignedWeekend: string;
  qualifiedRoleIds: string[];
  qualifiedRoleNames: string[];
  leadPreferenceShiftTypes: string[];
  leadPreferenceSummary: string[];
  coreLeadPreference: string;
  isFlightTestLeadQualified: boolean;
  scheduledHoursThisWeek: number;
  scheduledThisWeek: boolean;
  outsideRotation: boolean;
  futureAssignedShifts: number;
  needsRoleAssignment: boolean;
  rotationShift: string | null;
  rotationId: string | null;
  timeOffBlocks: Array<{
    id: string;
    startsAt: string;
    endsAt: string;
    reason: string;
    approved: boolean;
  }>;
  recentRoleHistory: {
    flightTestLead: number;
    controller: number;
    ev3: number;
    flightTestOperator: number;
    visualObserver: number;
    nestSupport: number;
  };
};

type Notice = {
  type: "success" | "warning" | "error";
  message: string;
};

type EditorState = {
  mode: "add" | "edit";
  employeeId: string | null;
  name: string;
  contact: string;
  isActive: boolean;
  maxWeeklyHours: string;
  preferredWeeklyHours: string;
  notes: string;
  selectedCertificates: string[];
  otherCertificatesText: string;
  preferredRole: string;
  preferredRotation: string;
  assignedRotation: string;
  preferredWeekend: string;
  assignedWeekend: string;
  qualifiedRoleIds: string[];
  coreLeadPreference: string;
  rotationShiftType: string;
  rotationId: string | null;
};

const CORE_LEAD_OPTIONS = [
  { value: "NONE", label: "Not a Core Lead" },
  { value: "DAY", label: "Core Lead for Day Shift" },
  { value: "NIGHT", label: "Core Lead for Night Shift" }
] as const;

const MAIN_CERTIFICATE_OPTIONS = ["Part 107", "Medical Certificate"] as const;

const ROTATION_OPTIONS = [
  { value: "NONE", label: "No shift rotation set" },
  { value: "DAY", label: "Day rotation" },
  { value: "NIGHT", label: "Night rotation" },
  { value: "SUNRISE", label: "Sunrise rotation" }
] as const;

const WEEKEND_OPTIONS = [
  { value: "NONE", label: "No weekend set" },
  { value: "THU-FRI", label: "Thu-Fri" },
  { value: "FRI-SAT", label: "Fri-Sat" },
  { value: "SAT-SUN", label: "Sat-Sun" },
  { value: "SUN-MON", label: "Sun-Mon" },
  { value: "MON-TUE", label: "Mon-Tue" },
  { value: "TUE-WED", label: "Tue-Wed" },
  { value: "WED-THU", label: "Wed-Thu" }
] as const;

function emptyEditorState(): EditorState {
  return {
    mode: "add",
    employeeId: null,
    name: "",
    contact: "",
    isActive: true,
    maxWeeklyHours: "40",
    preferredWeeklyHours: "40",
    notes: "",
    selectedCertificates: [],
    otherCertificatesText: "",
    preferredRole: "",
    preferredRotation: "NONE",
    assignedRotation: "NONE",
    preferredWeekend: "NONE",
    assignedWeekend: "NONE",
    qualifiedRoleIds: [],
    coreLeadPreference: "NONE",
    rotationShiftType: "NONE",
    rotationId: null
  };
}

function classForNotice(type: Notice["type"]) {
  if (type === "success") {
    return "border-emerald-300 bg-emerald-50 text-emerald-900";
  }
  if (type === "warning") {
    return "border-amber-300 bg-amber-50 text-amber-900";
  }
  return "border-red-300 bg-red-50 text-red-900";
}

function summarizeRoles(roleNames: string[]) {
  if (roleNames.length === 0) {
    return [];
  }

  if (roleNames.length <= 3) {
    return roleNames;
  }

  return [...roleNames.slice(0, 3), `+${roleNames.length - 3} more`];
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

export function EmployeesManager({
  employees,
  fixedWeeklyHours,
  roles,
  summary
}: {
  employees: EmployeeItem[];
  fixedWeeklyHours: number;
  roles: RoleOption[];
  summary: {
    total: number;
    active: number;
    inactive: number;
    needsRole: number;
    flightTestLead: number;
    controller: number;
    ev3: number;
    visualObserver: number;
  };
}) {
  const router = useRouter();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");
  const [roleFilter, setRoleFilter] = useState("");
  const [rotationFilter, setRotationFilter] = useState("");
  const [leadFilter, setLeadFilter] = useState("");
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [isSavingEmployee, setIsSavingEmployee] = useState(false);
  const [employeeSaveError, setEmployeeSaveError] = useState("");
  const [isRunningSeed, setIsRunningSeed] = useState(false);
  const [bulkRoleOpen, setBulkRoleOpen] = useState(false);
  const [bulkLeadOpen, setBulkLeadOpen] = useState(false);
  const [bulkRoleIds, setBulkRoleIds] = useState<string[]>([]);
  const [bulkRoleMode, setBulkRoleMode] = useState("add");
  const [bulkLeadShiftTypes, setBulkLeadShiftTypes] = useState<string[]>([]);
  const [bulkLeadMode, setBulkLeadMode] = useState("add");
  const [isSavingBulkRoles, setIsSavingBulkRoles] = useState(false);
  const [isSavingBulkLead, setIsSavingBulkLead] = useState(false);

  const flightTestLeadRoleId = useMemo(
    () => roles.find((role) => role.name === "Flight Test Lead")?.id ?? "",
    [roles]
  );

  const filteredEmployees = useMemo(
    () =>
      employees
        .filter((employee) => {
          if (search) {
            const haystack = `${employee.name} ${employee.contact}`.toLowerCase();
            if (!haystack.includes(search.trim().toLowerCase())) {
              return false;
            }
          }

          if (statusFilter === "active" && !employee.isActive) {
            return false;
          }
          if (statusFilter === "inactive" && employee.isActive) {
            return false;
          }
          if (statusFilter === "needs-role" && !employee.needsRoleAssignment) {
            return false;
          }

          if (roleFilter && !employee.qualifiedRoleIds.includes(roleFilter)) {
            return false;
          }

          if (rotationFilter === "NONE" && employee.rotationShift !== null) {
            return false;
          }
          if (rotationFilter && rotationFilter !== "NONE" && employee.rotationShift !== rotationFilter) {
            return false;
          }

          if (leadFilter === "QUALIFIED" && !employee.isFlightTestLeadQualified) {
            return false;
          }
          if (leadFilter && leadFilter !== "QUALIFIED" && !employee.leadPreferenceShiftTypes.includes(leadFilter)) {
            return false;
          }

          return true;
        })
        .sort((left, right) => {
          if (left.isActive !== right.isActive) {
            return left.isActive ? -1 : 1;
          }
          if (left.needsRoleAssignment !== right.needsRoleAssignment) {
            return left.needsRoleAssignment ? -1 : 1;
          }
          return left.name.localeCompare(right.name);
        }),
    [employees, leadFilter, roleFilter, rotationFilter, search, statusFilter]
  );

  const selectedCount = selectedIds.length;
  const selectedEmployee = editor?.employeeId ? employees.find((employee) => employee.id === editor.employeeId) ?? null : null;

  function openAddEmployee() {
    setEmployeeSaveError("");
    setEditor(emptyEditorState());
  }

  function openEditEmployee(employee: EmployeeItem) {
    setEmployeeSaveError("");
    setEditor({
      mode: "edit",
      employeeId: employee.id,
      name: employee.name,
      contact: employee.contact,
      isActive: employee.isActive,
      maxWeeklyHours: String(employee.maxWeeklyHours),
      preferredWeeklyHours: String(employee.preferredWeeklyHours),
      notes: employee.notes,
      selectedCertificates: employee.certificateNames.filter((certificate) =>
        MAIN_CERTIFICATE_OPTIONS.includes(certificate as (typeof MAIN_CERTIFICATE_OPTIONS)[number])
      ),
      otherCertificatesText: employee.otherCertificatesText,
      preferredRole: employee.preferredRole,
      preferredRotation: employee.preferredRotation,
      assignedRotation: employee.assignedRotation,
      preferredWeekend: employee.preferredWeekend,
      assignedWeekend: employee.assignedWeekend,
      qualifiedRoleIds: [...employee.qualifiedRoleIds],
      coreLeadPreference: employee.coreLeadPreference,
      rotationShiftType: employee.rotationShift ?? "NONE",
      rotationId: employee.rotationId
    });
  }

  function closeEditor() {
    setEmployeeSaveError("");
    setEditor(null);
  }

  function toggleExpanded(employeeId: string) {
    setExpandedIds((current) =>
      current.includes(employeeId) ? current.filter((id) => id !== employeeId) : [...current, employeeId]
    );
  }

  function toggleSelected(employeeId: string) {
    setSelectedIds((current) =>
      current.includes(employeeId) ? current.filter((id) => id !== employeeId) : [...current, employeeId]
    );
  }

  function selectAllVisible() {
    setSelectedIds(filteredEmployees.map((employee) => employee.id));
  }

  function clearSelection() {
    setSelectedIds([]);
  }

  function toggleRoleSelection(roleId: string) {
    if (!editor) {
      return;
    }
    const nextRoleIds = editor.qualifiedRoleIds.includes(roleId)
      ? editor.qualifiedRoleIds.filter((item) => item !== roleId)
      : [...editor.qualifiedRoleIds, roleId];
    const nextCoreLeadPreference = nextRoleIds.includes(flightTestLeadRoleId) ? editor.coreLeadPreference : "NONE";
    setEditor({
      ...editor,
      qualifiedRoleIds: nextRoleIds,
      coreLeadPreference: nextCoreLeadPreference
    });
  }

  async function handleSeedInitialEmployees() {
    setNotice(null);
    setIsRunningSeed(true);
    try {
      await runInitialEmployeeSeed();
      setNotice({
        type: "success",
        message: "Initial employee seed completed successfully."
      });
      router.refresh();
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? error.message : "Unable to run the initial employee seed."
      });
    } finally {
      setIsRunningSeed(false);
    }
  }

  async function handleEmployeeSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor) {
      return;
    }

    setIsSavingEmployee(true);
    setEmployeeSaveError("");
    setNotice(null);

    try {
      const formData = new FormData();
      if (editor.employeeId) {
        formData.set("employeeId", editor.employeeId);
      }
      formData.set("name", editor.name);
      formData.set("contact", editor.contact);
      formData.set("maxWeeklyHours", editor.maxWeeklyHours);
      formData.set("preferredWeeklyHours", editor.preferredWeeklyHours);
      formData.set("notes", editor.notes);
      formData.set(
        "certificates",
        [...editor.selectedCertificates, ...editor.otherCertificatesText.split(",").map((item) => item.trim()).filter(Boolean)].join(", ")
      );
      formData.set("preferredRole", editor.preferredRole);
      formData.set("preferredRotation", editor.preferredRotation);
      formData.set("assignedRotation", editor.assignedRotation);
      formData.set("preferredWeekend", editor.preferredWeekend);
      formData.set("assignedWeekend", editor.assignedWeekend);
      formData.set("coreLeadPreference", editor.coreLeadPreference);
      formData.set("rotationShiftType", editor.rotationShiftType);
      if (editor.rotationId) {
        formData.set("rotationId", editor.rotationId);
      }
      if (editor.isActive) {
        formData.set("isActive", "on");
      }
      for (const roleId of editor.qualifiedRoleIds) {
        formData.append("qualifiedRoleIds", roleId);
      }

      if (editor.mode === "add") {
        await createEmployee(formData);
      } else {
        await updateEmployee(formData);
      }

      setNotice({
        type: "success",
        message: editor.mode === "add" ? "Employee added successfully." : "Employee saved successfully."
      });
      closeEditor();
      router.refresh();
    } catch (error) {
      setEmployeeSaveError(error instanceof Error ? error.message : "Unable to save employee changes.");
    } finally {
      setIsSavingEmployee(false);
    }
  }

  async function handleBulkRoleAssignment() {
    if (selectedCount === 0 || bulkRoleIds.length === 0) {
      return;
    }

    setNotice(null);
    setIsSavingBulkRoles(true);

    try {
      const formData = new FormData();
      for (const employeeId of selectedIds) {
        formData.append("employeeIds", employeeId);
      }
      for (const roleId of bulkRoleIds) {
        formData.append("bulkRoleIds", roleId);
      }
      formData.set("assignmentMode", bulkRoleMode);

      const result = await bulkAssignEmployeeRoles(formData);
      setNotice({
        type: "success",
        message: `${result.updated} employees updated with bulk role assignment.`
      });
      setSelectedIds([]);
      setBulkRoleIds([]);
      setBulkRoleMode("add");
      setBulkRoleOpen(false);
      router.refresh();
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? error.message : "Unable to bulk assign roles."
      });
    } finally {
      setIsSavingBulkRoles(false);
    }
  }

  async function handleBulkLeadPreferences() {
    if (selectedCount === 0 || bulkLeadShiftTypes.length === 0) {
      return;
    }

    setNotice(null);
    setIsSavingBulkLead(true);

    try {
      const formData = new FormData();
      for (const employeeId of selectedIds) {
        formData.append("employeeIds", employeeId);
      }
      for (const shiftType of bulkLeadShiftTypes) {
        formData.append("bulkLeadShiftTypes", shiftType);
      }
      formData.set("leadPreferenceMode", bulkLeadMode);

      const result = await bulkSetLeadPreferences(formData);
      setNotice({
        type: result.skipped > 0 ? "warning" : "success",
        message:
          result.skipped > 0
            ? `${result.updated} employees updated. Some selected employees were skipped because they are not qualified as Flight Test Lead.`
            : `${result.updated} employees updated with lead preferences.`
      });
      setSelectedIds([]);
      setBulkLeadShiftTypes([]);
      setBulkLeadMode("add");
      setBulkLeadOpen(false);
      router.refresh();
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? error.message : "Unable to bulk update lead preferences."
      });
    } finally {
      setIsSavingBulkLead(false);
    }
  }

  async function handleAddPto(employeeId: string, formData: FormData) {
    setNotice(null);

    try {
      const startsAt = String(formData.get("startsAt") ?? "").trim();
      const endsAt = String(formData.get("endsAt") ?? "").trim();
      const reason = String(formData.get("reason") ?? "").trim();

      if (!startsAt || !endsAt) {
        setNotice({
          type: "warning",
          message: "Add both a PTO start and end time."
        });
        return;
      }

      const payload = new FormData();
      payload.set("employeeId", employeeId);
      payload.set("startsAt", startsAt);
      payload.set("endsAt", endsAt);
      payload.set("reason", reason);
      payload.set("approved", "on");

      await addTimeOffBlock(payload);
      setNotice({
        type: "success",
        message: "PTO added successfully."
      });
      router.refresh();
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? error.message : "Unable to add PTO."
      });
    }
  }

  async function handleDeletePto(timeOffBlockId: string) {
    setNotice(null);

    try {
      const payload = new FormData();
      payload.set("timeOffBlockId", timeOffBlockId);
      await deleteTimeOffBlock(payload);
      setNotice({
        type: "success",
        message: "PTO removed successfully."
      });
      router.refresh();
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? error.message : "Unable to remove PTO."
      });
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-3 md:grid-cols-4 xl:grid-cols-8">
        {[
          ["Total employees", summary.total],
          ["Active employees", summary.active],
          ["Inactive employees", summary.inactive],
          ["Need role assignment", summary.needsRole],
          ["Qualified as Flight Test Lead", summary.flightTestLead],
          ["Qualified as Controller", summary.controller],
          ["Qualified as EV3 Fleet Manager", summary.ev3],
          ["Qualified as Visual Observer", summary.visualObserver]
        ].map(([label, value]) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-2xl">{value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <CardTitle>Employees</CardTitle>
            <CardDescription>Compact roster management for qualified roles, lead preferences, and employee status.</CardDescription>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={openAddEmployee} type="button" variant="outline">Add Employee</Button>
            <Button onClick={() => setExpandedIds(filteredEmployees.map((employee) => employee.id))} type="button" variant="outline">Expand All</Button>
            <Button onClick={() => setExpandedIds([])} type="button" variant="outline">Collapse All</Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {notice ? (
            <div className={`rounded-2xl border px-4 py-3 text-sm ${classForNotice(notice.type)}`}>{notice.message}</div>
          ) : null}

          {employees.length === 0 ? (
            <div className="rounded-[24px] border bg-background/80 p-6">
              <div className="text-xl font-semibold">No employees have been added yet.</div>
              <p className="mt-2 text-sm text-muted-foreground">
                Add employees manually or run the initial employee seed. Employees imported with no qualified roles will still be marked as Needs Role Assignment and remain not schedulable yet.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button onClick={openAddEmployee} type="button">Add Employee</Button>
                <Button disabled={isRunningSeed} onClick={handleSeedInitialEmployees} type="button" variant="outline">
                  {isRunningSeed ? "Running Initial Employee Seed..." : "Run Initial Employee Seed"}
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid gap-3 rounded-[24px] border bg-background/80 p-4 md:grid-cols-6">
                <label className="space-y-1 text-sm md:col-span-2">
                  <span className="font-medium">Search by name or email</span>
                  <Input onChange={(event) => setSearch(event.target.value)} placeholder="Search employees" value={search} />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Status</span>
                  <Select onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                    <option value="active">Active employees</option>
                    <option value="inactive">Inactive employees</option>
                    <option value="needs-role">Needs Role Assignment</option>
                    <option value="all">All employees</option>
                  </Select>
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Qualified role</span>
                  <Select onChange={(event) => setRoleFilter(event.target.value)} value={roleFilter}>
                    <option value="">All roles</option>
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </Select>
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Rotation shift</span>
                  <Select onChange={(event) => setRotationFilter(event.target.value)} value={rotationFilter}>
                    <option value="">All rotations</option>
                    <option value="DAY">Day</option>
                    <option value="NIGHT">Night</option>
                    <option value="SUNRISE">Sunrise</option>
                    <option value="NONE">No rotation set</option>
                  </Select>
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Lead preference</span>
                  <Select onChange={(event) => setLeadFilter(event.target.value)} value={leadFilter}>
                    <option value="">All employees</option>
                    <option value="QUALIFIED">Flight Test Lead qualified</option>
                    <option value="DAY">Preferred Day Lead</option>
                    <option value="NIGHT">Preferred Night Lead</option>
                    <option value="SUNRISE">Preferred Sunrise Lead</option>
                  </Select>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-background/80 px-4 py-3 text-sm">
                <div className="font-medium">{selectedCount} employees selected</div>
                <div className="flex flex-wrap gap-3">
                  <Button onClick={selectAllVisible} type="button" variant="outline">Select all visible</Button>
                  <Button onClick={clearSelection} type="button" variant="outline">Clear selection</Button>
                </div>
              </div>

              <div className="space-y-3">
                {filteredEmployees.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No employees match the current filters.</p>
                ) : (
                  filteredEmployees.map((employee) => {
                    const isExpanded = expandedIds.includes(employee.id);
                    const isSelected = selectedIds.includes(employee.id);
                    const roleSummary = summarizeRoles(employee.qualifiedRoleNames);
                    return (
                      <details key={employee.id} className="rounded-[24px] border bg-background/80 p-4 shadow-sm" open={isExpanded}>
                        <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start gap-3">
                            <input
                              checked={isSelected}
                              className="mt-1 h-4 w-4 rounded border-input"
                              onChange={() => toggleSelected(employee.id)}
                              type="checkbox"
                            />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                  <div className="truncate text-base font-semibold">{employee.name}</div>
                                  <span className="text-xs text-muted-foreground">{employee.contact || "No contact listed"}</span>
                                </div>
                                <div className="mt-2 flex flex-wrap gap-2">
                                  {employee.needsRoleAssignment ? (
                                    <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
                                      Needs Role Assignment
                                    </span>
                                  ) : (
                                    roleSummary.map((roleName) => (
                                      <span
                                        key={`${employee.id}-${roleName}`}
                                        className="rounded-full border bg-card px-2.5 py-1 text-xs text-muted-foreground"
                                      >
                                        {roleName}
                                      </span>
                                    ))
                                  )}
                                </div>
                                <div className="mt-2 flex flex-wrap gap-2">
                                  <Badge variant={employee.isActive ? "success" : "muted"}>
                                    {employee.isActive ? "Active" : "Inactive"}
                                  </Badge>
                                  <Badge variant={employee.scheduledThisWeek ? "secondary" : "muted"}>
                                    {employee.scheduledThisWeek ? "Scheduled This Week" : "Not Scheduled This Week"}
                                  </Badge>
                                  {employee.timeOffBlocks.length > 0 ? (
                                    <Badge variant="outline">{`PTO: ${employee.timeOffBlocks.length}`}</Badge>
                                  ) : null}
                                  <Badge variant="outline">{employee.rotationShift ?? "No Rotation"}</Badge>
                                  {employee.outsideRotation ? <Badge variant="warning">Outside Rotation</Badge> : null}
                                  {employee.coreLeadPreference !== "NONE" ? (
                                    <Badge variant="secondary">{`Core Lead: ${employee.coreLeadPreference === "DAY" ? "Day" : "Night"}`}</Badge>
                                  ) : employee.isFlightTestLeadQualified ? (
                                    <Badge variant="outline">Flight Test Lead qualified</Badge>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <Button onClick={() => openEditEmployee(employee)} size="sm" type="button" variant="outline">Edit</Button>
                            <Button onClick={() => toggleExpanded(employee.id)} size="sm" type="button" variant="ghost">
                              {isExpanded ? "Collapse" : "Expand"}
                            </Button>
                          </div>
                        </summary>
                        <div className="mt-4 space-y-4 rounded-2xl border bg-card p-4 text-sm">
                          <div className="grid gap-3 md:grid-cols-4">
                            <div className="rounded-xl border bg-background/70 p-3">
                              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Weekly Hours</div>
                              <div className="mt-1 font-medium text-foreground">
                                {employee.preferredWeeklyHours} preferred / {employee.maxWeeklyHours} max
                              </div>
                            </div>
                            <div className="rounded-xl border bg-background/70 p-3">
                              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Rotation</div>
                              <div className="mt-1 font-medium text-foreground">{employee.rotationShift ?? "No rotation set"}</div>
                            </div>
                            <div className="rounded-xl border bg-background/70 p-3">
                              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Future Shifts</div>
                              <div className="mt-1 font-medium text-foreground">{employee.futureAssignedShifts}</div>
                            </div>
                            <div className="rounded-xl border bg-background/70 p-3">
                              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Core Lead</div>
                              <div className="mt-1 font-medium text-foreground">
                                {employee.coreLeadPreference !== "NONE"
                                  ? employee.coreLeadPreference === "DAY"
                                    ? "Day Shift"
                                    : "Night Shift"
                                  : employee.isFlightTestLeadQualified
                                    ? "Not set"
                                    : "Not qualified"}
                              </div>
                            </div>
                          </div>

                          <div className="grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
                            <div className="rounded-xl border bg-background/70 p-3">
                              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Qualified Roles</div>
                              <div className="mt-2 flex flex-wrap gap-2">
                                {employee.needsRoleAssignment ? (
                                  <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
                                    Needs Role Assignment
                                  </span>
                                ) : (
                                  employee.qualifiedRoleNames.map((roleName) => (
                                    <span
                                      key={`${employee.id}-expanded-${roleName}`}
                                      className="rounded-full border bg-card px-2.5 py-1 text-xs text-muted-foreground"
                                    >
                                      {roleName}
                                    </span>
                                  ))
                                )}
                              </div>
                              {employee.needsRoleAssignment ? (
                                <p className="mt-2 text-xs text-muted-foreground">
                                  This employee will not be scheduled until at least one qualified role is added.
                                </p>
                              ) : null}
                            </div>

                            <div className="rounded-xl border bg-background/70 p-3">
                              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Recent Role History</div>
                              <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                                <div>Flight Test Lead: {employee.recentRoleHistory.flightTestLead}</div>
                                <div>Controller: {employee.recentRoleHistory.controller}</div>
                                <div>EV3 Fleet Manager: {employee.recentRoleHistory.ev3}</div>
                                <div>Flight Test Operator: {employee.recentRoleHistory.flightTestOperator}</div>
                                <div>Visual Observer: {employee.recentRoleHistory.visualObserver}</div>
                                <div>Nest Support: {employee.recentRoleHistory.nestSupport}</div>
                              </div>
                            </div>
                          </div>

                          <div className="grid gap-4 md:grid-cols-2">
                            <div className="rounded-xl border bg-background/70 p-3">
                              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Preferred Role</div>
                              <div className="mt-1 text-muted-foreground">{employee.preferredRole || "No preferred role set"}</div>
                            </div>
                            <div className="rounded-xl border bg-background/70 p-3">
                              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Preferred Weekend</div>
                              <div className="mt-1 text-muted-foreground">
                                {employee.preferredWeekend === "NONE" ? "No preferred weekend set" : employee.preferredWeekend}
                              </div>
                            </div>
                            <div className="rounded-xl border bg-background/70 p-3">
                              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Preferred Rotation</div>
                              <div className="mt-1 text-muted-foreground">
                                {employee.preferredRotation === "NONE" ? "No preferred rotation set" : employee.preferredRotation}
                              </div>
                            </div>
                            <div className="rounded-xl border bg-background/70 p-3">
                              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Assigned Rotation</div>
                              <div className="mt-1 text-muted-foreground">
                                {employee.assignedRotation === "NONE" ? "No assigned rotation set" : employee.assignedRotation}
                              </div>
                            </div>
                            <div className="rounded-xl border bg-background/70 p-3">
                              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Assigned Weekend</div>
                              <div className="mt-1 text-muted-foreground">
                                {employee.assignedWeekend === "NONE" ? "No assigned weekend set" : employee.assignedWeekend}
                              </div>
                            </div>
                            <div className="rounded-xl border bg-background/70 p-3">
                              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Email</div>
                              <div className="mt-1 text-muted-foreground">{employee.contact || "No contact listed"}</div>
                            </div>
                            <div className="rounded-xl border bg-background/70 p-3">
                              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Certificates</div>
                              <div className="mt-2 flex flex-wrap gap-2">
                                {employee.certificateNames.length > 0 ? (
                                  employee.certificateNames.map((certificate) => (
                                    <span
                                      key={`${employee.id}-certificate-${certificate}`}
                                      className="rounded-full border bg-card px-2.5 py-1 text-xs text-muted-foreground"
                                    >
                                      {certificate}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-muted-foreground">No certificates listed</span>
                                )}
                              </div>
                            </div>
                            <div className="rounded-xl border bg-background/70 p-3">
                              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Notes</div>
                              <div className="mt-1 text-muted-foreground">{employee.notes || "No notes"}</div>
                            </div>
                          </div>

                          <div className="rounded-xl border bg-background/70 p-3">
                            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">PTO / Time Off</div>
                                <div className="mt-2 space-y-2">
                                  {employee.timeOffBlocks.length > 0 ? (
                                    employee.timeOffBlocks
                                      .slice()
                                      .sort((left, right) => new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime())
                                      .map((block) => (
                                        <div
                                          key={block.id}
                                          className="flex flex-col gap-2 rounded-xl border bg-card px-3 py-2 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between"
                                        >
                                          <div>
                                            <div className="font-medium text-foreground">
                                              {formatDateTime(block.startsAt)} - {formatDateTime(block.endsAt)}
                                            </div>
                                            <div className="mt-1">{block.reason || "PTO"}</div>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <Badge variant={block.approved ? "success" : "muted"}>
                                              {block.approved ? "Approved" : "Pending"}
                                            </Badge>
                                            <Button onClick={() => handleDeletePto(block.id)} size="sm" type="button" variant="outline">
                                              Remove
                                            </Button>
                                          </div>
                                        </div>
                                      ))
                                  ) : (
                                    <div className="text-xs text-muted-foreground">No PTO blocks added yet.</div>
                                  )}
                                </div>
                              </div>

                              <form
                                className="grid min-w-[280px] gap-2 rounded-xl border bg-card p-3"
                                onSubmit={(event) => {
                                  event.preventDefault();
                                  void handleAddPto(employee.id, new FormData(event.currentTarget));
                                  event.currentTarget.reset();
                                }}
                              >
                                <div className="text-xs font-medium text-foreground">Add PTO</div>
                                <label className="grid gap-1 text-xs">
                                  <span>Start</span>
                                  <Input name="startsAt" required type="datetime-local" />
                                </label>
                                <label className="grid gap-1 text-xs">
                                  <span>End</span>
                                  <Input name="endsAt" required type="datetime-local" />
                                </label>
                                <label className="grid gap-1 text-xs">
                                  <span>Reason</span>
                                  <Input name="reason" placeholder="PTO, medical, travel..." />
                                </label>
                                <Button size="sm" type="submit">Add PTO</Button>
                              </form>
                            </div>
                          </div>
                        </div>
                      </details>
                    );
                  })
                )}
              </div>

              <div className="space-y-3">
                <details className="rounded-[24px] border bg-background/80 p-4" open={bulkRoleOpen}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4" onClick={(event) => {
                    event.preventDefault();
                    setBulkRoleOpen((current) => !current);
                  }}>
                    <div>
                      <div className="font-semibold">Bulk Role Assignment</div>
                      <div className="text-sm text-muted-foreground">Assign roles to multiple selected employees.</div>
                    </div>
                    <Button type="button" variant="ghost">{bulkRoleOpen ? "Collapse" : "Expand"}</Button>
                  </summary>
                  {bulkRoleOpen ? (
                    <div className="mt-4 space-y-4">
                      <div className="text-sm font-medium">{selectedCount} employees selected</div>
                      <div className="grid gap-2 rounded-2xl border bg-background/70 p-3">
                        {roles.map((role) => (
                          <label key={role.id} className="flex items-center gap-3 text-sm">
                            <input
                              checked={bulkRoleIds.includes(role.id)}
                              className="h-4 w-4 rounded border-input"
                              onChange={() =>
                                setBulkRoleIds((current) =>
                                  current.includes(role.id) ? current.filter((item) => item !== role.id) : [...current, role.id]
                                )
                              }
                              type="checkbox"
                            />
                            <span>{role.name}</span>
                          </label>
                        ))}
                      </div>
                      <label className="space-y-1 text-sm">
                        <span className="font-medium">Role update mode</span>
                        <Select onChange={(event) => setBulkRoleMode(event.target.value)} value={bulkRoleMode}>
                          <option value="add">Add to existing roles</option>
                          <option value="replace">Replace existing roles</option>
                        </Select>
                      </label>
                      <p className="text-sm text-muted-foreground">
                        {selectedCount === 0 ? "Select employees above to bulk assign roles." : "Selected employees will be updated when you apply this change."}
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <Button disabled={selectedCount === 0 || bulkRoleIds.length === 0 || isSavingBulkRoles} onClick={handleBulkRoleAssignment} type="button">
                          {isSavingBulkRoles ? "Applying..." : "Apply"}
                        </Button>
                        <Button onClick={() => setBulkRoleOpen(false)} type="button" variant="outline">Cancel</Button>
                      </div>
                    </div>
                  ) : null}
                </details>

                <details className="rounded-[24px] border bg-background/80 p-4" open={bulkLeadOpen}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4" onClick={(event) => {
                    event.preventDefault();
                    setBulkLeadOpen((current) => !current);
                  }}>
                    <div>
                      <div className="font-semibold">Bulk Set Core Lead</div>
                      <div className="text-sm text-muted-foreground">Set Day or Night core lead status for selected Flight Test Lead-qualified employees.</div>
                    </div>
                    <Button type="button" variant="ghost">{bulkLeadOpen ? "Collapse" : "Expand"}</Button>
                  </summary>
                  {bulkLeadOpen ? (
                    <div className="mt-4 space-y-4">
                      <div className="text-sm font-medium">{selectedCount} employees selected</div>
                      <div className="grid gap-2 rounded-2xl border bg-background/70 p-3">
                        {CORE_LEAD_OPTIONS.filter((option) => option.value !== "NONE").map((option) => (
                          <label key={option.value} className="flex items-center gap-3 text-sm">
                            <input
                              checked={bulkLeadShiftTypes.includes(option.value)}
                              className="h-4 w-4 rounded border-input"
                              onChange={() =>
                                setBulkLeadShiftTypes((current) =>
                                  current.includes(option.value) ? current.filter((item) => item !== option.value) : [...current, option.value]
                                )
                              }
                              type="checkbox"
                            />
                            <span>{option.label}</span>
                          </label>
                        ))}
                      </div>
                      <label className="space-y-1 text-sm">
                        <span className="font-medium">Core lead update mode</span>
                        <Select onChange={(event) => setBulkLeadMode(event.target.value)} value={bulkLeadMode}>
                          <option value="add">Add to existing core lead settings</option>
                          <option value="replace">Replace existing core lead settings</option>
                        </Select>
                      </label>
                      <p className="text-sm text-muted-foreground">
                        {selectedCount === 0 ? "Select employees above to bulk set core lead status." : "Employees without Flight Test Lead qualification will be skipped."}
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <Button disabled={selectedCount === 0 || bulkLeadShiftTypes.length === 0 || isSavingBulkLead} onClick={handleBulkLeadPreferences} type="button">
                          {isSavingBulkLead ? "Applying..." : "Apply"}
                        </Button>
                        <Button onClick={() => setBulkLeadOpen(false)} type="button" variant="outline">Cancel</Button>
                      </div>
                    </div>
                  ) : null}
                </details>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {editor ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30 px-4 py-6 backdrop-blur-sm">
          <div className="h-full w-full max-w-2xl overflow-y-auto rounded-[28px] border bg-card p-6 shadow-panel">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold">{editor.mode === "add" ? "Add Employee" : "Edit Employee"}</h2>
                <p className="text-sm text-muted-foreground">Save employee information, refresh the roster, and close this modal automatically after a successful save.</p>
              </div>
              <Button onClick={closeEditor} type="button" variant="outline">Close</Button>
            </div>

            <form className="space-y-5" onSubmit={handleEmployeeSave}>
              {employeeSaveError ? (
                <div className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">{employeeSaveError}</div>
              ) : null}

              <section className="space-y-3 rounded-2xl border bg-background/70 p-4">
                <div className="font-semibold">Basic Info</div>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="space-y-1 text-sm">
                    <span className="font-medium">Name</span>
                    <Input
                      onChange={(event) => setEditor({ ...editor, name: event.target.value })}
                      required
                      value={editor.name}
                    />
                  </label>
                  <label className="space-y-1 text-sm">
                    <span className="font-medium">Email</span>
                    <Input
                      onChange={(event) => setEditor({ ...editor, contact: event.target.value })}
                      placeholder="Email"
                      value={editor.contact}
                    />
                  </label>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="space-y-1 text-sm">
                    <span className="font-medium">Preferred weekly hours</span>
                    <Input
                      min="0"
                      onChange={(event) => setEditor({ ...editor, preferredWeeklyHours: event.target.value })}
                      type="number"
                      value={editor.preferredWeeklyHours}
                    />
                  </label>
                  <label className="space-y-1 text-sm">
                    <span className="font-medium">Max weekly hours</span>
                    <Input
                      min="0"
                      onChange={(event) => setEditor({ ...editor, maxWeeklyHours: event.target.value })}
                      type="number"
                      value={editor.maxWeeklyHours}
                    />
                  </label>
                </div>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Certificates</span>
                  <div className="grid gap-2 rounded-2xl border bg-background/70 p-3">
                    {MAIN_CERTIFICATE_OPTIONS.map((certificate) => (
                      <label key={certificate} className="flex items-center gap-3 text-sm">
                        <input
                          checked={editor.selectedCertificates.includes(certificate)}
                          className="h-4 w-4 rounded border-input"
                          onChange={() =>
                            setEditor({
                              ...editor,
                              selectedCertificates: editor.selectedCertificates.includes(certificate)
                                ? editor.selectedCertificates.filter((item) => item !== certificate)
                                : [...editor.selectedCertificates, certificate]
                            })
                          }
                          type="checkbox"
                        />
                        <span>{certificate}</span>
                      </label>
                    ))}
                  </div>
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Other certificates</span>
                  <Input
                    onChange={(event) => setEditor({ ...editor, otherCertificatesText: event.target.value })}
                    placeholder="Optional additional certificates"
                    value={editor.otherCertificatesText}
                  />
                </label>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="space-y-1 text-sm">
                    <span className="font-medium">Preferred role</span>
                    <Select
                      onChange={(event) => setEditor({ ...editor, preferredRole: event.target.value })}
                      value={editor.preferredRole}
                    >
                      <option value="">No preferred role</option>
                      {roles.map((role) => (
                        <option key={`preferred-role-${role.id}`} value={role.name}>
                          {role.name}
                        </option>
                      ))}
                    </Select>
                  </label>
                  <label className="space-y-1 text-sm">
                    <span className="font-medium">Preferred rotation</span>
                    <Select
                      onChange={(event) => setEditor({ ...editor, preferredRotation: event.target.value })}
                      value={editor.preferredRotation}
                    >
                      <option value="NONE">No preferred rotation</option>
                      <option value="DAY">Day</option>
                      <option value="NIGHT">Night</option>
                      <option value="SUNRISE">Sunrise</option>
                    </Select>
                  </label>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="space-y-1 text-sm">
                    <span className="font-medium">Assigned rotation</span>
                    <Select
                      onChange={(event) => setEditor({ ...editor, assignedRotation: event.target.value })}
                      value={editor.assignedRotation}
                    >
                      <option value="NONE">No assigned rotation</option>
                      <option value="DAY">Day</option>
                      <option value="NIGHT">Night</option>
                      <option value="SUNRISE">Sunrise</option>
                    </Select>
                  </label>
                  <label className="space-y-1 text-sm">
                    <span className="font-medium">Preferred weekend</span>
                    <Select
                      onChange={(event) => setEditor({ ...editor, preferredWeekend: event.target.value })}
                      value={editor.preferredWeekend}
                    >
                      {WEEKEND_OPTIONS.map((option) => (
                        <option key={`preferred-${option.value}`} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </label>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="space-y-1 text-sm">
                    <span className="font-medium">Assigned weekend</span>
                    <Select
                      onChange={(event) => setEditor({ ...editor, assignedWeekend: event.target.value })}
                      value={editor.assignedWeekend}
                    >
                      {WEEKEND_OPTIONS.map((option) => (
                        <option key={`assigned-${option.value}`} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </label>
                </div>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Notes</span>
                  <Textarea
                    onChange={(event) => setEditor({ ...editor, notes: event.target.value })}
                    placeholder="Can work as, lead preferences, or manager notes."
                    value={editor.notes}
                  />
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    checked={editor.isActive}
                    className="h-4 w-4 rounded border-input"
                    onChange={(event) => setEditor({ ...editor, isActive: event.target.checked })}
                    type="checkbox"
                  />
                  Active employee
                </label>
              </section>

              <section className="space-y-3 rounded-2xl border bg-background/70 p-4">
                <div className="font-semibold">Qualified Roles</div>
                <div className="grid gap-2">
                  {roles.map((role) => (
                    <label key={role.id} className="flex items-center gap-3 text-sm">
                      <input
                        checked={editor.qualifiedRoleIds.includes(role.id)}
                        className="h-4 w-4 rounded border-input"
                        onChange={() => toggleRoleSelection(role.id)}
                        type="checkbox"
                      />
                      <span>{role.name}</span>
                    </label>
                  ))}
                </div>
                {editor.qualifiedRoleIds.length === 0 ? (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    Needs Role Assignment — this employee will not be scheduled until at least one qualified role is added.
                  </div>
                ) : null}
              </section>

              <section className="space-y-3 rounded-2xl border bg-background/70 p-4">
                <div className="font-semibold">Shift Rotation</div>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Shift rotation</span>
                  <Select
                    onChange={(event) => setEditor({ ...editor, rotationShiftType: event.target.value })}
                    value={editor.rotationShiftType}
                  >
                    {ROTATION_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </label>
              </section>

              <section className="space-y-3 rounded-2xl border bg-background/70 p-4">
                <div className="font-semibold">Core Lead</div>
                <div className="text-sm text-muted-foreground">
                  {editor.qualifiedRoleIds.includes(flightTestLeadRoleId)
                    ? "Choose whether this employee is a core lead for Day Shift, Night Shift, or not at all."
                    : "Add Flight Test Lead to qualified roles before setting core lead status."}
                </div>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Core Lead setting</span>
                  <Select
                    disabled={!editor.qualifiedRoleIds.includes(flightTestLeadRoleId)}
                    onChange={(event) => setEditor({ ...editor, coreLeadPreference: event.target.value })}
                    value={editor.qualifiedRoleIds.includes(flightTestLeadRoleId) ? editor.coreLeadPreference : "NONE"}
                  >
                    {CORE_LEAD_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </label>
              </section>

              <section className="rounded-2xl border bg-background/70 p-4">
                <div className="font-semibold">Weekly Hours</div>
                <div className="mt-1 text-sm text-muted-foreground">Weekly hours: {fixedWeeklyHours}</div>
              </section>

              <div className="flex flex-wrap justify-end gap-3">
                <Button onClick={closeEditor} type="button" variant="outline">Cancel</Button>
                <Button disabled={isSavingEmployee} type="submit">
                  {isSavingEmployee ? "Saving..." : "Save"}
                </Button>
              </div>
            </form>

            {editor.mode === "edit" && editor.employeeId ? (
              <div className="mt-6 space-y-4 rounded-[24px] border border-warning/40 bg-warning/10 p-4">
                <div>
                  <div className="font-semibold text-warning-foreground">Deactivate Employee</div>
                  <p className="text-sm text-warning-foreground">
                    This keeps past shift history visible and removes the employee from future scheduling.
                  </p>
                </div>
                <form
                  action={async (formData) => {
                    await deactivateEmployee(formData);
                    setNotice({ type: "success", message: "Employee deactivated successfully." });
                    closeEditor();
                    router.refresh();
                  }}
                  className="space-y-3"
                >
                  <input name="employeeId" type="hidden" value={editor.employeeId} />
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="space-y-1 text-sm">
                      <span className="font-medium">Deactivation date</span>
                      <Input defaultValue={new Date().toISOString().slice(0, 10)} name="removalDate" type="date" />
                    </label>
                    <label className="space-y-1 text-sm">
                      <span className="font-medium">Reason</span>
                      <Input name="removalReason" placeholder="Optional reason" />
                    </label>
                  </div>
                  <label className="space-y-1 text-sm">
                    <span className="font-medium">Future shift handling</span>
                    <Select defaultValue="remove_future" name="futureHandling">
                      <option value="remove_future">Remove from future shifts and create open roles / open shifts</option>
                      <option value="keep_future">Keep future assignments but mark inactive</option>
                      <option value="cancel">Cancel and do nothing</option>
                    </Select>
                  </label>
                  {selectedEmployee?.isActive ? <Button type="submit" variant="danger">Deactivate Employee</Button> : null}
                </form>
                {!selectedEmployee?.isActive ? (
                  <div className="flex flex-wrap gap-3">
                    <form
                      action={async (formData) => {
                        await restoreEmployee(formData);
                        setNotice({ type: "success", message: "Employee restored successfully." });
                        closeEditor();
                        router.refresh();
                      }}
                    >
                      <input name="employeeId" type="hidden" value={editor.employeeId} />
                      <Button type="submit" variant="outline">Restore Employee</Button>
                    </form>
                    <form
                      action={async (formData) => {
                        await deleteEmployeePermanently(formData);
                        setNotice({ type: "success", message: "Employee deleted permanently." });
                        closeEditor();
                        router.refresh();
                      }}
                    >
                      <input name="employeeId" type="hidden" value={editor.employeeId} />
                      <Button type="submit" variant="danger">Delete Permanently</Button>
                    </form>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
