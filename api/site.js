// server/site.ts
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync, writeFileSync, renameSync } from "node:fs";

// src/model.ts
var unique = (a) => Array.from(new Set(a.filter(Boolean)));
var okUrl = (url) => {
  try {
    let u = new URL(String(url));
    return u.protocol === "https:" && !u.username && !u.password ? u.href : "";
  } catch {
    return "";
  }
};
function catalog(d, preview = false) {
  const apps = d.items.flatMap((i) => {
    const a = preview && i.status === "draft" ? i.draft : i.live;
    if (!a || ["excluded", "archived"].includes(i.status)) return [];
    const {
      launchUrlCandidate,
      linkVerified,
      studentVerified,
      studentUrl,
      launchUrl,
      githubId,
      status,
      ...rest
    } = a;
    return [
      {
        ...rest,
        launchUrl: linkVerified ? okUrl(launchUrl) : "",
        studentUrl: studentVerified ? okUrl(studentUrl) : ""
      }
    ];
  });
  return {
    apps,
    profile: d.profile,
    books: d.books.filter((b) => preview || b.public)
  };
}
function action(d, app, op) {
  if (!app.key || !app.title?.trim()) throw Error("\uC774\uB984\uC744 \uC785\uB825\uD574 \uC8FC\uC138\uC694.");
  if (op === "publish" && (!app.summary?.trim() || app.category === "\uC81C\uC678"))
    throw Error("\uC124\uBA85\uACFC \uACF5\uAC1C\uD560 \uBD84\uB958\uB97C \uD655\uC778\uD558\uC138\uC694.");
  for (const p of app.places) {
    if (!p.subject || [p.lessonStart, p.lessonEnd].some(
      (n) => n && (!Number.isInteger(+n) || +n < 1)
    ) || p.lessonEnd && (!p.lessonStart || +p.lessonEnd < +p.lessonStart) || p.lessonStart && (+p.lessonStart < 1 || +p.lessonStart > 500) || +p.lessonEnd > 500)
      throw Error("\uACFC\uBAA9\uACFC \uCC28\uC2DC \uBC94\uC704\uB97C \uD655\uC778\uD558\uC138\uC694.");
    if (p.bookId) {
      const b = d.books.find((b2) => b2.id === p.bookId);
      if (!b || !b.units.some((u) => u.name === p.unit) || op === "publish" && !b.public)
        throw Error("\uAD50\uACFC\uC11C\uC640 \uB2E8\uC6D0\uC744 \uD655\uC778\uD558\uACE0 \uAD50\uACFC\uC11C\uB97C \uBA3C\uC800 \uACF5\uAC1C\uD558\uC138\uC694.");
    }
  }
  const i = d.items.find((i2) => i2.draft.key === app.key) || { draft: app, status: "draft" };
  if (!d.items.includes(i)) d.items.unshift(i);
  if (op === "save" || op === "publish") {
    i.draft = structuredClone(app);
    delete i.incoming;
  }
  i.status = op === "publish" ? "published" : op === "archive" ? "archived" : op === "exclude" ? "excluded" : "draft";
  if (op === "publish") {
    i.live = structuredClone({ ...app, date: (/* @__PURE__ */ new Date()).toISOString() });
  } else if (op !== "save") delete i.live;
  d.history.unshift({ time: (/* @__PURE__ */ new Date()).toISOString(), title: app.title, op });
}
function validate(d) {
  if (!Array.isArray(d.items) || !Array.isArray(d.books) || !Array.isArray(d.history) || !d.profile?.name || d.items.some(
    (i) => !i.draft?.key || !i.draft?.title || !Array.isArray(i.draft.places) || !Array.isArray(i.draft.tags) || i.live && (!i.live.title || !Array.isArray(i.live.tags) || !Array.isArray(i.live.places))
  ) || d.books.some((b) => !b.id || !b.publisher || !Array.isArray(b.units)) || unique(d.books.map((b) => b.id)).length !== d.books.length || unique(d.items.map((i) => i.draft.key)).length !== d.items.length)
    throw Error("\uBC31\uC5C5 \uD615\uC2DD\uC774\uB098 \uC911\uBCF5 ID\uB97C \uD655\uC778\uD558\uC138\uC694.");
  const ids = d.items.map((i) => i.draft.githubId).filter(Boolean);
  if (new Set(ids).size !== ids.length) throw Error("\uC911\uBCF5 \uC800\uC7A5\uC18C\uAC00 \uC788\uC2B5\uB2C8\uB2E4.");
}

// apps.seed.json
var apps_seed_default = {
  version: 1,
  owner: "ykm871201-design",
  apps: [
    {
      key: "nopim",
      githubId: "1487729127",
      repoUrl: "https://github.com/ykm871201-design/nopim",
      source: "https://github.com/ykm871201-design/nopim/blob/main/README.md",
      title: "\uB192\uC784 \uD45C\uD604 \uBD80\uB8E8\uB9C8\uBE14",
      category: "\uAD50\uACFC \uC218\uC5C5",
      platform: "\uC6F9",
      summary: "\uC8FC\uC0AC\uC704\uB97C \uAD74\uB9AC\uACE0 \uB192\uC784 \uD45C\uD604 \uBB38\uC81C\uB97C \uD480\uBA70 \uB9D0\uD310\uC744 \uD55C \uBC14\uD034\uC529 \uB3C8\uB2E4.",
      tags: [
        "\uAD6D\uC5B4",
        "\uB192\uC784\uB9D0",
        "\uBAA8\uB460",
        "\uD0DC\uBE14\uB9BF",
        "QR"
      ],
      tip: null,
      status: "draft",
      launchUrlCandidate: "https://nopim-marble.vercel.app",
      linkVerified: false
    },
    {
      key: "nopimgame",
      githubId: "1497077032",
      repoUrl: "https://github.com/ykm871201-design/nopimgame",
      source: "https://github.com/ykm871201-design/nopimgame/blob/main/README.md",
      title: "\uB192\uC784\uB9D0 \uAE30\uC5B5 \uD0D0\uD5D8\uB300",
      category: "\uAD50\uACFC \uC218\uC5C5",
      platform: "\uC6F9",
      summary: "\uAE30\uBCF8 \uB0B1\uB9D0\uACFC \uADF8\uC5D0 \uB9DE\uB294 \uB192\uC784\uB9D0 \uCE74\uB4DC\uB97C \uB4A4\uC9D1\uC5B4 \uC9DD\uC744 \uCC3E\uB294\uB2E4.",
      tags: [
        "\uAD6D\uC5B4",
        "\uB192\uC784 \uD45C\uD604",
        "\uBAA8\uB460",
        "\uD0DC\uBE14\uB9BF",
        "QR"
      ],
      tip: null,
      status: "draft",
      launchUrlCandidate: null,
      linkVerified: false
    },
    {
      key: "tamhum",
      githubId: "1501345097",
      repoUrl: "https://github.com/ykm871201-design/tamhum",
      source: "https://github.com/ykm871201-design/tamhum/blob/main/README.md",
      title: "\uB0B1\uB9D0 \uD0D0\uD5D8\uB300 \xB7 \uC0AC\uB77C\uC9C4 \uD669\uAE08\uC0AC\uC804\uC744 \uCC3E\uC544\uC11C",
      category: "\uAD50\uACFC \uC218\uC5C5",
      platform: "\uC6F9",
      summary: "\uB2E8\uC11C\uB97C \uB530\uB77C\uAC00\uBA70 \uB0AF\uC120 \uB0B1\uB9D0\uC744 \uCC3E\uACE0 \uC791\uC740 \uC0AC\uC804\uC73C\uB85C \uB73B\uC744 \uD655\uC778\uD55C\uB2E4.",
      tags: [
        "\uAD6D\uC5B4",
        "\uC5B4\uD718",
        "\uAD6D\uC5B4\uC0AC\uC804",
        "\uAC1C\uC778",
        "\uD559\uAE09"
      ],
      tip: null,
      status: "draft",
      launchUrlCandidate: null,
      linkVerified: false
    },
    {
      key: "math",
      githubId: "1488199021",
      repoUrl: "https://github.com/ykm871201-design/math",
      source: "https://github.com/ykm871201-design/math/blob/claude/friendly-faraday-695ovl/README.md",
      title: "\uB208\uBCF4\uB77C \uC0B0\uC7A5\uC758 \uBB3C\uC57D \uB300\uC791\uC804",
      category: "\uAD50\uACFC \uC218\uC5C5",
      platform: "\uC6F9",
      summary: "\uB4E4\uC774\uC640 \uBB34\uAC8C\uB97C \uACC4\uC0B0\uD558\uACE0 \uB2E8\uC704\uB97C \uBC14\uAFD4 \uAC12\uC774 \uAC19\uC740 \uBB3C\uC57D \uCE74\uB4DC\uB97C \uBAA8\uC740\uB2E4.",
      tags: [
        "\uC218\uD559",
        "\uC591\uC774 \uAC19\uC740 \uCE74\uB4DC, \uBAA8\uC544! \uBAA8\uC544!",
        "L",
        "mL",
        "kg",
        "g",
        "\uAC1C\uC778",
        "\uBAA8\uB460"
      ],
      tip: null,
      status: "draft",
      launchUrlCandidate: null,
      linkVerified: false
    },
    {
      key: "tradition1",
      githubId: "1489287219",
      repoUrl: "https://github.com/ykm871201-design/tradition1",
      source: "https://github.com/ykm871201-design/tradition1/blob/claude/stoic-hopper-8mqb93/README.md",
      title: "\uC6B0\uB9AC \uC804\uD1B5\uB180\uC774\uD130",
      category: "\uAD50\uACFC \uC5F0\uACC4",
      platform: "\uC6F9",
      summary: "\uC737\uB180\uC774\xB7\uACE0\uB204\xB7\uD22C\uD638\xB7\uC0B0\uAC00\uC9C0\uB97C \uD63C\uC790 \uC5F0\uC2B5\uD558\uAC70\uB098 \uCE5C\uAD6C\uC640 \uACA8\uB8EC\uB2E4.",
      tags: [
        "\uC804\uD1B5\uB180\uC774",
        "\uC138\uC2DC \uD48D\uC18D",
        "\uCC3D\uCCB4",
        "\uAC1C\uC778",
        "\uBAA8\uB460",
        "QR"
      ],
      tip: null,
      status: "draft",
      launchUrlCandidate: null,
      linkVerified: false
    },
    {
      key: "grimpan",
      githubId: "1452459458",
      repoUrl: "https://github.com/ykm871201-design/grimpan",
      source: "https://github.com/ykm871201-design/grimpan/blob/main/README.md",
      title: "\uC6B0\uB9AC\uBC18 \uADF8\uB9BC\uD310",
      category: "\uAD50\uACFC \uC5F0\uACC4",
      platform: "\uC6F9",
      summary: "\uD559\uC0DD \uADF8\uB9BC\uC744 \uD55C \uD654\uBA74\uC5D0 \uBAA8\uC544 \uD568\uAED8 \uAC10\uC0C1\uD558\uACE0 \uB313\uAE00\uB85C \uB290\uB08C\uC744 \uB098\uB208\uB2E4.",
      tags: [
        "\uBBF8\uC220",
        "\uD611\uB3D9\uD654",
        "\uC791\uD488 \uAC10\uC0C1",
        "\uB313\uAE00",
        "\uD0DC\uBE14\uB9BF",
        "QR"
      ],
      tip: "\uD559\uB144 \uACF5\uD1B5 \uB3C4\uAD6C\uB85C\uB3C4 \uD45C\uC2DC\uD55C\uB2E4.",
      status: "draft",
      launchUrlCandidate: null,
      linkVerified: false
    },
    {
      key: "wordmon",
      githubId: "1479046229",
      repoUrl: "https://github.com/ykm871201-design/wordmon",
      source: "https://github.com/ykm871201-design/wordmon/blob/main/README.md",
      title: "\uC6CC\uB4DC\uBAAC",
      category: "\uC790\uC728 \uD559\uC2B5",
      platform: "\uC6F9",
      summary: "\uBAAC\uC2A4\uD130\uB97C \uBAA8\uC73C\uBA70 \uC54C\uD30C\uBCB3\xB7\uD30C\uB2C9\uC2A4\xB7\uC601\uC5B4 \uB2E8\uC5B4\uB97C \uB4E3\uACE0 \uB9D0\uD55C\uB2E4.",
      tags: [
        "\uC601\uC5B4",
        "\uC720\uC544",
        "\uCD08\uB4F1 1\uD559\uB144",
        "\uD30C\uB2C9\uC2A4",
        "PWA"
      ],
      tip: "6\uC138\xB7\uCD08\uB4F1 1\uD559\uB144 \uB300\uC0C1 \uC601\uC5B4 \uB180\uC774. \uC815\uADDC \uC601\uC5B4 \uB2E8\uC6D0 \uC5F0\uACB0\uC740 \uBCF4\uB958\uD55C\uB2E4.",
      status: "draft",
      launchUrlCandidate: null,
      linkVerified: false
    },
    {
      key: "class-item",
      githubId: "1471153707",
      repoUrl: "https://github.com/ykm871201-design/class-item",
      source: "https://github.com/ykm871201-design/class-item/blob/main/README.md",
      title: "\uAD50\uC2E4 \uB3C4\uAD6C",
      category: "\uD559\uAE09 \uC6B4\uC601",
      platform: "Windows",
      summary: "\uD070 \uAE00\uC528 \uCE60\uD310, \uD0C0\uC774\uBA38, \uC790\uB9AC \uBC30\uCE58, \uBC1C\uD45C\uC790 \uBF51\uAE30\uB97C \uD55C\uACF3\uC5D0\uC11C \uC0AC\uC6A9\uD55C\uB2E4.",
      tags: [
        "\uC804 \uD559\uB144",
        "\uC218\uC5C5 \uC9C4\uD589",
        "\uD0C0\uC774\uBA38",
        "\uC790\uB9AC \uBC30\uCE58",
        "\uBC1C\uD45C"
      ],
      tip: null,
      status: "draft",
      launchUrlCandidate: null,
      linkVerified: false
    },
    {
      key: "class-mate",
      githubId: "1473984895",
      repoUrl: "https://github.com/ykm871201-design/class-mate",
      source: "https://github.com/ykm871201-design/class-mate/blob/main/README.md",
      title: "\uD559\uAE09 \uD3B8\uC131 \uB3C4\uC6B0\uBBF8",
      category: "\uAD50\uBB34 \uC5C5\uBB34",
      platform: "Windows",
      summary: "\uD559\uC0DD \uD2B9\uC131\uACFC \uAD00\uACC4, \uBC18\uBCC4 \uC778\uC6D0 \uC870\uAC74\uC744 \uACE0\uB824\uD574 \uB2E4\uC74C \uD559\uB144\uB3C4 \uBC18\uC744 \uD3B8\uC131\uD55C\uB2E4.",
      tags: [
        "\uD559\uB144 \uB9D0",
        "\uBC18 \uD3B8\uC131",
        "Class Mate"
      ],
      tip: null,
      status: "draft",
      launchUrlCandidate: null,
      linkVerified: false
    },
    {
      key: "school-save",
      githubId: "1485362619",
      repoUrl: "https://github.com/ykm871201-design/school-save",
      source: "https://github.com/ykm871201-design/school-save/blob/main/saenggibu-helper/README.txt",
      title: "\uC6B0\uB9AC\uBC18 \uC0DD\uAE30\uBD80 \uB3C4\uC6B0\uBBF8",
      category: "\uAD50\uBB34 \uC5C5\uBB34",
      platform: "Windows",
      summary: "\uAD50\uACFC\xB7\uCC3D\uCCB4\xB7\uD589\uB3D9\uD2B9\uC131 \uBC0F \uC885\uD569\uC758\uACAC\uC744 \uC791\uC131\uD558\uACE0 \uB098\uC774\uC2A4 \uC785\uB825\uC744 \uB3D5\uB294\uB2E4.",
      tags: [
        "\uC0DD\uD65C\uAE30\uB85D\uBD80",
        "\uD3C9\uAC00",
        "\uB098\uC774\uC2A4"
      ],
      tip: null,
      status: "draft",
      launchUrlCandidate: null,
      linkVerified: false
    },
    {
      key: "YTcutter",
      githubId: "1426300008",
      repoUrl: "https://github.com/ykm871201-design/YTcutter",
      source: "https://github.com/ykm871201-design/YTcutter/blob/main/README.md",
      title: "YT Cutter",
      category: "\uC218\uC5C5 \uC900\uBE44",
      platform: "Windows",
      summary: "\uC601\uC0C1\uC5D0\uC11C \uC218\uC5C5\uC5D0 \uD544\uC694\uD55C \uAD6C\uAC04\uC744 \uC798\uB77C \uC800\uC7A5\uD55C\uB2E4.",
      tags: [
        "\uC601\uC0C1 \uD3B8\uC9D1",
        "\uC218\uC5C5 \uC790\uB8CC"
      ],
      tip: "\uBCF8\uC778 \uC18C\uC720\uC774\uAC70\uB098 \uB2E4\uC6B4\uB85C\uB4DC \uBC0F \uD3B8\uC9D1 \uAD8C\uD55C\uC774 \uC788\uB294 \uC601\uC0C1\uC5D0\uB9CC \uC0AC\uC6A9\uD558\uB3C4\uB85D \uC548\uB0B4\uD55C\uB2E4.",
      status: "draft",
      launchUrlCandidate: null,
      linkVerified: false
    },
    {
      key: "autohotpoe2",
      githubId: "1504130463",
      repoUrl: "https://github.com/ykm871201-design/autohotpoe2",
      source: "https://github.com/ykm871201-design/autohotpoe2/blob/main/README.md",
      title: "Macro Switch",
      category: "\uC81C\uC678",
      platform: "Windows",
      summary: "Windows\uC6A9 \uB9E4\uD06C\uB85C \uAD00\uB9AC \uD504\uB85C\uADF8\uB7A8\uC774\uB2E4.",
      tags: [
        "\uC77C\uBC18 \uC720\uD2F8\uB9AC\uD2F0"
      ],
      tip: "\uAD50\uC721\uC6A9 \uC6A9\uB3C4\uAC00 \uBA85\uC2DC\uB418\uC9C0 \uC54A\uC544 \uAE30\uBCF8 \uC81C\uC678\uD55C\uB2E4. \uC7AC\uB3D9\uAE30\uD654\uD574\uB3C4 \uC790\uB3D9 \uACF5\uAC1C\uD558\uC9C0 \uC54A\uB294\uB2E4.",
      status: "excluded",
      launchUrlCandidate: null,
      linkVerified: false
    }
  ],
  placements: [
    {
      appKey: "nopim",
      grade: 3,
      semester: 2,
      subject: "\uAD6D\uC5B4",
      edition: null,
      publisher: null,
      book: null,
      unit: "4. \uC11C\uB85C \uC874\uC911\uD558\uBA70 \uB300\uD654\uD574\uC694",
      lessonStart: 3,
      lessonEnd: 4,
      activity: "\uD65C\uB3D9 4",
      pages: "184~187\uCABD(\uBB38\uD56D \uADFC\uAC70)",
      topic: "\uC0C1\uD669\uC5D0 \uC54C\uB9DE\uC740 \uB192\uC784 \uD45C\uD604 \uACE0\uB974\uAE30",
      stage: "\uC801\uC6A9",
      lessonTip: "\uBB38\uC81C\uB97C \uD47C \uB4A4 \uB204\uAD6C\uB97C \uB192\uC778 \uD45C\uD604\uC778\uC9C0 \uBAA8\uB460\uC5D0\uC11C \uC124\uBA85\uD558\uAC8C \uD55C\uB2E4.",
      evidence: "README\uC5D0 3\uD559\uB144 2\uD559\uAE30 4\uB2E8\uC6D0 3~4\uCC28\uC2DC \uD65C\uB3D9 4 \uBA85\uC2DC. 184~187\uCABD\uC740 \uBB38\uD56D\uC758 \uB0B4\uC6A9 \uADFC\uAC70.",
      otherSource: null,
      reviewed: false
    },
    {
      appKey: "nopimgame",
      grade: 3,
      semester: 2,
      subject: "\uAD6D\uC5B4",
      edition: null,
      publisher: null,
      book: "\uAD6D\uC5B4 \uB098",
      unit: "4. \uC11C\uB85C \uC874\uC911\uD558\uBA70 \uB300\uD654\uD574\uC694",
      lessonStart: null,
      lessonEnd: null,
      activity: null,
      pages: "210\uCABD",
      topic: "\uB192\uC784\uC758 \uB73B\uC774 \uC788\uB294 \uB0B1\uB9D0 \uC775\uD788\uAE30",
      stage: "\uC5F0\uC2B5",
      lessonTip: "\uC9DD\uC744 \uCC3E\uC744 \uB54C\uB9C8\uB2E4 \uB192\uC784\uB9D0\uC744 \uB123\uC5B4 \uD55C \uBB38\uC7A5\uC529 \uB9D0\uD558\uAC8C \uD55C\uB2E4.",
      evidence: "README\uC5D0 \uD559\uAE30\xB7\uB2E8\uC6D0\xB7\uAD8C\xB7\uCABD\uC218 \uBA85\uC2DC. \uCC28\uC2DC \uBC88\uD638\uB294 \uBBF8\uD655\uC778.",
      otherSource: null,
      reviewed: false
    },
    {
      appKey: "tamhum",
      grade: 3,
      semester: 2,
      subject: "\uAD6D\uC5B4",
      edition: null,
      publisher: null,
      book: null,
      unit: "5. \uC0AC\uC804\uC73C\uB85C \uC5EC\uB294 \uC138\uC0C1",
      lessonStart: null,
      lessonEnd: null,
      activity: null,
      pages: null,
      topic: "\uB0AF\uC120 \uB0B1\uB9D0\uC744 \uB9CC\uB0AC\uC744 \uB54C \uC0AC\uC804\uC774 \uD544\uC694\uD55C \uC774\uC720 \uCC3E\uAE30",
      stage: "\uB3C4\uC785",
      lessonTip: "\uD0D0\uD5D8 \uD6C4 \uB73B\uC744 \uC54C\uC544\uB0B4\uB294 \uB370 \uC0AC\uC804\uC774 \uB3C4\uC6C0\uC774 \uB41C \uB0B1\uB9D0 \uD55C \uAC1C\uB97C \uC18C\uAC1C\uD55C\uB2E4. \uC885\uD569 \uBAA8\uD5D8\uC740 20~25\uBD84\uC744 \uBAA9\uD45C\uB85C \uC124\uACC4\uB410\uB2E4.",
      evidence: "README\uC5D0 3\uD559\uB144 \uAD6D\uC5B4 5\uB2E8\uC6D0 \uB3C4\uC785 \uBA85\uC2DC. 2\uD559\uAE30\uC640 \uB2E8\uC6D0\uBA85\uC740 \uBCC4\uB3C4 \uB2E8\uC6D0 \uC790\uB8CC\uB97C \uB300\uC870\uD55C \uD6C4\uBCF4.",
      otherSource: "https://github.com/ykm871201-design/school-save/blob/main/saenggibu-helper/bank/21_\uB2E8\uC6D0_\uAD6D\uC5B4_3-4\uD559\uB144.txt",
      reviewed: false
    },
    {
      appKey: "math",
      grade: 3,
      semester: 2,
      subject: "\uC218\uD559",
      edition: null,
      publisher: null,
      book: null,
      unit: "5. \uB4E4\uC774\uC640 \uBB34\uAC8C",
      lessonStart: null,
      lessonEnd: null,
      activity: null,
      pages: "132~133\uCABD",
      topic: "\uB4E4\uC774\uC640 \uBB34\uAC8C\uC758 \uB367\uC148\xB7\uBE84\uC148\uACFC \uB2E8\uC704 \uBCC0\uD658",
      stage: "\uC815\uB9AC",
      lessonTip: "\uB367\uC148\xB7\uBE84\uC148\uC744 \uC775\uD78C \uB4A4 \uB180\uC774\uB97C \uD558\uACE0, \uBAA8\uC740 \uCE74\uB4DC \uC911 \uB450 \uC7A5\uC758 \uC591\uC774 \uC65C \uAC19\uC740\uC9C0 \uC124\uBA85\uD558\uAC8C \uD55C\uB2E4.",
      evidence: "README\uC5D0 \uD559\uAE30\xB7\uB2E8\uC6D0\xB7\uCABD\uC218 \uBA85\uC2DC. \uC815\uB9AC \uD65C\uB3D9\uC740 \uCD94\uCC9C\uC774\uBA70 \uCC28\uC2DC \uBC88\uD638\uC640 \uCD9C\uD310\uC0AC\uB294 \uBBF8\uD655\uC778.",
      otherSource: null,
      reviewed: false
    },
    {
      appKey: "tradition1",
      grade: 3,
      semester: 2,
      subject: "\uC0AC\uD68C",
      edition: null,
      publisher: null,
      book: null,
      unit: null,
      lessonStart: null,
      lessonEnd: null,
      activity: null,
      pages: null,
      topic: "\uC61B\uB0A0\uACFC \uC624\uB298\uB0A0\uC758 \uC138\uC2DC \uD48D\uC18D \uC54C\uC544\uBCF4\uAE30",
      stage: "\uCCB4\uD5D8",
      lessonTip: "\uC124\uB0A0\uC758 \uC737\uB180\uC774\uB97C \uCCB4\uD5D8\uD55C \uB4A4 \uAC00\uC871\uACFC \uD568\uAED8\uD558\uB294 \uC624\uB298\uB0A0\uC758 \uB180\uC774\uC640 \uBE44\uAD50\uD55C\uB2E4.",
      evidence: "README\uC5D0 3\uD559\uB144 \uBC0F \uB180\uC774 \uC885\uB958 \uBA85\uC2DC. 2\uD559\uAE30 \uC0AC\uD68C \uC5F0\uACC4\uB294 \uD3C9\uAC00\uC601\uC5ED \uC790\uB8CC\uC5D0 \uADFC\uAC70\uD55C \uCD94\uCC9C.",
      otherSource: "https://github.com/ykm871201-design/school-save/blob/main/saenggibu-helper/bank/26_\uD3C9\uAC00\uC601\uC5ED_3\uD559\uB144_2\uD559\uAE30.txt",
      reviewed: false
    },
    {
      appKey: "grimpan",
      grade: 3,
      semester: 2,
      subject: "\uBBF8\uC220",
      edition: null,
      publisher: null,
      book: null,
      unit: null,
      lessonStart: null,
      lessonEnd: null,
      activity: null,
      pages: null,
      topic: "\uB9C8\uC744 \uC9C0\uB3C4 \uB9CC\uB4E4\uAE30",
      stage: "\uD45C\uD604",
      lessonTip: "\uD559\uC0DD\uB9C8\uB2E4 \uB9C8\uC744\uC758 \uD55C \uC7A5\uC18C\uB97C \uADF8\uB824 \uC81C\uCD9C\uD558\uACE0, \uBAA8\uC544 \uBCF8 \uADF8\uB9BC\uC744 \uBC14\uD0D5\uC73C\uB85C \uC7A5\uC18C\uC758 \uC704\uCE58\uB97C \uC774\uC57C\uAE30\uD55C\uB2E4.",
      evidence: "\uAE30\uB2A5\uC744 \uBC14\uD0D5\uC73C\uB85C \uD55C 3\uD559\uB144 2\uD559\uAE30 \uD65C\uC6A9 \uC81C\uC548. \uD3C9\uAC00\uC601\uC5ED \uC790\uB8CC\uC5D0 \uC8FC\uC81C \uC218\uB85D.",
      otherSource: "https://github.com/ykm871201-design/school-save/blob/main/saenggibu-helper/bank/26_\uD3C9\uAC00\uC601\uC5ED_3\uD559\uB144_2\uD559\uAE30.txt",
      reviewed: false
    },
    {
      appKey: "grimpan",
      grade: 3,
      semester: 2,
      subject: "\uAD6D\uC5B4",
      edition: null,
      publisher: null,
      book: null,
      unit: "\uB9E4\uCCB4 \uB2E8\uC6D0. \uC628\uB77C\uC778 \uC0C1\uD669\uC5D0\uC11C \uAE00\uC744 \uC368\uC694",
      lessonStart: null,
      lessonEnd: null,
      activity: null,
      pages: null,
      topic: "\uC628\uB77C\uC778\uC5D0\uC11C \uC608\uC758\uB97C \uC9C0\uD0A4\uBA70 \uB313\uAE00 \uC4F0\uAE30",
      stage: "\uC801\uC6A9",
      lessonTip: "\uCE5C\uAD6C\uC758 \uC791\uD488\uC5D0\uC11C \uC778\uC0C1 \uAE4A\uC740 \uC810\uC744 \uAD6C\uCCB4\uC801\uC73C\uB85C \uD55C \uAC00\uC9C0 \uCC3E\uC544 \uB313\uAE00\uC744 \uC4F0\uACE0 \uD568\uAED8 \uC77D\uB294\uB2E4.",
      evidence: "\uAD6D\uC5B4 \uB2E8\uC6D0 \uC790\uB8CC\uB97C \uCC38\uACE0\uD55C \uC5F0\uACC4 \uC81C\uC548. \uC571 \uC790\uCCB4\uB294 \uD2B9\uC815 \uB2E8\uC6D0 \uC804\uC6A9\uC774 \uC544\uB2D8.",
      otherSource: "https://github.com/ykm871201-design/school-save/blob/main/saenggibu-helper/bank/21_\uB2E8\uC6D0_\uAD6D\uC5B4_3-4\uD559\uB144.txt",
      reviewed: false
    }
  ]
};

// server/seed.ts
var firstRelease = /* @__PURE__ */ new Set([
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
  "wordmon"
]);
function initialRelease() {
  const d = init();
  for (const item of d.items) {
    if (!firstRelease.has(item.draft.key) || !item.draft.linkVerified) continue;
    action(d, item.draft, "publish");
    item.live.date = "2026-12-21";
  }
  d.history = [];
  return d;
}
var extra = {
  nopim: [
    "nopim-marble",
    "\uC8FC\uC0AC\uC704\uB97C \uAD74\uB9AC\uACE0 \uC0C1\uD669\uC5D0 \uC54C\uB9DE\uC740 \uB192\uC784 \uD45C\uD604\uC744 \uACE8\uB77C\uC694.",
    "\uC120\uC0DD\uB2D8 \uD654\uBA74\uC5D0\uC11C \uBC29\uC744 \uC5F4\uACE0 \uBAA8\uB460\uC744 \uD3B8\uC131\uD558\uC138\uC694.",
    "\uC774 \uBB38\uC7A5\uC740 \uB204\uAD6C\uB97C \uB192\uC774\uACE0 \uC788\uB098\uC694?"
  ],
  math: [
    "snow-potion",
    "\uB4E4\uC774\uC640 \uBB34\uAC8C\uB97C \uACC4\uC0B0\uD574 \uAC19\uC740 \uC591\uC758 \uBB3C\uC57D \uCE74\uB4DC\uB97C \uBAA8\uC544\uC694.",
    "\uD63C\uC790 \uC5F0\uC2B5\uD558\uAC70\uB098 \uC218\uC5C5\uBC29\uC5D0\uC11C \uBAA8\uC744 \uCE74\uB4DC \uC218\uB97C \uC815\uD558\uC138\uC694.",
    "\uB2E8\uC704\uAC00 \uB2EC\uB77C\uB3C4 \uAC19\uC740 \uC591\uC784\uC744 \uC5B4\uB5BB\uAC8C \uC54C \uC218 \uC788\uB098\uC694?"
  ],
  tamhum: [
    "tamhum",
    "\uB0AF\uC120 \uB0B1\uB9D0\uC744 \uCC3E\uACE0 \uC0AC\uC804\uC5D0\uC11C \uB73B\uC744 \uD655\uC778\uD558\uBA70 \uBAA8\uD5D8\uD574\uC694.",
    "\uD65C\uB3D9 \uC2DC\uAC04\uC5D0 \uB9DE\uCDB0 \uD0D0\uD5D8 \uCF54\uC2A4\uB97C \uC120\uD0DD\uD558\uC138\uC694.",
    "\uBB38\uB9E5\uB9CC\uC73C\uB85C \uB73B\uC744 \uC9D0\uC791\uD558\uAE30 \uC5B4\uB824\uC6E0\uB358 \uB0B1\uB9D0\uC740 \uBB34\uC5C7\uC778\uAC00\uC694?"
  ],
  nopimgame: [
    "nopimgame",
    "\uCE74\uB4DC\uB97C \uB4A4\uC9D1\uC5B4 \uB0B1\uB9D0\uACFC \uB192\uC784\uB9D0\uC758 \uC9DD\uC744 \uCC3E\uC544\uC694.",
    "\uBC29\uC744 \uB9CC\uB4E4\uACE0 \uD559\uC0DD\uB4E4\uC774 QR\uB85C \uC785\uC7A5\uD558\uBA74 \uBAA8\uB460\uC744 \uD3B8\uC131\uD558\uC138\uC694.",
    "\uC5B4\uB5A4 \uC0C1\uD669\uC5D0\uC11C \uC774 \uB192\uC784\uB9D0\uC744 \uC0AC\uC6A9\uD560\uAE4C\uC694?"
  ],
  tradition1: [
    "tradition1",
    "\uC737\uB180\uC774, \uACE0\uB204, \uD22C\uD638, \uC0B0\uAC00\uC9C0\uB97C \uCE5C\uAD6C\uB4E4\uACFC \uC990\uACA8\uC694.",
    "\uB180\uC774\uB97C \uACE0\uB974\uACE0 \uD63C\uC790 \uC5F0\uC2B5\uD55C \uB4A4 \uBAA8\uB460\uC744 \uC9C0\uC5B4 \uBCF4\uC138\uC694.",
    "\uC608\uC804\uACFC \uC9C0\uAE08\uC758 \uBA85\uC808 \uB180\uC774\uC5D0\uB294 \uC5B4\uB5A4 \uACF5\uD1B5\uC810\uC774 \uC788\uB098\uC694?"
  ],
  grimpan: [
    "grimpan",
    "\uD568\uAED8 \uADF8\uB9B0 \uC791\uD488\uC744 \uBAA8\uC544 \uBCF4\uACE0 \uB313\uAE00\uB85C \uB290\uB08C\uC744 \uB098\uB220\uC694.",
    "\uC218\uC5C5\uBC29\uC744 \uB9CC\uB4E4\uACE0 \uADF8\uB9BC \uC8FC\uC81C\uC640 \uB313\uAE00 \uC4F0\uAE30 \uC57D\uC18D\uC744 \uC815\uD558\uC138\uC694.",
    "\uCE5C\uAD6C\uC758 \uADF8\uB9BC\uC5D0 \uC5B4\uB5A4 \uB290\uB08C\uC774 \uB2F4\uACA8 \uC788\uB098\uC694?"
  ],
  wordmon: ["wordmon-kappa", "\uBAAC\uC2A4\uD130\uB97C \uBAA8\uC73C\uBA70 \uC54C\uD30C\uBCB3\uACFC \uC601\uC5B4 \uB2E8\uC5B4\uB97C \uC775\uD600\uC694."]
};
function init() {
  const order = [
    "nopim",
    "math",
    "tamhum",
    "nopimgame",
    "tradition1",
    "grimpan",
    "wordmon"
  ];
  const apps = [...apps_seed_default.apps].sort(
    (a, b) => (order.indexOf(a.key) + 1 || 20) - (order.indexOf(b.key) + 1 || 20)
  );
  return {
    version: 0,
    profile: {
      name: "\uB3C4\uD2B8 \uAD50\uC2E4",
      nickname: "\uB3C4\uD2B8 \uC120\uC0DD\uB2D8",
      intro: "\uAD50\uC2E4\uC5D0\uC11C \uD544\uC694\uD574 \uC9C1\uC811 \uB9CC\uB4E0 \uC218\uC5C5 \uC571\uACFC \uAD50\uC0AC\uC6A9 \uB3C4\uAD6C\uB97C \uB098\uB215\uB2C8\uB2E4. \uC218\uC5C5\uC5D0 \uB9DE\uB294 \uC571\uC744 \uCC3E\uC544 \uC120\uC0DD\uB2D8\uB9CC\uC758 \uBC29\uC2DD\uC73C\uB85C \uD65C\uC6A9\uD574 \uBCF4\uC138\uC694.",
      github: "https://github.com/" + apps_seed_default.owner
    },
    history: [],
    books: [],
    items: apps.map((a) => {
      const e = extra[a.key], web = a.platform === "\uC6F9", verified = a.status !== "excluded";
      const url = web ? e ? "https://" + e[0] + ".vercel.app" : a.launchUrlCandidate || "" : a.repoUrl + "/releases/latest";
      const draft = {
        ...a,
        tags: [.../* @__PURE__ */ new Set([...a.tags, ...web ? ["\uD0DC\uBE14\uB9BF"] : ["PC"]])],
        common: a.key === "grimpan",
        target: a.key === "wordmon" ? 1 : null,
        summary: e?.[1] || a.summary,
        prep: e?.[2],
        question: e?.[3],
        minutes: a.key === "tamhum" ? "\uC885\uD569 \uBAA8\uD5D8 20~25\uBD84" : "",
        launchUrlCandidate: url,
        launchUrl: url,
        linkVerified: verified && (web ? !!e : ["class-mate", "class-item", "YTcutter", "school-save"].includes(
          a.key
        )),
        checked: verified && (web ? !!e : ["class-mate", "class-item", "YTcutter", "school-save"].includes(
          a.key
        )) ? "2026-12-21" : "",
        install: web ? "" : a.key === "YTcutter" ? "\uACF5\uC2DD \uB9B4\uB9AC\uC2A4\uC758 Assets\uC5D0\uC11C YTCutter.zip\uC744 \uBC1B\uC544 \uC555\uCD95\uC744 \uD480\uACE0 \uC2E4\uD589\uD558\uC138\uC694." : "\uACF5\uC2DD \uB9B4\uB9AC\uC2A4\uC758 Assets\uC5D0\uC11C Setup \uD30C\uC77C(.exe)\uC744 \uB0B4\uB824\uBC1B\uC544 \uC2E4\uD589\uD558\uACE0 \uC124\uCE58 \uC548\uB0B4\uB97C \uB530\uB974\uC138\uC694.",
        places: apps_seed_default.placements.filter((p) => p.appKey === a.key).map((p) => ({
          ...p,
          basis: ["tamhum", "tradition1", "grimpan"].includes(a.key) ? "\uAD50\uC0AC \uCD94\uCC9C" : "\uC571 \uC124\uBA85\uC5D0 \uBA85\uC2DC"
        }))
      };
      return { draft, status: a.status };
    })
  };
}

// server/sync.ts
import { createHash } from "node:crypto";
function suggest(repo, readme, release) {
  const excerpt = readme.slice(0, 3500);
  const text = excerpt.replace(/[*#_]/g, "").trim();
  const intro = text.split("\n").map((x) => x.trim()).filter((x) => x && !/^(http|!|\[|\||접속 주소)/.test(x));
  const school = /(?:초등(?:학교)?\s*|국어\s*|수학\s*)?([1-6])(?:학년\s*([12])?\s*학기?|[-–]([12])\b|학년)/.exec(
    text
  );
  const subject = text.match(
    /국어|사회|수학|음악|미술|체육|영어|과학|도덕|실과/
  )?.[0];
  const unit = text.match(/(\d+)단원(?:\s*[「『]([^」』]+)[」』])?/);
  const lesson = text.match(/(\d+)(?:[~\-～](\d+))?차시/);
  const stage = text.match(/도입|정리 활동|연습 활동/)?.[0].split(" ")[0];
  const place = {
    subject: subject || "",
    grade: school?.[1],
    semester: school?.[2] || school?.[3],
    unit: unit ? unit[1] + (unit[2] ? ". " + unit[2] : "\uB2E8\uC6D0") : "",
    lessonStart: lesson?.[1],
    lessonEnd: lesson?.[2],
    stage,
    evidence: excerpt.split("\n").filter((s) => /차시|학년|단원|학기/.test(s)).join("\n").slice(0, 450),
    basis: "\uC571 \uC124\uBA85\uC5D0 \uBA85\uC2DC"
  };
  const win = /Windows|윈도우|\.exe/i.test(excerpt);
  const launchUrlCandidate = okUrl(win ? release?.html_url : repo.homepage) || okUrl(text.match(/https:\/\/[\w.-]+\.vercel\.app\b/)?.[0]);
  const path = repo.name === "school-save" ? "saenggibu-helper/README.txt" : "README.md";
  return {
    title: intro[0]?.slice(0, 90) || repo.name,
    summary: repo.description || intro[1]?.slice(0, 200) || "",
    repoUrl: repo.html_url,
    source: repo.html_url + "/blob/" + repo.default_branch + "/" + path,
    category: win ? "\uC218\uC5C5 \uC900\uBE44" : "\uAD50\uACFC \uC218\uC5C5",
    platform: win ? "Windows" : "\uC6F9",
    tags: unique(repo.topics || []),
    launchUrlCandidate,
    places: subject ? [place] : [],
    excerpt: excerpt.slice(0, 850),
    release: release?.html_url || "",
    home: repo.homepage || ""
  };
}
async function sync(data, request = fetch) {
  const stats = { added: 0, changed: 0, skipped: 0, errors: [] };
  async function get(path, optional = false) {
    const r = await request("https://api.github.com/" + path, {
      headers: {
        "User-Agent": "dot-classroom",
        ...process.env.GH_READ_TOKEN ? { Authorization: "Bearer " + process.env.GH_READ_TOKEN } : {}
      },
      signal: AbortSignal.timeout(12e3)
    });
    if (optional && r.status === 404) return null;
    if (!r.ok) throw Error("GitHub HTTP " + r.status);
    return r.json();
  }
  for (let page = 1; ; page++) {
    let repos;
    try {
      repos = await get(
        "users/ykm871201-design/repos?per_page=100&page=" + page
      );
    } catch (e) {
      stats.errors.push(String(e));
      break;
    }
    for (const repo of repos) {
      if (repo.private || repo.owner.id !== 298563667 || repo.name.toLowerCase() === "dotclass")
        continue;
      const id = String(repo.id), old = data.items.find((i) => i.draft.githubId === id);
      if (old && ["archived", "excluded"].includes(old.status)) {
        stats.skipped++;
        continue;
      }
      const base = "repos/" + repo.full_name + "/";
      try {
        const [doc, rel] = await Promise.all([
          get(
            base + (repo.name === "school-save" ? "contents/saenggibu-helper/README.txt" : "readme"),
            true
          ),
          get(base + "releases/latest", true)
        ]);
        const candidate = suggest(
          repo,
          Buffer.from(doc?.content || "", "base64").toString(),
          rel
        );
        if (doc?.html_url) candidate.source = doc.html_url;
        const hash = createHash("sha256").update(JSON.stringify([candidate, doc?.sha, rel?.tag_name])).digest("hex");
        if (!old) {
          const { excerpt, release, home, ...fields } = candidate;
          data.items.unshift({
            draft: {
              ...fields,
              key: "gh-" + id,
              githubId: id,
              launchUrl: fields.launchUrlCandidate,
              linkVerified: false
            },
            status: "draft",
            hash,
            incoming: candidate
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

// server/site.ts
var env = process.env;
var owner = 298563667;
var maxDuration = 120;
var config = { api: { bodyParser: { sizeLimit: "3mb" } } };
var file = ".classroom.json";
function authString(value, key) {
  return createHmac("sha256", key).update(value).digest("hex");
}
function same(a, b) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
async function storage(local, write) {
  if (local) {
    let current;
    try {
      current = JSON.parse(readFileSync(file, "utf8"));
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
      current = init();
    }
    if (!write) return current;
    if (write.version !== current.version)
      throw Error("\uB2E4\uB978 \uBCC0\uACBD\uC774 \uC788\uC2B5\uB2C8\uB2E4. \uC0C8\uB85C\uACE0\uCE68\uD558\uC138\uC694.");
    write.version++;
    writeFileSync(file + ".tmp", JSON.stringify(write));
    renameSync(file + ".tmp", file);
    return write;
  }
  const key = env.SUPABASE_PUBLISHABLE_KEY;
  const secret = env.DOTCLASS_DB_KEY;
  if (!env.SUPABASE_URL && !key && !secret && !write) return initialRelease();
  if (!env.SUPABASE_URL || !key || !secret)
    throw Error("Supabase \uC124\uC815\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.");
  const url = env.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/rpc/dotclass_v1_store";
  const headers = {
    apikey: key,
    "Content-Type": "application/json"
  };
  async function rpc(next, revision) {
    const response = await fetch(url, {
      method: "POST",
      headers,
      cache: "no-store",
      body: JSON.stringify({
        p_key: secret,
        p_next: next,
        p_revision: revision
      })
    });
    if (!response.ok)
      throw Error("\uC790\uB8CC\uC2E4 \uC800\uC7A5\uC18C \uC751\uB2F5 \uC624\uB958 (" + response.status + ")");
    const result = await response.json();
    if (result.conflict) throw Error("\uB2E4\uB978 \uBCC0\uACBD\uC774 \uC788\uC2B5\uB2C8\uB2E4. \uC0C8\uB85C\uACE0\uCE68\uD558\uC138\uC694.");
    return result.payload;
  }
  if (write)
    return rpc({ ...write, version: write.version + 1 }, write.version);
  const data = await rpc(null, null);
  if (data) return data;
  try {
    return await rpc({ ...initialRelease(), version: 1 }, 0);
  } catch (err) {
    const after = await rpc(null, null);
    if (after) return after;
    throw err;
  }
}
async function handle(req, res, dev) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const send = (obj, status = 200) => {
    res.statusCode = status;
    res.end(JSON.stringify(obj));
  };
  const redirect = (url2) => {
    res.writeHead(302, { Location: url2 });
    res.end();
  };
  const local = !!dev, base = dev?.url || env.SITE_URL?.replace(/\/$/, "") || "https://dot-class.vercel.app", key = dev?.key || env.SESSION_SECRET || "";
  const url = new URL(req.url, "http://localhost"), op = url.searchParams.get("op");
  const cookies = Object.fromEntries(
    (req.headers.cookie || "").split(";").map((s) => s.trim().split("="))
  );
  const cookie = (name, value, max = 28800) => res.setHeader(
    "Set-Cookie",
    name + "=" + value + "; HttpOnly; SameSite=Lax; Path=/; Max-Age=" + max + (local ? "" : "; Secure")
  );
  const [until, sig] = String(cookies.dot || "").split(".");
  const admin = key.length >= 32 && +until > Date.now() && same(sig || "", authString(until + ":" + owner, key));
  const login = () => {
    const end = String(Date.now() + 288e5);
    cookie("dot", end + "." + authString(end + ":" + owner, key));
    redirect("/");
  };
  try {
    if (local && req.headers.host !== new URL(base).host)
      return send({ error: "\uC798\uBABB\uB41C \uD638\uC2A4\uD2B8" }, 403);
    if (op === "catalog")
      return send({
        data: catalog(await storage(local)),
        local: local && admin,
        admin
      });
    if (op === "login" || op === "callback") {
      if (local) {
        if (same(url.searchParams.get("key") || "", dev.key)) return login();
        return send(
          { error: "\uC2E4\uD589 \uCC3D\uC5D0 \uD45C\uC2DC\uB41C \uAD00\uB9AC\uC790 \uC8FC\uC18C\uB85C \uC811\uC18D\uD558\uC138\uC694." },
          403
        );
      }
      if (key.length < 32 || !env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || !base.startsWith("https://"))
        return send({ error: "\uB85C\uADF8\uC778 \uC124\uC815\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." }, 503);
      const redirect_uri = base + "/api/site?op=callback", client_id = env.GITHUB_CLIENT_ID;
      if (op === "login") {
        const state = randomBytes(32).toString("hex");
        cookie("oauth", state, 600);
        return redirect(
          "https://github.com/login/oauth/authorize?" + new URLSearchParams({ client_id, redirect_uri, state })
        );
      }
      if (!cookies.oauth || !same(cookies.oauth, url.searchParams.get("state") || ""))
        return send({ error: "\uB85C\uADF8\uC778\uC744 \uB2E4\uC2DC \uC2DC\uC791\uD558\uC138\uC694." }, 403);
      const token = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new URLSearchParams({
          client_id,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code: url.searchParams.get("code") || "",
          redirect_uri
        })
      }).then((r) => r.json());
      if (!token.access_token) return send({ error: "\uB85C\uADF8\uC778 \uC2E4\uD328" }, 403);
      const user = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: "Bearer " + token.access_token,
          "User-Agent": "dot-classroom"
        }
      }).then((r) => r.json());
      if (user.id !== owner) return send({ error: "\uAD00\uB9AC\uC790 \uC804\uC6A9\uC785\uB2C8\uB2E4." }, 403);
      return login();
    }
    if (!admin) return send({ error: "\uAD00\uB9AC\uC790 \uB85C\uADF8\uC778\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." }, 401);
    if (op === "admin") return send(await storage(local));
    if (req.method !== "POST" || req.headers.origin !== base || !req.headers["content-type"]?.startsWith("application/json"))
      return send({ error: "\uC798\uBABB\uB41C \uC694\uCCAD" }, 403);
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
        if (raw.length > 3e6) throw Error("\uC6A9\uB7C9 \uCD08\uACFC");
      }
      body = JSON.parse(raw);
    }
    if (op === "save") {
      validate(body);
      return send(await storage(local, body));
    }
    if (op === "sync") {
      const d = await storage(local);
      if (d.version !== body.version) throw Error("\uC0C8\uB85C\uACE0\uCE68\uD558\uC138\uC694.");
      const stats = await sync(d);
      return send({ stats, data: await storage(local, d) });
    }
    return send({}, 404);
  } catch (e) {
    send({ error: e.message || "\uCC98\uB9AC \uC2E4\uD328" }, 400);
  }
}
function handler(req, res) {
  return handle(req, res);
}
export {
  config,
  handler as default,
  handle,
  maxDuration
};
