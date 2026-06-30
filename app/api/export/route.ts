import { NextResponse } from "next/server";
import { getAppData } from "@/lib/data";
import { toCsvContent } from "@/lib/scheduling";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const scheduleWeek = searchParams.get("scheduleWeek") ?? searchParams.get("weekStart") ?? undefined;
  const type = searchParams.get("type") ?? "schedule";
  const data = await getAppData({ scheduleWeek });

  const rows =
    type === "open-roles" ? data.openRolesCsvRows : type === "employees" ? data.employeeCsvRows : data.scheduleCsvRows;

  const filename =
    type === "open-roles"
      ? `open-roles-${data.weekStart.toISOString().slice(0, 10)}.csv`
      : type === "employees"
        ? `employee-roster-${data.weekStart.toISOString().slice(0, 10)}.csv`
        : `nest-z-schedule-${data.weekStart.toISOString().slice(0, 10)}.csv`;

  return new NextResponse(toCsvContent(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`
    }
  });
}
