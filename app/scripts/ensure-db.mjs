// Creates and seeds the local SQLite database the first time the app runs,
// so `pnpm install && pnpm dev` works on a fresh clone. Use `pnpm db:reset`
// to wipe and re-seed the demo data.
import { existsSync } from "node:fs";
import { execSync } from "node:child_process";

const dbPath = new URL("../prisma/dev.db", import.meta.url);

if (!existsSync(dbPath)) {
  console.log("\n  Marlow · creating local database and demo data…\n");
  execSync("pnpm exec prisma db push --skip-generate", { stdio: "inherit" });
  execSync("pnpm exec tsx prisma/seed.ts", { stdio: "inherit" });
}
