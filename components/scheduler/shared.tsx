import { format } from "date-fns";
import { Download, WandSparkles } from "lucide-react";
import type { Role } from "@prisma/client";
import {
  autoScheduleCurrentWeek,
  clearSchedule,
  publishSchedule
} from "@/lib/actions";
import { nextBusinessWeek, previousBusinessWeek, scheduleWeekLabel, startOfBusinessWeek } from "@/lib/scheduling";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function minuteOptions(selected?: number) {
  return Array.from({ length: 24 * 4 }, (_, index) => {
    const value = index * 15;
    const hours = Math.floor(value / 60);
    const minutes = value % 60;
    const suffix = hours >= 12 ? "PM" : "AM";
    const displayHour = hours % 12 === 0 ? 12 : hours % 12;
    const label = `${displayHour}:${minutes.toString().padStart(2, "0")} ${suffix}`;
    return (
      <option key={value} selected={selected === value} value={value}>
        {label}
      </option>
    );
  });
}

export function dateInputValue(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export function dateTimeInputValue(date: Date) {
  return format(date, "yyyy-MM-dd'T'HH:mm");
}

export function RoleCheckboxList({ roles, selectedRoleIds = [], name = "qualifiedRoleIds" }: { roles: Role[]; selectedRoleIds?: string[]; name?: string }) {
  return (
    <div className="grid gap-2 rounded-2xl border bg-background/70 p-3">
      {roles.map((role) => (
        <label key={role.id} className="flex items-center gap-3 text-sm">
          <input className="h-4 w-4 rounded border-input" defaultChecked={selectedRoleIds.includes(role.id)} name={name} type="checkbox" value={role.id} />
          <span>{role.name}</span>
        </label>
      ))}
    </div>
  );
}

export function ScheduleWeekSelector({
  scheduleWeek
}: {
  scheduleWeek: Date;
}) {
  const weekStart = startOfBusinessWeek(scheduleWeek);
  const weekStartValue = dateInputValue(weekStart);
  const previousWeek = dateInputValue(previousBusinessWeek(weekStart));
  const nextWeek = dateInputValue(nextBusinessWeek(weekStart));
  const thisWeek = dateInputValue(startOfBusinessWeek());

  return (
    <div className="rounded-[24px] border bg-background/80 p-4">
      <div className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Schedule Week</div>
      <div className="mt-2 text-lg font-semibold">{scheduleWeekLabel(weekStart)}</div>
      <form className="mt-4 flex flex-wrap gap-3" method="get">
        <input name="scheduleWeek" type="hidden" value={previousWeek} />
        <Button type="submit" variant="outline">
          Previous Week
        </Button>
      </form>
      <div className="mt-3 flex flex-wrap gap-3">
        <form method="get">
          <input name="scheduleWeek" type="hidden" value={thisWeek} />
          <Button type="submit" variant="outline">
            This Week
          </Button>
        </form>
        <form method="get">
          <input name="scheduleWeek" type="hidden" value={nextWeek} />
          <Button type="submit" variant="outline">
            Next Week
          </Button>
        </form>
        <form className="flex flex-wrap items-end gap-3" method="get">
          <label className="space-y-1 text-sm">
            <span className="font-medium">Choose Date</span>
            <Input defaultValue={weekStartValue} name="scheduleWeek" type="date" />
          </label>
          <Button type="submit">Choose Date</Button>
        </form>
      </div>
    </div>
  );
}

export function WeekActionBar({ weekStart, label = "Selected Week" }: { weekStart: string; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="rounded-2xl border bg-background/80 px-4 py-3 text-sm font-medium">{label}</div>
      <form action={autoScheduleCurrentWeek}>
        <input name="weekStart" type="hidden" value={weekStart} />
        <Button type="submit">
          <WandSparkles className="mr-2 h-4 w-4" />
          Auto Schedule Selected Week
        </Button>
      </form>
      <form action={clearSchedule}>
        <input name="weekStart" type="hidden" value={weekStart} />
        <Button type="submit" variant="outline">
          Clear Selected Week
        </Button>
      </form>
      <form action={publishSchedule}>
        <input name="weekStart" type="hidden" value={weekStart} />
        <Button type="submit" variant="secondary">
          Publish Selected Week
        </Button>
      </form>
    </div>
  );
}

export function ScheduleFilters({
  weekStart,
  employees,
  roles,
  locations,
  selectedEmployeeId,
  selectedRoleId,
  selectedLocationId
}: {
  weekStart: string;
  employees: Array<{ id: string; name: string }>;
  roles: Role[];
  locations: Array<{ id: string; name: string }>;
  selectedEmployeeId?: string;
  selectedRoleId?: string;
  selectedLocationId?: string;
}) {
  return (
    <form className="grid gap-3 md:grid-cols-4" method="get">
      <Input name="scheduleWeek" type="hidden" value={weekStart} />
      <label className="space-y-1 text-sm">
        <span className="font-medium">Employee</span>
        <Select defaultValue={selectedEmployeeId ?? ""} name="employeeId">
          <option value="">All employees</option>
          {employees.map((employee) => (
            <option key={employee.id} value={employee.id}>
              {employee.name}
            </option>
          ))}
        </Select>
      </label>
      <label className="space-y-1 text-sm">
        <span className="font-medium">Role</span>
        <Select defaultValue={selectedRoleId ?? ""} name="roleId">
          <option value="">All roles</option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </Select>
      </label>
      <label className="space-y-1 text-sm">
        <span className="font-medium">Location</span>
        <Select defaultValue={selectedLocationId ?? ""} name="locationId">
          <option value="">All locations</option>
          {locations.map((location) => (
            <option key={location.id} value={location.id}>
              {location.name}
            </option>
          ))}
        </Select>
      </label>
      <div className="flex items-end">
        <Button type="submit" variant="outline">
          Filter
        </Button>
      </div>
    </form>
  );
}

export function ExportButtons({ weekStart }: { weekStart: string }) {
  return (
    <div className="flex flex-wrap gap-3">
      <Button asChild variant="outline">
        <a href={`/api/export?type=schedule&scheduleWeek=${encodeURIComponent(weekStart)}`}>
          <Download className="mr-2 h-4 w-4" />
          Export Selected Week
        </a>
      </Button>
      <Button asChild variant="outline">
        <a href={`/api/export?type=open-roles&scheduleWeek=${encodeURIComponent(weekStart)}`}>Export open roles as CSV</a>
      </Button>
      <Button asChild variant="outline">
        <a href={`/api/export?type=employees&scheduleWeek=${encodeURIComponent(weekStart)}`}>Export employee roster as CSV</a>
      </Button>
    </div>
  );
}
