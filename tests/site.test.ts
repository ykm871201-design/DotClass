import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { init } from "../server/seed.ts";
import { action, catalog, search } from "../src/model.ts";
import { sync } from "../server/sync.ts";
import { handle } from "../server/site.ts";
test("제목 · 띄어쓰기 · 차시 범위 · 쪽수 · 복수 과목", () => {
  const d = init();
  assert.equal(catalog(d).apps.length, 0);
  for (const i of d.items)
    if (i.status === "draft") action(d, i.draft, "publish");
  const { apps } = catalog(d);
  assert.equal(apps.length, 11);
  for (const q of ["높임말", "높임 표현", "높임   표현"])
    assert.equal(search(apps, { q }).length, 2);
  for (const lesson of [3, 4])
    assert.deepEqual(
      search(apps, {
        q: "높임말",
        lesson,
        unit: "4. 서로 존중하며 대화해요",
      }).map((x) => x.rank),
      [0, 1],
    );
  assert.equal(search(apps, { q: "210쪽" })[0].a.key, "nopimgame");
  for (const subject of ["국어", "미술", ""])
    assert.equal(search(apps, { subject, q: "그림판" }).length, 1);
});
test("판본별 수업 연결 및 공개본 보존", () => {
  const d = init(),
    a = d.items[0].draft;
  for (const [id, unit, n] of [
    ["A", "1. 말하기", 2],
    ["B", "2. 대화", 6],
  ] as const) {
    d.books.push({ id, publisher: id, units: [{ name: unit }], public: true });
    a.places.push({
      ...a.places[0],
      publisher: id,
      bookId: id,
      unit,
      lessonStart: n,
      lessonEnd: n,
    });
  }
  action(d, a, "publish");
  const apps = catalog(d).apps;
  for (const [book, unit, lesson] of [
    ["A", "1. 말하기", 2],
    ["B", "2. 대화", 6],
  ]) {
    const r = search(apps, {
      grade: 3,
      semester: 2,
      subject: "국어",
      book,
      unit,
      lesson,
    });
    assert.equal(r.length, 1);
    assert.equal(r[0].rank, 0);
    assert.equal(r[0].p.publisher, book);
  }
  assert.equal(
    search(apps, { book: "C", subject: "국어", lesson: 3 })[0].rank,
    2,
  );
  const title = a.title;
  action(d, { ...a, title: "수정 초안" }, "save");
  assert.equal(catalog(d).apps[0].title, title);
  action(d, a, "hide");
  assert.equal(catalog(d).apps.length, 0);
});
test("GitHub 두 번 동기화 · 제외 유지 · 수정 보존 · 새 앱 검토", async () => {
  const d = init(),
    original = d.items[0].draft;
  original.title = "교사 편집";
  const mock = async (url: any) =>
    Response.json(
      url.includes("/users/")
        ? [
            original,
            d.items.at(-1)!.draft,
            { githubId: 654321, key: "test" },
          ].map((a) => ({
            id: a.githubId,
            name: a.key,
            owner: { id: 298563667 },
            full_name: "ykm871201-design/" + a.key,
            default_branch: "feature/new",
            html_url: "https://github.com/ykm871201-design/" + a.key,
          }))
        : url.endsWith("/readme")
          ? {
              content: Buffer.from(
                "# 시범 앱\n초등학교 3학년 2학기 국어 5단원 3~4차시 도입",
              ).toString("base64"),
            }
          : null,
    );
  const one = await sync(d, mock as any),
    two = await sync(d, mock as any);
  assert.equal(one.added, 1);
  assert.equal(two.added + two.changed, 0);
  assert.equal(d.items.length, 13);
  assert.equal(original.title, "교사 편집");
  assert.equal(d.items.at(-1)?.status, "excluded");
  assert.equal(d.items[0].draft.places[0].lessonEnd, "4");
  assert.equal(catalog(d).apps.length, 0);
});
test("공개 API는 초안을 숨기고 관리 API는 로그인을 요구함", async () => {
  const dev = { url: "", key: "1234".repeat(10) };
  const s = createServer((req, res) => handle(req, res, dev));
  await new Promise<void>((r) => s.listen(0, "127.0.0.1", r));
  dev.url = "http://127.0.0.1:" + (s.address() as any).port;
  try {
    const url = dev.url + "/api/site?op=";
    for (const op of ["admin", "sync", "save"])
      assert.equal(
        (await fetch(url + op, { method: op === "admin" ? "GET" : "POST" }))
          .status,
        401,
      );
    const res = await fetch(url + "catalog");
    const result = await res.json();
    assert.equal(result.admin, false);
    assert.ok(!JSON.stringify(result).includes("launchUrlCandidate"));
    const r = await fetch(url + "login&key=" + dev.key, { redirect: "manual" });
    const cookie = r.headers.get("set-cookie")!.split(";")[0];
    assert.equal(
      (await fetch(url + "admin", { headers: { cookie } })).status,
      200,
    );
    assert.equal(
      (
        await fetch(url + "save", {
          method: "POST",
          headers: {
            cookie,
            origin: "https://invalid.example",
            "content-type": "application/json",
          },
          body: "{}",
        })
      ).status,
      403,
    );
  } finally {
    s.close();
  }
});

