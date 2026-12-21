import { chromium, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { spawn } from "node:child_process";
import { mkdtempSync, cpSync } from "node:fs";
import { resolve } from "node:path";
import { tmpdir } from "node:os";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];
let server;
try {
  for (const width of [390, 820, 1440]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(3500);
    const btn = (name) => p.getByRole("button", { name, exact: true });
    await p.goto(pathToFileURL("preview.html").href);
    await expect(p.locator("article")).toHaveCount(7);
    await p.getByLabel("앱 검색").fill("높임 표현");
    await expect(p.locator("article")).toHaveCount(2);
    if (width < 720) await btn("수업 필터").click();
    await p.getByLabel("전체 과목").selectOption("국어");
    await p.getByLabel("전체 단원").selectOption({ index: 1 });
    await p.getByLabel("전체 차시").selectOption("4");
    await expect(p.getByText("같은 단원에서 함께 쓸 앱")).toBeVisible();
    await btn("높임 표현 부루마블 즐겨찾기").click();
    await btn("수업 활용법").first().click();
    await expect(p.locator("dialog .green")).toHaveAttribute(
      "href",
      "https://nopim-marble.vercel.app/",
    );
    await btn("닫기").click();
    await btn("즐겨찾기").click();
    await expect(p.locator("article")).toHaveCount(1);
    await btn("교사용 도구").click();
    await expect(p.locator("article")).toHaveCount(4);
    await btn("설치 안내").first().click();
    await expect(p.locator("dialog .green")).toHaveAttribute(
      "href",
      /releases\/latest/,
    );
    await btn("닫기").click();
    await btn("수업 앱").click();
    await expect(p.locator("article")).toHaveCount(7);
    if (await p.evaluate(() => document.body.scrollWidth > innerWidth))
      throw Error("overflow");
    await btn("관리자").first().click();
    await btn("교과서 관리").click();
    await btn("교과서 추가").click();
    const dialog = p.locator("dialog");
    await dialog.getByLabel("학년").selectOption("3");
    await dialog.getByLabel("학기").selectOption("2");
    await dialog.getByLabel("과목").fill("국어");
    await dialog.getByLabel("출판사").fill("테스트");
    await dialog.getByLabel("단원과 차시").fill("4. 대화 | 2:연습 | 3:시범");
    await dialog.getByLabel("교과서 공개").check();
    await btn("교과서 저장").click();
    await btn("검토 대기").click();
    await btn("검토·수정").first().click();
    await btn("공개 미리보기").click();
    await btn("공개 확정").click();
    await btn("자료실 보기").click();
    await btn("로컬 미리보기 · 공개본 보기").click();
    await expect(p.locator("article")).toHaveCount(1);
    await btn("관리자").first().click();
    await btn("공개 중").click();
    p.once("dialog", (d) => d.accept());
    await btn("공개 취소").click();
    await btn("자료실 보기").click();
    await expect(p.locator("article")).toHaveCount(0);
    console.log(width, "OK");
    await p.close();
  }
  const cwd = mkdtempSync(tmpdir() + "/dot-class-");
  cpSync("dist", cwd + "/dist", { recursive: true });
  server = spawn(process.execPath, [resolve("start.ts")], {
    cwd,
    env: { ...process.env, PORT: "49107" },
    windowsHide: true,
  });
  server.stderr.on("data", (s) => console.error(String(s)));
  const url = await new Promise((ok, fail) => {
    server.stdout.once("data", (s) =>
      ok(String(s).match(/http:\/\/[^\s]+/)[0]),
    );
    server.once("exit", () => fail(Error("server closed")));
  });
  const p = await browser.newPage();
  await p.goto(url);
  await expect(p.locator("article")).toHaveCount(7);
  await p.getByRole("button", { name: "관리자" }).first().click();
  await p.getByRole("button", { name: "검토·수정" }).first().click();
  await p.getByText("공개 미리보기").click();
  await p.getByText("공개 확정").click();
  await expect(p.getByText("저장했습니다.")).toBeVisible();
  const publicPage = await browser.newPage();
  await publicPage.goto("http://127.0.0.1:49107/");
  await expect(publicPage.locator("article")).toHaveCount(1);
  console.log("서버 저장 및 별도 방문자 세션 확인 OK");
  expect(errors).toEqual([]);
} finally {
  server?.kill();
  await browser.close();
}
