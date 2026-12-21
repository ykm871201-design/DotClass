import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { handle } from "../server/site.ts";
import { action } from "../src/model.ts";

test("운영 서버 모의 연동 · 계정 제한, 저장, 공개 필드, 중복 수정 차단", async () => {
  const server = createServer((req, res) => handle(req, res));
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const request = globalThis.fetch;
  const origin = "https://school.example";
  const url =
    "http://127.0.0.1:" + (server.address() as any).port + "/api/site?op=";
  Object.assign(process.env, {
    SITE_URL: origin,
    SESSION_SECRET: "a".repeat(60),
    GITHUB_CLIENT_ID: "test",
    GITHUB_CLIENT_SECRET: "test",
    SUPABASE_URL: "https://example.invalid",
    SUPABASE_PUBLISHABLE_KEY: "test",
    DOTCLASS_DB_KEY: "test-secret",
  });
  let id = 1,
    db: any = { payload: null, revision: 0 };
  globalThis.fetch = async (target, opts) => {
    const t = String(target);
    if (t.includes("/access_token"))
      return Response.json({ access_token: "test" });
    if (t === "https://api.github.com/user") return Response.json({ id });
    if (t === "https://example.invalid/rest/v1/rpc/dotclass_v1_store") {
      const { p_key, p_revision, p_next } = JSON.parse(String(opts?.body));
      assert.equal(p_key, "test-secret");
      if (p_next) {
        if (p_revision !== db.revision)
          return Response.json({ conflict: true });
        db = { revision: p_revision + 1, payload: p_next };
      }
      return Response.json(db);
    }
    throw Error("예상하지 않은 주소");
  };
  try {
    const get = await request(url + "login", { redirect: "manual" });
    const state = new URL(get.headers.get("location")!).searchParams.get(
      "state",
    );
    const callback = () =>
      request(url + "callback&code=test&state=" + state, {
        redirect: "manual",
        headers: { cookie: get.headers.get("set-cookie")!.split(";")[0] },
      });
    assert.equal((await callback()).status, 403);
    id = 298563667;
    const login = await callback();
    assert.equal(login.status, 302);
    const cookie = login.headers.get("set-cookie")!.split(";")[0];
    const data = await (
      await request(url + "admin", { headers: { cookie } })
    ).json();
    assert.equal(data.items.filter((i: any) => i.live).length, 11);
    action(data, data.items[0].draft, "hide");
    const save = () =>
      request(url + "save", {
        method: "POST",
        headers: { origin, cookie, "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    assert.equal((await save()).status, 200);
    assert.equal((await save()).status, 400);
    const catalog = await (await request(url + "catalog")).json();
    assert.equal(catalog.data.apps.length, 10);
    assert.ok(
      !catalog.data.apps.some(
        (a: any) => a.key === "autohotpoe2" || a.key === "nopim",
      ),
    );
    assert.ok(!JSON.stringify(catalog).includes("Macro Switch"));
    assert.equal(catalog.data.apps[0].githubId, undefined);
  } finally {
    globalThis.fetch = request;
    server.close();
  }
});
