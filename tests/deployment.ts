import assert from "node:assert/strict";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { once } from "node:events";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { messageId } from "@marvin-season/i18n-ast/core";
import type { CatalogAction } from "@marvin-season/i18n-ast/admin";

const directory = mkdtempSync(join(tmpdir(), "i18n-deploy-"));
const instances: ChildProcess[] = [];
copyFileSync("catalog/locales.json", join(directory, "locales.json"));
const env = {
  ...process.env,
  I18N_CONFIG: join(process.cwd(), "tests/fixture.ts"),
  TEST_CATALOG: join(directory, "state.json"),
};
delete (env as NodeJS.ProcessEnv).I18N_ORIGIN;

async function start() {
  const child = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "0"],
    { env, stdio: ["ignore", "pipe", "inherit"] },
  );
  instances.push(child);
  let log = "";
  for await (const chunk of child.stdout) {
    log += chunk.toString();
    const url = log.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
    if (url && log.includes("Ready")) {
      child.stdout.resume();
      return url;
    }
  }
  throw new Error(log);
}
async function stop() {
  for (const child of instances.splice(0)) {
    if (child.exitCode !== null || child.signalCode !== null) continue;
    const closed = once(child, "exit");
    child.kill();
    await closed;
  }
}
const source = "词库管理";
const id = messageId(source);
const save = (text: string): CatalogAction => ({
  action: "save",
  id,
  draft: { source, meaning: "", locale: "it", text },
});
async function request(
  host: string,
  command?: CatalogAction,
  editVersion?: number,
) {
  const url = host + "/api/catalog?locale=it&q=" + encodeURIComponent(source);
  const response = await fetch(
    url,
    command
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ command, editVersion }),
        }
      : {},
  );
  const result = await response.json();
  assert.equal(response.status, 200, result.error);
  return result;
}
async function html(host: string, path: string) {
  const response = await fetch(host + path, {
    headers: { Cookie: "i18nextLng=invalid" },
  });
  assert.equal(response.status, 200);
  return (await response.text())
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replaceAll("<!-- -->", "");
}
try {
  execFileSync("npm", ["run", "i18n:sync"], { env, stdio: "inherit" });
  const first = await start();
  const synced = await request(first);
  assert.equal(synced.revision, undefined);
  assert.match(await html(first, "/en"), /Automatic extraction/);
  const english = await request(
    first,
    {
      action: "save",
      id: messageId("自动提取词条"),
      draft: {
        source: "自动提取词条",
        meaning: "",
        locale: "en",
        text: "Extract strings",
      },
    },
    synced.editVersion,
  );
  await request(first, { action: "publish" }, english.editVersion);
  for (const path of ["", "/examples/cart", "/examples/meeting"]) {
    const res = await fetch(first + (path || "/"), { redirect: "manual" });
    assert.equal(res.status, 307);
    assert.equal(
      new URL(res.headers.get("location")!, first).pathname,
      "/zh" + path,
    );
  }
  assert.equal((await fetch(first + "/it")).status, 404);
  const zh = await html(first, "/zh");
  const en = await html(first, "/en");
  for (const page of [zh, en]) {
    assert.match(page, /hreflang="zh"/i);
    assert.match(page, /hreflang="en"/i);
    assert.match(page, /name="description"/);
  }
  assert.match(zh, /<html lang="zh">/);
  assert.match(zh, /<title>i18n-ast · React 国际化，从原文开始<\/title>/);
  assert.match(zh, /href="\/en"/);
  assert.match(en, /<html lang="en">/);
  assert.match(
    en,
    /<title>i18n-ast · React i18n starts with your own words<\/title>/,
  );
  assert.match(en, /href="\/zh"/);
  assert.match(en, /Extract strings/);
  console.log("SSR zh + en OK");
  const initial = await request(first);
  const added = await request(
    first,
    {
      action: "addLocale",
      draft: { code: "it", label: "Italiano", formatLocale: "it-IT" },
    },
    initial.editVersion,
  );
  const draft = await request(first, save("Demo italiana"), added.editVersion);
  const published = await request(
    first,
    { action: "publish" },
    draft.editVersion,
  );
  const saved = await request(
    first,
    save("Bozza italiana"),
    published.editVersion,
  );
  await stop();
  const hosts = [await start(), await start()];
  for (const host of hosts) {
    const page = await request(host);
    assert.equal(page.messages[id].translations.it, "Bozza italiana");
    assert.equal(page.revision.version, published.revision.version);
    for (const path of ["/it", "/it/examples/cart", "/it/examples/meeting"]) {
      const body = await html(host, path);
      assert.ok(body.includes('lang="it"'));
      if (path === "/it") {
        const admin = await html(host, "/it/admin");
        assert.ok(admin.includes('lang="it"'));
        assert.ok(admin.includes('id="catalog"'));
        assert.match(admin, /Demo italiana/);
      } else assert.ok(body.includes('href="/it/examples/cart"'));
      assert.match(body, /Italiano/);
      assert.match(body, /Demo italiana/);
      assert.doesNotMatch(body, /Bozza italiana/);
      assert.ok(body.includes("v" + published.revision.version));
    }
  }
  const restored = await request(
    hosts[0],
    { action: "release", version: initial.revision.version },
    saved.editVersion,
  );
  assert.equal(restored.revision.version, published.revision.version + 1);
  const body = await html(hosts[1], "/it");
  assert.doesNotMatch(body, /Demo italiana/);
  assert.ok(body.includes("v" + restored.revision.version));
  console.log("restart + two instances + restore OK");
} finally {
  await stop();
  rmSync(directory, { recursive: true, force: true });
}
