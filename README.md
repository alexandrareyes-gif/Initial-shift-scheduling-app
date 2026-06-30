# Nest Z Flight Test Scheduling App

## Clean restart baseline

This project now keeps the existing Next.js, TypeScript, Tailwind, and Prisma setup, but the active product surface has been reset to a simpler baseline. The goal is to rebuild the Nest Z scheduling workflows cleanly instead of continuing to layer changes on top of the older UI.

## Rules preserved in the baseline

- Location remains `Nest Z` only
- Approved roles remain:
  - `Flight Test Lead`
  - `Flight Test Operator`
  - `Controller`
  - `EV3 Fleet Manager`
  - `Visual Observer`
  - `Nest Support`
- Standard shifts remain:
  - `Day Shift`: `7:30 AM` to `4:00 PM`
  - `Night Shift`: `3:30 PM` to `12:00 AM`
  - `Sunrise Shift`: `11:30 PM` to `8:00 AM` next day
- Staffing remains:
  - `4` flight test crew
  - `1` Visual Observer
  - `5` total people
- Weekly hours remain fixed at `40`
- Employees continue to use `qualified roles` only

## Active tabs

- Dashboard
- Weekly Schedule
- Employees
- Availability / Time Off
- Open Roles
- Shift Rotation
- Export / Settings

The legacy `/staffing-needs` route now redirects to `/weekly-schedule`.

## Local setup

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Database setup

If you want the local database initialized first:

```bash
npm run db:push
npm run db:seed
```

## Real employee roster

The real initial employee roster still lives in [scripts/seed-initial-employees.ts](/Users/alexandra.reyes/Documents/Playground/scripts/seed-initial-employees.ts).

Import it with:

```bash
npm run seed:initial-employees
```

## Tests

```bash
npm test
```

## Build

```bash
npm run build
```

## Key files for the reset

- [components/layout/app-shell.tsx](/Users/alexandra.reyes/Documents/Playground/components/layout/app-shell.tsx)
- [app/dashboard/page.tsx](/Users/alexandra.reyes/Documents/Playground/app/dashboard/page.tsx)
- [app/weekly-schedule/page.tsx](/Users/alexandra.reyes/Documents/Playground/app/weekly-schedule/page.tsx)
- [app/employees/page.tsx](/Users/alexandra.reyes/Documents/Playground/app/employees/page.tsx)
- [app/availability/page.tsx](/Users/alexandra.reyes/Documents/Playground/app/availability/page.tsx)
- [app/open-roles/page.tsx](/Users/alexandra.reyes/Documents/Playground/app/open-roles/page.tsx)
- [app/shift-rotation/page.tsx](/Users/alexandra.reyes/Documents/Playground/app/shift-rotation/page.tsx)
- [app/settings/page.tsx](/Users/alexandra.reyes/Documents/Playground/app/settings/page.tsx)
- [tests/scheduling.test.ts](/Users/alexandra.reyes/Documents/Playground/tests/scheduling.test.ts)
