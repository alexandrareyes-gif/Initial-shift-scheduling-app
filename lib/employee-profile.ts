const EMPLOYEE_META_PREFIX = "__EMPLOYEE_META__";

type EmployeeMeta = {
  certificates?: string[];
  preferredRole?: string;
  preferredRotation?: string;
  assignedRotation?: string;
  preferredWeekend?: string;
  assignedWeekend?: string;
};

export function parseEmployeeProfile(notes: string | null | undefined) {
  const raw = notes?.trim() ?? "";

  if (!raw.startsWith(EMPLOYEE_META_PREFIX)) {
    return {
      notesText: raw,
      certificates: [] as string[]
    };
  }

  const newlineIndex = raw.indexOf("\n");
  const metadataLine = newlineIndex === -1 ? raw : raw.slice(0, newlineIndex);
  const notesText = newlineIndex === -1 ? "" : raw.slice(newlineIndex + 1).trim();

  try {
    const metadata = JSON.parse(metadataLine.slice(EMPLOYEE_META_PREFIX.length)) as EmployeeMeta;
    return {
      notesText,
      certificates: Array.isArray(metadata.certificates) ? metadata.certificates.filter(Boolean) : [],
      preferredRole: typeof metadata.preferredRole === "string" ? metadata.preferredRole : "",
      preferredRotation: typeof metadata.preferredRotation === "string" ? metadata.preferredRotation : "NONE",
      assignedRotation: typeof metadata.assignedRotation === "string" ? metadata.assignedRotation : "NONE",
      preferredWeekend: typeof metadata.preferredWeekend === "string" ? metadata.preferredWeekend : "NONE",
      assignedWeekend: typeof metadata.assignedWeekend === "string" ? metadata.assignedWeekend : "NONE"
    };
  } catch {
    return {
      notesText: raw,
      certificates: [] as string[],
      preferredRole: "",
      preferredRotation: "NONE",
      assignedRotation: "NONE",
      preferredWeekend: "NONE",
      assignedWeekend: "NONE"
    };
  }
}

export function serializeEmployeeProfile(input: {
  notesText: string;
  certificatesText: string;
  preferredRole?: string;
  preferredRotation?: string;
  assignedRotation?: string;
  preferredWeekend?: string;
  assignedWeekend?: string;
}) {
  const certificates = input.certificatesText
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const notesText = input.notesText.trim();
  const preferredRole = String(input.preferredRole ?? "").trim();
  const preferredRotation = String(input.preferredRotation ?? "NONE").trim() || "NONE";
  const assignedRotation = String(input.assignedRotation ?? "NONE").trim() || "NONE";
  const preferredWeekend = String(input.preferredWeekend ?? "NONE").trim() || "NONE";
  const assignedWeekend = String(input.assignedWeekend ?? "NONE").trim() || "NONE";

  if (
    certificates.length === 0 &&
    !preferredRole &&
    preferredRotation === "NONE" &&
    assignedRotation === "NONE" &&
    preferredWeekend === "NONE" &&
    assignedWeekend === "NONE"
  ) {
    return notesText || null;
  }

  const metadataLine = `${EMPLOYEE_META_PREFIX}${JSON.stringify({
    certificates,
    preferredRole,
    preferredRotation,
    assignedRotation,
    preferredWeekend,
    assignedWeekend
  })}`;
  return notesText ? `${metadataLine}\n${notesText}` : metadataLine;
}
