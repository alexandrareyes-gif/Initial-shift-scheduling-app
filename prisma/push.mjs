import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";

const cwd = process.cwd();
const schemaPath = path.join(cwd, "prisma", "schema.prisma");
const dbPath = path.join(cwd, "prisma", "dev.db");

mkdirSync(path.dirname(dbPath), { recursive: true });
if (existsSync(dbPath)) {
  rmSync(dbPath);
}

const sql = execFileSync("npx", ["prisma", "migrate", "diff", "--from-empty", "--to-schema-datamodel", schemaPath, "--script"], {
  cwd,
  encoding: "utf8"
});

execFileSync("sqlite3", [dbPath], {
  cwd,
  input: sql,
  stdio: ["pipe", "inherit", "inherit"]
});

execFileSync("npx", ["prisma", "generate"], {
  cwd,
  stdio: "inherit"
});

console.log(`SQLite schema synced at ${dbPath}`);
