import fs from "node:fs";
import { init } from "./server/seed.ts";
const read = (name: string) => fs.readFileSync(name, "utf8");
let page = read("dist/index.html");
const js = read("dist" + page.match(/src="(.*?)"/)![1]);
const css = read("dist" + page.match(/href="(.*?css)"/)![1]).replaceAll(
  /url\((\/assets\/[^)]+\.woff2)\)/g,
  (_, p) =>
    "url(data:font/woff2;base64," +
    fs.readFileSync("dist" + p).toString("base64") +
    ")",
);
const license = read("THIRD-PARTY.txt");
page = page
  .replace(/<script[^>]*><\/script>/, "")
  .replace(/<link[^>]+>/, () => "<style>" + css + "</style>")
  .replace(
    "</body>",
    () =>
      "<script>window.DOT_SEED=" +
      JSON.stringify(init()).replaceAll("<", "\\u003c") +
      '</script><script type="module">' +
      js.replace(/<\/script/gi, "<\\/script") +
      "</script></body><!--" +
      license.replaceAll("--", "- -") +
      "-->",
  );
fs.writeFileSync(process.argv[2] || "preview.html", page);
