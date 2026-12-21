import { useState as state } from "react";
import Papa from "papaparse";
import {
  App,
  Data,
  Fields,
  Item,
  action,
  bookName,
  join,
  label,
  okUrl,
  stages,
  tools,
  validate,
} from "./model";
import { Detail, Out, Modal, api } from "./main";
import { Pixel } from "./art";
import { Plus, ArrowLeft, Download, RefreshCw } from "lucide-react";
const clone = structuredClone;
const id = () => crypto.randomUUID();
const tabs = [
  "검토 대기",
  "공개 중",
  "보관·제외",
  "교과서 관리",
  "설정·백업",
  "변경 이력",
];
const ops: Fields = {
  save: "초안 저장",
  publish: "공개",
  archive: "보관",
  exclude: "제외",
  restore: "복원",
  hide: "공개 취소",
};
const defaults = {
  year: "",
  grade: "",
  semester: "",
  subject: "",
  type: "",
  publisher: "",
  author: "",
  edition: "",
  book: "",
};
const headers = [
  "교육과정",
  "학년",
  "학기",
  "과목",
  "구분",
  "출판사",
  "저자",
  "판본",
  "권",
  "단원",
  "차시",
  "차시명",
];
const example = [
  [
    "2022",
    "3",
    "2",
    "국어",
    "검정",
    "예시출판사",
    "예시저자",
    "1판",
    "나",
    "4. 대화",
    "3",
    "말하기 연습",
  ],
];
function download(name: string, text: string) {
  const url = URL.createObjectURL(
    new Blob([text], {
      type: name.endsWith("csv")
        ? "text/csv;charset=utf-8"
        : "application/json",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function identity(b: Fields) {
  return JSON.stringify(
    Object.keys(defaults).map((k) => String(b[k] || "").trim()),
  );
}
function importRows(rows: string[][], source: Fields[]) {
  const books = clone(source),
    errors: string[] = [];
  let added = 0,
    skip = 0;
  if (rows.shift()?.join() !== headers.join())
    return {
      books,
      errors: ["첫 줄은 예시 CSV와 같아야 합니다."],
      added,
      skip,
    };
  rows.forEach((row, i) => {
    const vals = row.map((t) => t.trim()),
      [, g, s, sub, , pub, , , , unit, no, name] = vals;
    if (
      row.length !== 12 ||
      !/^[1-6]$/.test(g) ||
      !/^[12]$/.test(s) ||
      !sub ||
      !pub ||
      !unit ||
      (no && (!/^\d+$/.test(no) || +no < 1 || +no > 500)) ||
      (!no && name)
    ) {
      errors.push(i + 2 + "행의 학년·학기·과목·출판사·단원·차시를 확인하세요.");
      return;
    }
    const meta = Object.fromEntries(
      Object.keys(defaults).map((k, i) => [k, vals[i]]),
    );
    let b = books.find((x) => identity(x) === identity(meta));
    if (!b) {
      b = { ...meta, units: [], id: id(), public: false };
      books.push(b);
    }
    let u = b.units.find((u: Fields) => u.name === unit);
    if (!u) {
      u = { name: unit, lessons: [] };
      b.units.push(u);
    } else if (!no || u.lessons.some((l: Fields) => +l.no === +no)) {
      skip++;
      return;
    }
    if (no) u.lessons.push({ no, name });
    added++;
  });
  return { books, errors, added, skip };
}
type Props = {
  data: Data;
  save: (d: Data, synced?: boolean) => Promise<Data>;
  exit: () => void;
  local: boolean;
  offline: boolean;
};
export function Manager({ data, save, exit, local, offline }: Props) {
  const [tab, set] = state(0),
    [app, edit] = state<App>(),
    [book, editBook] = state<Fields>(),
    [site, profile] = state(data.profile),
    [review, check] = state(false),
    [busy, lock] = state(false),
    [msg, note] = state(""),
    [csv, stage] = state<ReturnType<typeof importRows>>(),
    [filter, find] = state("");
  const item = data.items.find((i) => i.draft.key === app?.key);
  async function run(fn: () => Promise<string>) {
    lock(true);
    note("");
    try {
      note(await fn());
    } catch (e: any) {
      note(e.message);
      alert(e.message);
    } finally {
      lock(false);
    }
  }
  function commit(change: (d: Data) => void, after?: () => void) {
    run(async () => {
      const d = clone(data);
      change(d);
      await save(d);
      after?.();
      return "저장했습니다.";
    });
  }
  function op(a: App, type: string) {
    if (
      !["publish", "save", "restore"].includes(type) &&
      !confirm(a.title + " 앱을 " + ops[type] + "할까요?")
    )
      return;
    commit(
      (d) => action(d, a, type),
      () => {
        edit(undefined);
        check(false);
        set(
          type === "publish"
            ? 1
            : type === "archive" || type === "exclude"
              ? 2
              : 0,
        );
      },
    );
  }
  function input(
    o: Fields,
    k: string,
    text: string,
    update: (n: any) => void,
    options?: any[],
    kind = "text",
  ) {
    const patch = (v: any) =>
      update({
        ...o,
        [k]: v,
        ...(k === "launchUrl"
          ? { linkVerified: false, checked: "" }
          : k === "studentUrl"
            ? { studentVerified: false }
            : k === "linkVerified"
              ? { checked: v ? new Date().toISOString().slice(0, 10) : "" }
              : {}),
      });
    return (
      <label key={k} className={kind === "area" ? "full" : ""}>
        {text}{" "}
        {options ? (
          <select value={o[k] || ""} onChange={(e) => patch(e.target.value)}>
            <option value="">선택</option>
            {options.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        ) : kind === "area" ? (
          <textarea
            value={o[k] || ""}
            onChange={(e) => patch(e.target.value)}
          />
        ) : kind === "check" ? (
          <input
            type="checkbox"
            checked={!!o[k]}
            onChange={(e) => patch(e.target.checked)}
          />
        ) : (
          <input
            type={kind}
            value={o[k] ?? ""}
            onChange={(e) => patch(e.target.value)}
          />
        )}
      </label>
    );
  }
  function fields(o: Fields, labels: Fields, update: (n: any) => void) {
    return Object.entries(labels).map(([k, v]) =>
      input(
        o,
        k,
        typeof v === "string" ? v : v[0],
        update,
        typeof v === "string" ? undefined : v[1],
        typeof v === "string" ? undefined : v[2],
      ),
    );
  }
  const changePlace = (idx: number, o: Fields) =>
    edit({ ...app!, places: app!.places.map((v, i) => (i === idx ? o : v)) });
  function link(p: Fields, k: string) {
    const b = data.books.find((b) => b.id === k);
    return {
      ...p,
      ...Object.fromEntries(
        Object.keys(defaults).map((key) => [key, b?.[key] || ""]),
      ),
      bookId: k,
      unit: "",
      lessonStart: "",
      lessonEnd: "",
      pages: "",
      activity: "",
      basis: "교사 추천",
      evidence: "",
      otherSource: "",
    };
  }
  const listed = data.items
    .filter((i) =>
      tab === 0
        ? i.status === "draft" || i.incoming
        : tab === 1
          ? !!i.live
          : ["excluded", "archived"].includes(i.status),
    )
    .filter(
      (i) => i.draft.title.includes(filter) || i.draft.key.includes(filter),
    );
  const textbook = (b: Fields) => label(b) + " · " + bookName(b);
  const saveBook = () =>
    commit(
      (d) => {
        const b = clone(book!);
        if (
          !b.grade ||
          !b.semester ||
          !b.publisher.trim() ||
          !b.subject.trim() ||
          d.books.some((x) => x.id !== b.id && identity(x) === identity(b))
        )
          throw Error("학년·학기·과목·출판사 또는 중복 판본을 확인하세요.");
        const units = b.outline
          .split("\n")
          .filter((s: string) => s.trim())
          .map((s: string) => {
            const [name, ...lessons] = s.split("|").map((t) => t.trim());
            if (!name) throw Error("단원 이름이 필요합니다.");
            return {
              name,
              lessons: lessons.filter(Boolean).map((l) => {
                const [n, ...desc] = l.split(":");
                if (!/^\d+$/.test(n) || +n < 1 || +n > 500)
                  throw Error("차시 번호를 확인하세요.");
                return { no: String(+n), name: desc.join(":") };
              }),
            };
          });
        if (
          new Set(units.map((u: Fields) => u.name)).size !== units.length ||
          units.some(
            (u: Fields) =>
              new Set(u.lessons.map((l: Fields) => l.no)).size !==
              u.lessons.length,
          )
        )
          throw Error("중복 단원 또는 차시입니다.");
        delete b.outline;
        b.units = units;
        const old = d.books.find((x) => x.id === b.id);
        if (old) {
          for (const i of d.items)
            for (const a of [i.draft, i.live])
              if (
                a?.places.some(
                  (p) =>
                    p.bookId === b.id &&
                    (!units.find((u: Fields) => u.name === p.unit) ||
                      identity(old) !== identity(b) ||
                      (a === i.live && !b.public)),
                )
              )
                throw Error(
                  "연결된 교과서입니다. 판본을 복사하거나 먼저 수업 연결을 변경하세요.",
                );
          Object.assign(old, b);
        } else d.books.push(b);
        d.history.unshift({
          time: new Date().toISOString(),
          title: textbook(b),
          op: "교과서 저장",
        });
      },
      () => editBook(undefined),
    );
  function loadBook(b: Fields, copy = false) {
    editBook({
      ...b,
      ...(copy
        ? { id: id(), public: false, edition: b.edition + " 복사본" }
        : {}),
      outline: b.units
        .map((u: Fields) =>
          [u.name, ...u.lessons.map((l: Fields) => l.no + ":" + l.name)].join(
            " | ",
          ),
        )
        .join("\n"),
    });
  }
  return (
    <main>
      <div className="row end wrap">
        <h2>자료실 관리</h2>
        <button onClick={exit}>
          <ArrowLeft size={17} />
          자료실 보기
        </button>
      </div>
      {local && (
        <p className="muted">
          {offline
            ? "파일 미리보기 · 이 브라우저에만 저장됩니다. GitHub 동기화는 서버 실행 후 사용할 수 있습니다."
            : "로컬 관리자 · 자료실 미리보기에서 초안도 볼 수 있습니다."}
        </p>
      )}
      <div className="row tabs wrap">
        {tabs.map((t, i) => (
          <button
            key={t}
            className={i === tab ? "green" : ""}
            onClick={() => {
              set(i);
              note("");
              stage(undefined);
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {msg && (
        <div className="notice" role="status">
          {msg}
        </div>
      )}
      <div className="panel">
        {tab < 3 ? (
          <>
            <div className="row wrap">
              <button
                className="yellow"
                disabled={busy}
                onClick={() =>
                  edit({
                    key: id(),
                    title: "",
                    summary: "",
                    platform: "웹",
                    category: "교과 수업",
                    tags: [],
                    places: [],
                  })
                }
              >
                <Plus size={18} />앱 추가
              </button>
              {!offline && (
                <button
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      const { stats, data: d } = await api("sync", {
                        version: data.version,
                      });
                      await save(d, true);
                      set(0);
                      return (
                        "신규 " +
                        stats.added +
                        " · 변경 " +
                        stats.changed +
                        " · 건너뜀 " +
                        stats.skipped +
                        " · 오류 " +
                        stats.errors.length +
                        " " +
                        stats.errors.join(", ") +
                        (stats.errors.length ? " 잠시 후 다시 가져오세요." : "")
                      );
                    })
                  }
                >
                  <RefreshCw size={17} />
                  {busy ? "처리 중…" : "GitHub에서 가져오기"}
                </button>
              )}
              <div className="grow">
                <input
                  value={filter}
                  placeholder="앱 이름 검색"
                  onChange={(e) => find(e.target.value)}
                />
              </div>
            </div>
            <p>
              {tabs[tab]} {listed.length}개
            </p>
            {listed.map((i) => (
              <div className="adminItem row wrap" key={i.draft.key}>
                <Pixel id={i.draft.key} />
                <div className="grow">
                  <strong>{i.draft.title}</strong>
                  <div className="muted">
                    {join([
                      i.draft.category,
                      i.incoming ? "GitHub 변경 후보" : "",
                      i.live
                        ? i.status === "draft"
                          ? "수정 대기 · 기존 공개본 유지"
                          : "공개 중"
                        : "",
                      i.status === "excluded" ? "제외" : "",
                    ])}
                  </div>
                </div>
                {tab === 2 ? (
                  <button onClick={() => op(i.draft, "restore")}>복원</button>
                ) : (
                  <>
                    <button onClick={() => edit(clone(i.draft))}>
                      검토·수정
                    </button>
                    {i.live && (
                      <button onClick={() => op(i.draft, "hide")}>
                        공개 취소
                      </button>
                    )}
                    <button onClick={() => op(i.draft, "archive")}>보관</button>
                    <button onClick={() => op(i.draft, "exclude")}>제외</button>
                  </>
                )}
              </div>
            ))}
          </>
        ) : tab === 3 ? (
          <>
            <div className="row wrap">
              <button
                className="yellow"
                onClick={() =>
                  editBook({
                    ...defaults,
                    id: id(),
                    outline: "",
                    public: false,
                  })
                }
              >
                교과서 추가
              </button>
              <button
                onClick={() =>
                  download(
                    "교과서-예시.csv",
                    "\ufeff" + Papa.unparse([headers, ...example]),
                  )
                }
              >
                예시 CSV
              </button>
              <label className="btn">
                CSV 불러오기
                <input
                  type="file"
                  hidden
                  accept=".csv"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const result = Papa.parse<string[]>(await file.text(), {
                        skipEmptyLines: true,
                      });
                      stage(importRows(result.data, data.books));
                    }
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            {csv && (
              <div className="box">
                <h3>
                  추가 {csv.added}행 · 중복 {csv.skip}행 · 오류{" "}
                  {csv.errors.length}행
                </h3>
                <div className="log">
                  {csv.errors.join("\n") || csv.books.map(textbook).join("\n")}
                </div>
                <button
                  disabled={busy || !!csv.errors.length || !csv.added}
                  onClick={() =>
                    commit(
                      (d) => (d.books = csv.books),
                      () => stage(undefined),
                    )
                  }
                >
                  일괄 등록
                </button>{" "}
                <button onClick={() => stage(undefined)}>취소</button>
              </div>
            )}
            {data.books.map((b) => (
              <div className="adminItem row wrap" key={b.id}>
                <div className="grow">
                  {textbook(b)} · {b.public ? "공개" : "검토 대기"}
                </div>
                <button onClick={() => loadBook(b)}>편집</button>
                <button onClick={() => loadBook(b, true)}>판본 복사</button>
              </div>
            ))}
          </>
        ) : tab === 4 ? (
          <>
            <h3>홈페이지 설정</h3>
            <div className="editgrid">
              {fields(
                site,
                {
                  name: "사이트 이름",
                  nickname: "닉네임",
                  github: "GitHub 주소",
                  intro: ["소개", null, "area"],
                },
                profile,
              )}
            </div>
            <button
              className="green"
              onClick={() => commit((d) => (d.profile = site))}
            >
              설정 저장
            </button>
            <h3>자료 이전</h3>
            <div className="row wrap">
              <button
                onClick={() =>
                  download("dot-classroom.json", JSON.stringify(data, null, 2))
                }
              >
                <Download size={16} />
                JSON 백업
              </button>
              <label className="btn">
                백업 복원
                <input
                  hidden
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (
                      file &&
                      confirm(
                        "현재 자료와 공개 상태 전체를 백업본으로 교체할까요?",
                      )
                    )
                      run(async () => {
                        const d = JSON.parse(await file.text());
                        validate(d);
                        d.version = data.version;
                        await save(d);
                        profile(d.profile);
                        return "복원했습니다.";
                      });
                  }}
                />
              </label>
              {!offline && (
                <button
                  onClick={async () => {
                    await api("logout", {});
                    location.reload();
                  }}
                >
                  로그아웃
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            {!data.history.length && "아직 변경 이력이 없습니다."}
            {data.history.map((h, i) => (
              <p key={i}>
                {new Date(h.time).toLocaleString("ko-KR")}　{h.title} ·{" "}
                {ops[h.op] || h.op}
              </p>
            ))}
          </>
        )}
      </div>
      {app && (
        <Modal
          wide
          close={() => {
            edit(undefined);
            check(false);
          }}
        >
          {review ? (
            <>
              <Detail a={app} />
              <div className="row wrap">
                <button onClick={() => check(false)}>편집으로 돌아가기</button>
                <button
                  disabled={busy}
                  className="green"
                  onClick={() => op(app, "publish")}
                >
                  공개 확정
                </button>
              </div>
            </>
          ) : (
            <>
              <h2>앱 검토·수정</h2>
              {item?.incoming && (
                <div className="box">
                  <strong>GitHub 변경 후보</strong>
                  <p>체크한 링크는 새 주소로 바꾸면 다시 확인해야 합니다.</p>
                  {[
                    "title",
                    "summary",
                    "tags",
                    "platform",
                    "launchUrlCandidate",
                    "places",
                  ]
                    .filter(
                      (k) =>
                        JSON.stringify(app[k]) !==
                          JSON.stringify(item.incoming![k]) &&
                        item.incoming![k],
                    )
                    .map((k) => (
                      <div key={k}>
                        <small>
                          {
                            (
                              {
                                title: "제목",
                                summary: "설명",
                                tags: "태그",
                                platform: "환경",
                                launchUrlCandidate: "주소",
                                places: "수업 연결",
                              } as Fields
                            )[k]
                          }
                          　{JSON.stringify(item.incoming![k])}
                        </small>{" "}
                        <button
                          onClick={() =>
                            edit({
                              ...app,
                              ...(k === "launchUrlCandidate"
                                ? {
                                    launchUrl: item.incoming![k],
                                    linkVerified: false,
                                    checked: "",
                                  }
                                : k === "places"
                                  ? {
                                      places: [
                                        ...app.places,
                                        ...item.incoming![k],
                                      ],
                                    }
                                  : { [k]: item.incoming![k] }),
                            })
                          }
                        >
                          반영
                        </button>
                      </div>
                    ))}
                  <details>
                    <summary>README 근거와 배포 정보</summary>
                    <p className="log">{item.incoming.excerpt}</p>
                    {item.incoming.home} {item.incoming.release}
                  </details>
                </div>
              )}
              <div className="editgrid">
                {fields(
                  app,
                  {
                    title: "앱 이름",
                    category: [
                      "분류",
                      ["교과 수업", "교과 연계", "자율 학습", ...tools],
                    ],
                    platform: ["실행 환경", ["웹", "Windows"]],
                    target: ["자율 학습 대상 학년", [1, 2, 3, 4, 5, 6]],
                    summary: ["설명", null, "area"],
                  },
                  edit,
                )}
                {input(
                  { tags: app.tags.join(",") },
                  "tags",
                  "태그·별칭·활동 형태·기기 (쉼표로 구분)",
                  (o) =>
                    edit({
                      ...app,
                      tags: o.tags.split(",").map((s: string) => s.trimStart()),
                    }),
                )}
                {fields(
                  app,
                  {
                    image: "썸네일 HTTPS 주소",
                    repoUrl: "저장소 주소",
                    source: "설명서 주소",
                    launchUrl: "실행 또는 배포 주소",
                    linkVerified: ["주소 확인 완료", null, "check"],
                    studentUrl: "학생 전용 공개 주소 (선택)",
                    studentVerified: ["공용 QR 배포 가능 확인", null, "check"],
                    common: ["학년 공통 도구", null, "check"],
                    minutes: "예상 시간",
                    needs: "준비물·접속 조건",
                    prep: "교사 준비",
                    question: "마무리 질문",
                    install: "설치 방법",
                    tip: "참고 사항",
                  },
                  edit,
                )}
              </div>
              <Out url={app.launchUrl}>실행 주소 직접 확인</Out>{" "}
              <Out url={app.studentUrl}>학생용 주소 확인</Out>
              {app.places.map((p, i) => {
                const b = data.books.find((b) => b.id === p.bookId),
                  patch = (o: Fields) => changePlace(i, o);
                return (
                  <div className="box" key={i}>
                    <h3>수업 연결 {i + 1}</h3>
                    <label>
                      교과서
                      <select
                        value={p.bookId || ""}
                        onChange={(e) => patch(link(p, e.target.value))}
                      >
                        <option value="">출판사 미확인 · 직접 입력</option>
                        {data.books.map((b) => (
                          <option value={b.id} key={b.id}>
                            {textbook(b)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="editgrid">
                      {!b &&
                        fields(
                          p,
                          {
                            grade: ["학년", [1, 2, 3, 4, 5, 6]],
                            semester: ["학기", [1, 2]],
                            subject: "과목",
                            book: "권",
                          },
                          patch,
                        )}
                      {input(
                        p,
                        "unit",
                        "단원",
                        patch,
                        b?.units.map((u: Fields) => u.name),
                      )}
                      {fields(
                        p,
                        {
                          lessonStart: ["시작 차시", null, "number"],
                          lessonEnd: ["끝 차시", null, "number"],
                          pages: "쪽수",
                          activity: "활동 번호",
                          topic: "학습 목표",
                          stage: ["수업 단계", stages],
                          minutes: "추천 시간",
                          basis: [
                            "근거 구분",
                            ["교사 추천", "앱 설명에 명시", "지도서 대조 완료"],
                          ],
                          otherSource: "근거 URL",
                          evidence: ["근거와 추천 이유", null, "area"],
                          lessonTip: ["활동 방법", null, "area"],
                        },
                        patch,
                      )}
                    </div>
                    <button
                      onClick={() =>
                        edit({
                          ...app,
                          places: app.places.filter((_, idx) => i !== idx),
                        })
                      }
                    >
                      연결 삭제
                    </button>{" "}
                    <button
                      onClick={() =>
                        edit({ ...app, places: [...app.places, link(p, "")] })
                      }
                    >
                      다른 판본에 복사
                    </button>
                  </div>
                );
              })}
              <button
                onClick={() =>
                  edit({
                    ...app,
                    places: [...app.places, { basis: "교사 추천" }],
                  })
                }
              >
                ＋ 수업 연결 추가
              </button>
              <hr />
              <div className="row wrap">
                <button disabled={busy} onClick={() => op(app, "save")}>
                  초안 저장
                </button>
                <button
                  className="green"
                  onClick={() => {
                    if (
                      (app.linkVerified && !okUrl(app.launchUrl)) ||
                      (app.studentVerified && !okUrl(app.studentUrl))
                    )
                      return alert("확인한 HTTPS 주소가 필요합니다.");
                    check(true);
                    document.querySelector("dialog.wide")?.scrollTo(0, 0);
                  }}
                >
                  공개 미리보기
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
      {book && (
        <Modal close={() => editBook(undefined)}>
          <h2>교과서 편집</h2>
          <div className="editgrid">
            {fields(
              book,
              {
                year: "교육과정",
                grade: ["학년", [1, 2, 3, 4, 5, 6]],
                semester: ["학기", [1, 2]],
                subject: "과목",
                type: "구분 (국정·검정 등)",
                publisher: "출판사",
                author: "대표 저자",
                edition: "판본",
                book: "권 (가·나 등)",
                public: ["교과서 공개", null, "check"],
                outline: ["단원과 차시 (한 줄에 한 단원)", null, "area"],
              },
              editBook,
            )}
          </div>
          <p>입력 예시　4. 대화 | 3:낱말 찾기 | 4:표현 연습</p>
          <p>
            단원은 입력한 순서대로 표시됩니다. 차시를 모르면 단원명만
            입력하세요.
          </p>
          <button disabled={busy} className="green" onClick={saveBook}>
            교과서 저장
          </button>
        </Modal>
      )}
    </main>
  );
}
