import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { writeOutput } from "./output.ts";

export function installSkill() {
  const file = ".agents/skills/i18n-ast-setup/SKILL.md";
  const skill = readFileSync(
    new URL("../../skills/i18n-ast-setup/SKILL.md", import.meta.url),
    "utf8",
  );
  mkdirSync(dirname(file), { recursive: true });
  if (!existsSync(file)) writeFileSync(file, skill, { flag: "wx" });
  else {
    const installed = readFileSync(file, "utf8");
    if (installed !== skill) {
      const originalSkills = [
        "e77087eaebd2ff88e7c1e689c6c5c834c64014cc144da39472e5cf6f989972bb",
        "5b49b3ea3d764317ffe4df98955d98c4784ba1d3d0d898ea340f7da25f5e955e",
        "4f88f59b40d1e2f94b9d6758ee0e5484f3da9b9fc8b188648399fa7337a08f14",
        "f3ee0fd555431bd0d57d7131aee6e9aa7e9a61cb2d2e0a13fb33e3877679e87d",
        "0aaa0fe31abe23ab0a60990f4b1aaafd7b4fd4c973147fe097a41fbd2638f289",
      ];
      if (
        !originalSkills.includes(
          createHash("sha256").update(installed).digest("hex"),
        )
      )
        throw new Error(file + " 已有本地修改，未覆盖。");
      writeOutput(file, skill);
    }
  }
  console.log("已安装项目技能 $i18n-ast-setup");
}
