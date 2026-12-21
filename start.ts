import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { handle } from "./server/site.ts";
const port = Number(process.env.PORT || 4173);
const dev = {
  url: "http://127.0.0.1:" + port,
  key: randomBytes(32).toString("hex"),
};
createServer(async (req, res) => {
  const path = new URL(req.url!, dev.url).pathname;
  if (path === "/api/site") return handle(req, res, dev);
  if (path !== "/" && !/^\/assets\/[a-zA-Z0-9._-]+$/.test(path)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = readFileSync("dist" + (path === "/" ? "/index.html" : path));
    res.setHeader(
      "Content-Type",
      path === "/"
        ? "text/html; charset=utf-8"
        : path.endsWith(".js")
          ? "text/javascript"
          : path.endsWith(".css")
            ? "text/css"
            : "font/woff2",
    );
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, "127.0.0.1", () => {
  const admin = dev.url + "/api/site?op=login&key=" + dev.key;
  console.log(
    "관리자 미리보기 (8시간) " +
      admin +
      "\n공개 화면 " +
      dev.url +
      "\n서버 종료는 Ctrl+C",
  );
  if (process.argv.includes("--open") && process.platform === "win32")
    execFile(
      "rundll32.exe",
      ["url.dll,FileProtocolHandler", admin],
      { windowsHide: true },
      (e) => {
        if (e) console.log("위 관리자 주소를 브라우저에서 여세요.");
      },
    );
});

