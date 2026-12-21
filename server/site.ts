import type { IncomingMessage, ServerResponse } from "node:http";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { catalog, validate, type Data } from "../src/model.ts";
import { init, initialRelease } from "../server/seed.ts";
import { sync } from "../server/sync.ts";
const env = process.env,
  owner = 298563667;
export const maxDuration = 120;
export const config = { api: { bodyParser: { sizeLimit: "3mb" } } };
const file = ".classroom.json";
function authString(value: string, key: string) {
  return createHmac("sha256", key).update(value).digest("hex");
}
function same(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
async function storage(local: boolean, write?: Data): Promise<Data> {
  if (local) {
    let current: Data;
    try {
      current = JSON.parse(readFileSync(file, "utf8"));
    } catch (e: any) {
      if (e.code !== "ENOENT") throw e;
      current = init();
    }
    if (!write) return current;
    if (write.version !== current.version)
      throw Error("다른 변경이 있습니다. 새로고침하세요.");
    write.version++;
    writeFileSync(file + ".tmp", JSON.stringify(write));
    renameSync(file + ".tmp", file);
    return write;
  }
  const key = env.SUPABASE_PUBLISHABLE_KEY;
  const secret = env.DOTCLASS_DB_KEY;
  if (!env.SUPABASE_URL && !key && !secret && !write) return initialRelease();
  if (!env.SUPABASE_URL || !key || !secret)
    throw Error("Supabase 설정이 필요합니다.");
  const url =
    env.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/rpc/dotclass_v1_store";
  const headers = {
    apikey: key,
    "Content-Type": "application/json",
  };
  async function rpc(next: Data | null, revision: number | null) {
    const response = await fetch(url, {
      method: "POST",
      headers,
      cache: "no-store",
      body: JSON.stringify({
        p_key: secret,
        p_next: next,
        p_revision: revision,
      }),
    });
    if (!response.ok)
      throw Error("자료실 저장소 응답 오류 (" + response.status + ")");
    const result = await response.json();
    if (result.conflict) throw Error("다른 변경이 있습니다. 새로고침하세요.");
    return result.payload;
  }
  if (write)
    return rpc({ ...write, version: write.version + 1 }, write.version);
  const data = await rpc(null, null);
  if (data) return data;
  // Only the first read initializes the private row. A concurrent read can win the race.
  try {
    return await rpc({ ...initialRelease(), version: 1 }, 0);
  } catch (err) {
    const after = await rpc(null, null);
    if (after) return after;
    throw err;
  }
}
export async function handle(
  req: IncomingMessage & { body?: any },
  res: ServerResponse,
  dev?: { url: string; key: string },
) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const send = (obj: unknown, status = 200) => {
    res.statusCode = status;
    res.end(JSON.stringify(obj));
  };
  const redirect = (url: string) => {
    res.writeHead(302, { Location: url });
    res.end();
  };
  const local = !!dev,
    base =
      dev?.url ||
      env.SITE_URL?.replace(/\/$/, "") ||
      "https://dot-class.vercel.app",
    key = dev?.key || env.SESSION_SECRET || "";
  const url = new URL(req.url!, "http://localhost"),
    op = url.searchParams.get("op");
  const cookies = Object.fromEntries(
    (req.headers.cookie || "").split(";").map((s) => s.trim().split("=")),
  );
  const cookie = (name: string, value: string, max = 28800) =>
    res.setHeader(
      "Set-Cookie",
      name +
        "=" +
        value +
        "; HttpOnly; SameSite=Lax; Path=/; Max-Age=" +
        max +
        (local ? "" : "; Secure"),
    );
  const [until, sig] = String(cookies.dot || "").split(".");
  const admin =
    key.length >= 32 &&
    +until > Date.now() &&
    same(sig || "", authString(until + ":" + owner, key));
  const login = () => {
    const end = String(Date.now() + 28800000);
    cookie("dot", end + "." + authString(end + ":" + owner, key));
    redirect("/");
  };
  try {
    if (local && req.headers.host !== new URL(base).host)
      return send({ error: "잘못된 호스트" }, 403);
    if (op === "catalog")
      return send({
        data: catalog(await storage(local)),
        local: local && admin,
        admin,
      });
    if (op === "login" || op === "callback") {
      if (local) {
        if (same(url.searchParams.get("key") || "", dev!.key)) return login();
        return send(
          { error: "실행 창에 표시된 관리자 주소로 접속하세요." },
          403,
        );
      }
      if (
        key.length < 32 ||
        !env.GITHUB_CLIENT_ID ||
        !env.GITHUB_CLIENT_SECRET ||
        !base.startsWith("https://")
      )
        return send({ error: "로그인 설정이 필요합니다." }, 503);
      const redirect_uri = base + "/api/site?op=callback",
        client_id = env.GITHUB_CLIENT_ID;
      if (op === "login") {
        const state = randomBytes(32).toString("hex");
        cookie("oauth", state, 600);
        return redirect(
          "https://github.com/login/oauth/authorize?" +
            new URLSearchParams({ client_id, redirect_uri, state }),
        );
      }
      if (
        !cookies.oauth ||
        !same(cookies.oauth, url.searchParams.get("state") || "")
      )
        return send({ error: "로그인을 다시 시작하세요." }, 403);
      const token = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new URLSearchParams({
          client_id,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code: url.searchParams.get("code") || "",
          redirect_uri,
        }),
      }).then((r) => r.json());
      if (!token.access_token) return send({ error: "로그인 실패" }, 403);
      const user = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: "Bearer " + token.access_token,
          "User-Agent": "dot-classroom",
        },
      }).then((r) => r.json());
      if (user.id !== owner) return send({ error: "관리자 전용입니다." }, 403);
      return login();
    }
    if (!admin) return send({ error: "관리자 로그인이 필요합니다." }, 401);
    if (op === "admin") return send(await storage(local));
    if (
      req.method !== "POST" ||
      req.headers.origin !== base ||
      !req.headers["content-type"]?.startsWith("application/json")
    )
      return send({ error: "잘못된 요청" }, 403);
    if (op === "logout") {
      cookie("dot", "", 0);
      return send({ ok: true });
    }
    let body = req.body;
    if (!body) {
      let raw = "";
      req.setEncoding("utf8");
      for await (const c of req) {
        raw += c;
        if (raw.length > 3000000) throw Error("용량 초과");
      }
      body = JSON.parse(raw);
    }
    if (op === "save") {
      validate(body);
      return send(await storage(local, body));
    }
    if (op === "sync") {
      const d = await storage(local);
      if (d.version !== body.version) throw Error("새로고침하세요.");
      const stats = await sync(d);
      return send({ stats, data: await storage(local, d) });
    }
    return send({}, 404);
  } catch (e: any) {
    send({ error: e.message || "처리 실패" }, 400);
  }
}
export default function handler(req: IncomingMessage, res: ServerResponse) {
  return handle(req, res);
}
