import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, relative, resolve } from "node:path";

const root = resolve("out");
const host = "127.0.0.1";
const port = 3000;
const types = {
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".map": "application/json",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function localFile(pathname) {
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return;
  }
  const trimmed = decoded.replace(/\/+$/, "") || "/";
  const names =
    trimmed === "/"
      ? ["index.html"]
      : [
          trimmed.slice(1),
          trimmed.slice(1) + ".html",
          trimmed.slice(1) + "/index.html",
        ];
  for (const name of names) {
    const file = resolve(root, name);
    const fromRoot = relative(root, file);
    if (fromRoot.startsWith("..") || fromRoot === "") continue;
    if (existsSync(file) && statSync(file).isFile()) return file;
  }
}

createServer((request, response) => {
  const pathname = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
  const file = localFile(pathname);
  const target = file ?? resolve(root, "404.html");
  if (!existsSync(target)) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }
  response.writeHead(file ? 200 : 404, {
    "cache-control": "no-store",
    "content-type": types[extname(target)] ?? "application/octet-stream",
  });
  createReadStream(target).pipe(response);
}).listen(port, host, () => {
  console.log("http://" + host + ":" + port + "/zh");
});
