import { type Data, type Fields, okUrl, unique } from "../src/model.ts";
import { createHash } from "node:crypto";

export function suggest(repo: Fields, readme: string, release: Fields | null) {
  const excerpt = readme.slice(0, 3500);
  const text = excerpt.replace(/[*#_]/g, "").trim();
  const intro = text
    .split("\n")
    .map((x) => x.trim())
    .filter((x) => x && !/^(http|!|\[|\||접속 주소)/.test(x));
  const school =
    /(?:초등(?:학교)?\s*|국어\s*|수학\s*)?([1-6])(?:학년\s*([12])?\s*학기?|[-–]([12])\b|학년)/.exec(
      text,
    );
  const subject = text.match(
    /국어|사회|수학|음악|미술|체육|영어|과학|도덕|실과/,
  )?.[0];
  const unit = text.match(/(\d+)단원(?:\s*[「『]([^」』]+)[」』])?/);
  const lesson = text.match(/(\d+)(?:[~\-～](\d+))?차시/);
  const stage = text.match(/도입|정리 활동|연습 활동/)?.[0].split(" ")[0];
  const place = {
    subject: subject || "",
    grade: school?.[1],
    semester: school?.[2] || school?.[3],
    unit: unit ? unit[1] + (unit[2] ? ". " + unit[2] : "단원") : "",
    lessonStart: lesson?.[1],
    lessonEnd: lesson?.[2],
    stage,
    evidence: excerpt
      .split("\n")
      .filter((s) => /차시|학년|단원|학기/.test(s))
      .join("\n")
      .slice(0, 450),
    basis: "앱 설명에 명시",
  };
  const win = /Windows|윈도우|\.exe/i.test(excerpt);
  const launchUrlCandidate =
    okUrl(win ? release?.html_url : repo.homepage) ||
    okUrl(text.match(/https:\/\/[\w.-]+\.vercel\.app\b/)?.[0]);
  const path =
    repo.name === "school-save" ? "saenggibu-helper/README.txt" : "README.md";
  return {
    title: intro[0]?.slice(0, 90) || repo.name,
    summary: repo.description || intro[1]?.slice(0, 200) || "",
    repoUrl: repo.html_url,
    source: repo.html_url + "/blob/" + repo.default_branch + "/" + path,
    category: win ? "수업 준비" : "교과 수업",
    platform: win ? "Windows" : "웹",
    tags: unique(repo.topics || []),
    launchUrlCandidate,
    places: subject ? [place] : [],
    excerpt: excerpt.slice(0, 850),
    release: release?.html_url || "",
    home: repo.homepage || "",
  };
}
export async function sync(data: Data, request = fetch) {
  const stats = { added: 0, changed: 0, skipped: 0, errors: [] as string[] };
  async function get(path: string, optional = false) {
    const r = await request("https://api.github.com/" + path, {
      headers: {
        "User-Agent": "dot-classroom",
        ...(process.env.GH_READ_TOKEN
          ? { Authorization: "Bearer " + process.env.GH_READ_TOKEN }
          : {}),
      },
      signal: AbortSignal.timeout(12000),
    });
    if (optional && r.status === 404) return null;
    if (!r.ok) throw Error("GitHub HTTP " + r.status);
    return r.json();
  }
  for (let page = 1; ; page++) {
    let repos;
    try {
      repos = await get(
        "users/ykm871201-design/repos?per_page=100&page=" + page,
      );
    } catch (e) {
      stats.errors.push(String(e));
      break;
    }
    for (const repo of repos) {
      if (
        repo.private ||
        repo.owner.id !== 298563667 ||
        repo.name.toLowerCase() === "dotclass"
      )
        continue;
      const id = String(repo.id),
        old = data.items.find((i) => i.draft.githubId === id);
      if (old && ["archived", "excluded"].includes(old.status)) {
        stats.skipped++;
        continue;
      }
      const base = "repos/" + repo.full_name + "/";
      try {
        const [doc, rel] = await Promise.all([
          get(
            base +
              (repo.name === "school-save"
                ? "contents/saenggibu-helper/README.txt"
                : "readme"),
            true,
          ),
          get(base + "releases/latest", true),
        ]);
        const candidate = suggest(
          repo,
          Buffer.from(doc?.content || "", "base64").toString(),
          rel,
        );
        if (doc?.html_url) candidate.source = doc.html_url;
        const hash = createHash("sha256")
          .update(JSON.stringify([candidate, doc?.sha, rel?.tag_name]))
          .digest("hex");
        if (!old) {
          const { excerpt, release, home, ...fields } = candidate;
          data.items.unshift({
            draft: {
              ...fields,
              key: "gh-" + id,
              githubId: id,
              launchUrl: fields.launchUrlCandidate,
              linkVerified: false,
            },
            status: "draft",
            hash,
            incoming: candidate,
          });
          stats.added++;
        } else if (hash !== old.hash) {
          old.incoming = candidate;
          old.hash = hash;
          stats.changed++;
        } else stats.skipped++;
      } catch (e) {
        stats.errors.push(repo.name + " " + String(e));
      }
    }
    if (repos.length < 100) break;
  }
  return stats;
}
