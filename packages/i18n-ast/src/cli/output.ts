import { randomUUID } from "node:crypto";
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export function writeOutput(out: string, data: string) {
  mkdirSync(dirname(out), { recursive: true });
  const tmp = out + "." + randomUUID() + ".tmp";
  try {
    writeFileSync(tmp, data, { flag: "wx" });
    renameSync(tmp, out);
  } finally {
    rmSync(tmp, { force: true });
  }
}
