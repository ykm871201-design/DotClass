import raw from "../apps.seed.json" with { type: "json" };
import type { Fields, App, Data } from "../src/model.ts";
import { action } from "../src/model.ts";

// Only these link-checked titles are part of the first public release.
// Later syncs and all new repositories go through the review queue.
const firstRelease = new Set([
  "nopim",
  "math",
  "tamhum",
  "nopimgame",
  "tradition1",
  "grimpan",
  "class-item",
  "class-mate",
  "school-save",
  "YTcutter",
]);
export function initialRelease() {
  const d = init();
  for (const item of d.items) {
    if (!firstRelease.has(item.draft.key) || !item.draft.linkVerified) continue;
    action(d, item.draft, "publish");
    item.live!.date = "2026-12-21";
  }
  d.history = [];
  return d;
}
const extra: Record<string, string[]> = {
  nopim: [
    "nopim-marble",
    "주사위를 굴리고 상황에 알맞은 높임 표현을 골라요.",
    "선생님 화면에서 방을 열고 모둠을 편성하세요.",
    "이 문장은 누구를 높이고 있나요?",
  ],
  math: [
    "snow-potion",
    "들이와 무게를 계산해 같은 양의 물약 카드를 모아요.",
    "혼자 연습하거나 수업방에서 모을 카드 수를 정하세요.",
    "단위가 달라도 같은 양임을 어떻게 알 수 있나요?",
  ],
  tamhum: [
    "tamhum",
    "낯선 낱말을 찾고 사전에서 뜻을 확인하며 모험해요.",
    "활동 시간에 맞춰 탐험 코스를 선택하세요.",
    "문맥만으로 뜻을 짐작하기 어려웠던 낱말은 무엇인가요?",
  ],
  nopimgame: [
    "nopimgame",
    "카드를 뒤집어 낱말과 높임말의 짝을 찾아요.",
    "방을 만들고 학생들이 QR로 입장하면 모둠을 편성하세요.",
    "어떤 상황에서 이 높임말을 사용할까요?",
  ],
  tradition1: [
    "tradition1",
    "윷놀이, 고누, 투호, 산가지를 친구들과 즐겨요.",
    "놀이를 고르고 혼자 연습한 뒤 모둠을 지어 보세요.",
    "예전과 지금의 명절 놀이에는 어떤 공통점이 있나요?",
  ],
  grimpan: [
    "grimpan",
    "함께 그린 작품을 모아 보고 댓글로 느낌을 나눠요.",
    "수업방을 만들고 그림 주제와 댓글 쓰기 약속을 정하세요.",
    "친구의 그림에 어떤 느낌이 담겨 있나요?",
  ],
  wordmon: ["wordmon-ykm5", "몬스터를 모으며 알파벳과 영어 단어를 익혀요."],
};
export function init(): Data {
  const order = [
    "nopim",
    "math",
    "tamhum",
    "nopimgame",
    "tradition1",
    "grimpan",
    "wordmon",
  ];
  const apps = [...raw.apps].sort(
    (a, b) =>
      (order.indexOf(a.key) + 1 || 20) - (order.indexOf(b.key) + 1 || 20),
  );
  return {
    version: 0,
    profile: {
      name: "도트 교실",
      nickname: "도트 선생님",
      intro:
        "교실에서 필요해 직접 만든 수업 앱과 교사용 도구를 나눕니다. 수업에 맞는 앱을 찾아 선생님만의 방식으로 활용해 보세요.",
      github: "https://github.com/" + raw.owner,
    },
    history: [],
    books: [],
    items: apps.map((a) => {
      const e = extra[a.key],
        web = a.platform === "웹",
        verified = a.key !== "wordmon" && a.status !== "excluded";
      const url = web
        ? e
          ? "https://" + e[0] + ".vercel.app"
          : a.launchUrlCandidate || ""
        : a.repoUrl + "/releases/latest";
      const draft: App = {
        ...a,
        tags: [...new Set([...a.tags, ...(web ? ["태블릿"] : ["PC"])])],
        common: a.key === "grimpan",
        target: a.key === "wordmon" ? 1 : null,
        summary: e?.[1] || a.summary,
        prep: e?.[2],
        question: e?.[3],
        minutes: a.key === "tamhum" ? "종합 모험 20~25분" : "",
        launchUrlCandidate: url,
        launchUrl: url,
        linkVerified:
          verified &&
          (web
            ? !!e
            : ["class-mate", "class-item", "YTcutter", "school-save"].includes(
                a.key,
              )),
        checked:
          verified &&
          (web
            ? !!e
            : ["class-mate", "class-item", "YTcutter", "school-save"].includes(
                a.key,
              ))
            ? "2026-12-21"
            : "",
        install: web
          ? ""
          : a.key === "YTcutter"
            ? "공식 릴리스의 Assets에서 YTCutter.zip을 받아 압축을 풀고 실행하세요."
            : "공식 릴리스의 Assets에서 Setup 파일(.exe)을 내려받아 실행하고 설치 안내를 따르세요.",
        places: raw.placements
          .filter((p) => p.appKey === a.key)
          .map((p) => ({
            ...p,
            basis: ["tamhum", "tradition1", "grimpan"].includes(a.key)
              ? "교사 추천"
              : "앱 설명에 명시",
          })),
      };
      return { draft, status: a.status };
    }),
  };
}
