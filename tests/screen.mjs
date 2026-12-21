import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("PAGE ERROR", e));
  page.on(
    "console",
    (m) => m.type() === "error" && console.log(m.text().slice(0, 300)),
  );
  await page.goto(pathToFileURL("preview.html").href);
  await page.waitForSelector("article", { timeout: 4000 });
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [1440, 1024],
    [390, 844],
    [820, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250);
    console.log(
      width,
      await page.evaluate(() => [
        document.body.scrollWidth,
        document.querySelectorAll("article").length,
      ]),
    );
    await page.screenshot({ path: "../screen" + width + ".png" });
  }
} finally {
  await browser.close();
}
