import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../site", import.meta.url));
const port = Number(process.env.PORT ?? 8000);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname === "/") {
      res.writeHead(302, { Location: "/threejs-experiments/" }).end();
      return;
    }
    if (!url.pathname.startsWith("/threejs-experiments/")) {
      res.writeHead(404).end();
      return;
    }
    const pathname = decodeURIComponent(url.pathname.slice("/threejs-experiments".length));
    let path = resolve(root, "." + pathname);
    if (path !== root && !path.startsWith(root + sep)) {
      res.writeHead(403).end("Forbidden");
      return;
    }
    let status = 200;
    try {
      if ((await stat(path)).isDirectory()) path = resolve(path, "index.html");
      await stat(path);
    } catch {
      res.writeHead(404).end();
      return;
      status = 404;
    }
    const content = await readFile(path);
    res.writeHead(status, {
      "Content-Type": mime[extname(path)] ?? "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(req.method === "HEAD" ? undefined : content);
  } catch {
    res.writeHead(400).end("Bad request");
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Three.js experiments preview: http://127.0.0.1:${port}`);
});
