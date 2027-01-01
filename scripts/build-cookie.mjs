import { build } from "esbuild";
import fs from "node:fs";
let js = (
  await build({
    entryPoints: ["src/cookie/main.js"],
    bundle: true,
    minify: true,
    write: false,
  })
).outputFiles[0].text;
fs.mkdirSync("site/cookie", { recursive: true });
fs.writeFileSync(
  "site/cookie/index.html",
  fs
    .readFileSync("src/cookie/index.html", "utf8")
    .replace("/*bundle*/", () => js.replaceAll("</script", "<\\/script"))
    .replace("LICENSE", () => fs.readFileSync("src/cookie/three.txt", "utf8"))
    .replace("POSTER", () =>
      fs.existsSync("src/cookie/poster.jpg")
        ? "data:image/jpeg;base64," + fs.readFileSync("src/cookie/poster.jpg").toString("base64")
        : "",
    ),
);
fs.copyFileSync("src/cookie/poster.jpg", "site/cookie/render.jpg");
