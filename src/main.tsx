import React, { useState as state, useEffect as effect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Search,
  Star,
  Settings,
  BookMarked,
  SlidersHorizontal,
  ChevronDown,
  RotateCcw,
  X,
  ExternalLink,
  ArrowUpRight,
  Download,
  Clock3,
  Check,
  LayoutGrid,
  Rows3,
  ArrowRight,
  BookOpen,
  Copy,
  Share2,
  ChevronRight,
} from "lucide-react";
import QRCode from "qrcode";
import { Pixel, Scenery } from "./art";
import {
  App,
  Data,
  Fields,
  Catalog,
  bookName,
  catalog,
  search,
  unique,
  range,
  forms,
  stages,
  join,
  lessons,
  label,
  okUrl,
  tools,
  validate,
} from "./model";
import { Manager } from "./manager";
import "./style.css";

const offline = Boolean((window as any).DOT_SEED);
const saved = (k: string, f: any) => {
  try {
    return JSON.parse(localStorage.getItem("dot-" + k) || "null") ?? f;
  } catch {
    return f;
  }
};
function remember(k: string, v: any) {
  localStorage.setItem("dot-" + k, JSON.stringify(v));
}
const params = () =>
  Object.fromEntries(
    new URLSearchParams(offline ? location.hash.slice(1) : location.search),
  );
export async function api(op: string, data?: any) {
  const res = await fetch(
    "/api/site?op=" + op,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : { cache: "no-store" },
  );
  const json = await res.json();
  if (!res.ok) throw Error(json.error || "요청을 처리하지 못했습니다.");
  return json;
}
export function Modal({
  children,
  close,
  wide = false,
}: {
  children: React.ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  effect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">
        <button className="plain close" aria-label="닫기" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function Out({
  url,
  children,
  cls = "",
  go,
}: {
  url?: string;
  children: React.ReactNode;
  cls?: string;
  go?: () => void;
}) {
  return okUrl(url) ? (
    <a
      href={okUrl(url)}
      onClick={go}
      className={"btn " + cls}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  ) : null;
}
const color = (a: App) =>
  [
    "nopim",
    "math",
    "tamhum",
    "nopimgame",
    "tradition1",
    "grimpan",
    "wordmon",
    "class-item",
    "class-mate",
    "school-save",
    "YTcutter",
  ].indexOf(a.key);
function Cover({ a }: { a: App }) {
  return (
    <div className={"cover theme" + (Math.max(0, color(a)) % 6)}>
      {okUrl(a.image) ? (
        <img src={okUrl(a.image)} alt="" />
      ) : (
        <>
          <b className="glint" />
          <b className="glint two" />
          <b className="glint three" />
          <div className="sprite">
            <Pixel id={a.key} size={100} />
          </div>
        </>
      )}
    </div>
  );
}
function Launch({
  a,
  go,
  details = false,
}: {
  a: App;
  go?: () => void;
  details?: boolean;
}) {
  const win = a.platform === "Windows";
  const url =
    a.launchUrl && a.linkVerified !== false
      ? a.launchUrl
      : a.repoUrl || a.source;
  return (
    <Out url={url} cls="green" go={go}>
      {!a.launchUrl || a.linkVerified === false
        ? "저장소 보기"
        : win
          ? details
            ? "배포 페이지"
            : "다운로드"
          : "앱 열기"}
      {win ? <Download size={17} /> : <ArrowUpRight size={18} />}
    </Out>
  );
}
function copy(value: string) {
  navigator.clipboard
    .writeText(value)
    .then(() => alert("복사했습니다."))
    .catch(() => prompt("복사할 주소", value));
}
export function Detail({ a, p, go }: { a: App; p?: Fields; go?: () => void }) {
  const [qr, set] = state("");
  effect(() => {
    if (okUrl(a.studentUrl) && a.studentVerified !== false)
      QRCode.toDataURL(a.studentUrl, { width: 186 }).then(set);
  }, [a]);
  return (
    <div className="detail">
      <Pixel id={a.key} size={76} />
      <h2>{a.title}</h2>
      <p>{a.summary}</p>
      {a.key === "wordmon" && !a.launchUrl && (
        <p>
          공개 실행 주소 확인 전입니다. 저장소에서 사용법을 확인할 수 있어요.
        </p>
      )}
      <div className="row wrap">
        <Launch a={a} go={go} details />
        <Out url={a.source}>
          설명서 <ExternalLink size={16} />
        </Out>
        {a.repoUrl !== a.launchUrl && <Out url={a.repoUrl}>GitHub</Out>}
      </div>
      {a.install && (
        <>
          <h3>설치 방법</h3>
          <p>{a.install}</p>
        </>
      )}
      <h3>준비물</h3>
      <p>
        {join([
          a.platform,
          ...a.tags.filter((t) => ["태블릿", "PC", "QR", ...forms].includes(t)),
          a.minutes,
          a.needs,
        ])}
      </p>
      {a.tip && <p>{a.tip}</p>}
      {[...a.places]
        .sort((u, v) => Number(v === p) - Number(u === p))
        .map((v, i) => (
          <section key={i}>
            <h3>{i ? "함께 쓸 수 있는 수업" : "수업 활용법"}</h3>
            <strong>{label(v)}</strong>
            <p>
              {join([
                v.year,
                v.publisher || "출판사 미확인",
                v.author,
                v.edition,
                v.book,
                lessons(v),
                v.activity,
                v.pages,
              ])}
            </p>
            <p>
              <b>{v.basis || "교사 추천"}</b>　
              {join([v.stage, v.topic, v.minutes])}
            </p>
            {a.prep && (
              <p>
                <b>교사 준비</b>　{a.prep}
              </p>
            )}
            <p>
              <b>학생 활동</b>　{v.lessonTip || a.summary}
            </p>
            {a.question && (
              <p>
                <b>마무리 질문</b>　{a.question}
              </p>
            )}
            <small>{v.evidence}</small>{" "}
            <Out url={v.otherSource} cls="plain">
              근거 보기 <ExternalLink size={14} />
            </Out>
          </section>
        ))}
      {qr && (
        <section>
          <h3>학생용 공개 주소</h3>
          <img src={qr} alt="학생 입장 QR" />
          <button onClick={() => copy(a.studentUrl)}>주소 복사</button>
        </section>
      )}
      {a.checked && <p className="muted">링크 확인일　{a.checked}</p>}
    </div>
  );
}
const resetKeys = ["grade", "semester", "subject", "book", "unit", "lesson"];
function Site() {
  const [data, setData] = state<Catalog>(),
    [db, setDb] = state<Data>(),
    [local, isLocal] = state(offline),
    [f, setF] = state<Fields>(params),
    [admin, manage] = state(false),
    [modal, show] = state(""),
    [extra, expand] = state(false),
    [mobile, toggle] = state(false),
    [list, rows] = state(false),
    [favorites, fav] = state<string[]>(saved("stars", [])),
    [recent, visit] = state<string[]>(saved("recent", [])),
    [books, keep] = state<Fields>(saved("books", {})),
    [error, fail] = state(""),
    [demo, preview] = state(true);
  function change(next: Fields, replace = false, clean = false) {
    const n = { ...(clean ? {} : f), ...next };
    for (let k in n) if (!n[k]) delete n[k];
    const q = new URLSearchParams(n).toString();
    history[replace ? "replaceState" : "pushState"](
      null,
      "",
      offline ? "#" + q : location.pathname + (q ? "?" + q : ""),
    );
    setF(n);
  }
  async function load() {
    if (offline) {
      const d = saved("offline-v1", (window as any).DOT_SEED);
      setDb(d);
      setData(catalog(d, true));
      return;
    }
    const res = await api("catalog");
    setData(res.data);
    isLocal(res.local);
    if (res.admin || res.local) {
      const d = await api("admin");
      setDb(d);
      if (res.local) setData(catalog(d, true));
    }
  }
  effect(() => {
    load().catch((e) => fail(e.message));
    window.onpopstate = () => {
      setF(params());
      manage(false);
      show("");
    };
  }, []);
  effect(() => {
    document.title =
      (data?.profile.name || "도트 교실") + " · 초등 수업 앱 자료실";
  }, [data]);
  async function save(d: Data, synced = false) {
    validate(d);
    if (offline) {
      if (saved("offline-v1", d).version !== d.version)
        throw Error("다른 창의 변경을 반영하려면 새로고침하세요.");
      d.version++;
      remember("offline-v1", d);
    } else if (!synced) d = await api("save", d);
    setDb(d);
    setData(catalog(d, local && demo));
    return d;
  }
  function openAdmin() {
    if (db) manage(true);
    else location.assign("/api/site?op=login");
  }
  if (error)
    return (
      <main>
        <h2>자료실을 열지 못했어요</h2>
        {error} <button onClick={() => location.reload()}>다시 시도</button>
      </main>
    );
  if (!data) return <main>도트 교실을 여는 중…</main>;
  const { apps, profile } = data;
  const view = f.view || "class",
    tool = view === "tools",
    all = view === "all",
    personal = ["stars", "recent"].includes(view);
  const menu = [
    ["class", "수업 앱"],
    ["tools", "교사용 도구"],
    ["updates", "업데이트"],
    ["about", "소개"],
  ];
  const title =
    ({ all: "검색 결과", stars: "즐겨찾기", recent: "최근 사용" } as Fields)[
      view
    ] || menu.find((m) => m[0] === view)?.[1];
  const go = (v: string) => {
    manage(false);
    change({ view: v === "class" ? "" : v }, false, true);
    window.scrollTo(0, 0);
  };
  const group = apps.filter(
    (a) =>
      all ||
      (view === "stars" && favorites.includes(a.key)) ||
      (view === "recent" && recent.includes(a.key)) ||
      (!personal && tools.includes(a.category) === tool),
  );
  const selectedBook = data.books.find((b) => b.id === f.book);
  const results = search(
    group,
    selectedBook
      ? {
          ...f,
          grade: selectedBook.grade,
          semester: selectedBook.semester,
          subject: selectedBook.subject,
        }
      : f,
  );
  if (f.sort === "name")
    results.sort((u, v) => u.a.title.localeCompare(v.a.title, "ko"));
  else if (f.sort === "date")
    results.sort((u, v) => (v.a.date || "").localeCompare(u.a.date || ""));
  else if (view === "recent")
    results.sort((u, v) => recent.indexOf(u.a.key) - recent.indexOf(v.a.key));
  function star(k: string) {
    let v = favorites.includes(k)
      ? favorites.filter((h) => h !== k)
      : [k, ...favorites];
    fav(v);
    remember("stars", v);
  }
  function seen(k: string) {
    let v = [k, ...recent.filter((h) => h !== k)].slice(0, 36);
    visit(v);
    remember("recent", v);
  }
  const detail = apps.find((a) => a.key === f.app);
  const places = apps.flatMap((a) => a.places);
  const series = data.books.filter(
    (b) =>
      (!f.grade || b.grade == f.grade) &&
      (!f.semester || b.semester == f.semester) &&
      (!f.subject || b.subject === f.subject),
  );
  const filtered = places.filter(
    (p) =>
      (!f.grade || p.grade == f.grade) &&
      (!f.semester || p.semester == f.semester) &&
      (!f.subject || p.subject === f.subject) &&
      (!f.book || p.bookId === f.book),
  );
  const us = series
    .filter((b) => !f.book || b.id === f.book)
    .flatMap((b) => b.units);
  const unitOptions = unique([
    ...us.map((u) => u.name),
    ...filtered.map((p) => p.unit),
  ]);
  const lessonOptions = unique([
    ...us
      .filter((u) => !f.unit || u.name == f.unit)
      .flatMap((u) => u.lessons.map((l: Fields) => +l.no)),
    ...filtered.filter((p) => !f.unit || p.unit == f.unit).flatMap(range),
  ]).sort((a, b) => a - b);
  const subjects = unique([
    "국어",
    "수학",
    "사회",
    "과학",
    "영어",
    "도덕",
    "체육",
    "음악",
    "미술",
    "실과",
    "통합교과",
    "창체",
    ...data.books.map((b) => b.subject),
    ...places.map((p) => p.subject),
  ]);
  function select(k: string, title: string, opts: any[], ending = "") {
    return (
      <div className="select" key={k}>
        <select
          aria-label={title}
          className={f[k] ? "chosen" : ""}
          value={f[k] || ""}
          onChange={(e) => {
            const n: Fields = { [k]: e.target.value },
              index = resetKeys.indexOf(k);
            if (index >= 0)
              resetKeys.slice(index + 1).forEach((o) => (n[o] = ""));
            if (k === "book" && n.book) {
              const b = series.find((b) => b.id === n.book)!;
              Object.assign(n, {
                grade: b.grade,
                semester: b.semester,
                subject: b.subject,
              });
            }
            if (k === "subject") {
              const savedId = books[[f.grade, f.semester, n.subject].join("/")];
              if (series.some((b) => b.id === savedId)) n.book = savedId;
            }
            change(n);
          }}
        >
          <option value="">{title}</option>
          {opts.map((o) =>
            typeof o === "object" ? (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ) : (
              <option key={o} value={o}>
                {o}
                {ending}
              </option>
            ),
          )}
          {!opts.length && <option disabled>등록된 항목 없음</option>}
        </select>
        <ChevronDown size={16} />
      </div>
    );
  }
  const count = Object.keys(f).filter(
    (k) => !["view", "app", "sort", "q"].includes(k),
  ).length;
  const clear = () => change({ view: f.view }, false, true);
  const intro = view === "about",
    updates = view === "updates";
  const favorite = (a: App) => (
    <button
      aria-label={a.title + " 즐겨찾기"}
      aria-pressed={favorites.includes(a.key)}
      className="star plain"
      onClick={() => star(a.key)}
    >
      <Star
        strokeWidth={2.2}
        fill={favorites.includes(a.key) ? "#ffc743" : "#fffdf2"}
        size={24}
      />
    </button>
  );
  const open = (a: App) => {
    seen(a.key);
    change({ app: a.key });
  };
  return (
    <>
      <header>
        <div className="bar">
          <button className="brand plain" onClick={() => go("class")}>
            <Pixel id="logo" size={42} />
            {profile.name}
          </button>
          <nav>
            {menu.map(([k, t]) => (
              <button
                key={k}
                className={
                  "plain " +
                  (!admin && (view === k || (k === "class" && all))
                    ? "active"
                    : "")
                }
                onClick={() => go(k)}
              >
                {t}
              </button>
            ))}
          </nav>
          <div className="row utilities">
            <button
              className={"plain " + (view === "stars" ? "active" : "")}
              onClick={() => go("stars")}
              aria-label="즐겨찾기"
            >
              <Star fill="#ffd355" size={21} />
              <span>즐겨찾기</span>
            </button>
            <button
              className="plain"
              onClick={openAdmin}
              title="관리자"
              aria-label="관리자"
            >
              <Settings size={22} />
            </button>
          </div>
        </div>
      </header>
      {admin && db ? (
        <Manager
          data={db}
          save={save}
          exit={() => manage(false)}
          local={local}
          offline={offline}
        />
      ) : (
        <>
          {!intro && !updates && (
            <div className="hero">
              <Scenery />
              <div className="cloud" aria-hidden />
              <div className="heroContent">
                <h1>오늘은 어떤 수업을 하세요?</h1>
                <form
                  className="search"
                  onSubmit={(e) => {
                    e.preventDefault();
                    document
                      .getElementById("results")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <input
                    type="search"
                    aria-label="앱 검색"
                    placeholder="높임말, 들이와 무게, 210쪽, 타이머"
                    value={f.q || ""}
                    onChange={(e) => {
                      const q = e.target.value;
                      change(
                        {
                          q,
                          view:
                            view === "class" && q
                              ? "all"
                              : all && !q
                                ? ""
                                : view,
                        },
                        !!f.q && !!q,
                      );
                    }}
                  />
                  <button aria-label="검색">
                    <Search strokeWidth={2.5} size={25} />
                  </button>
                </form>
              </div>
            </div>
          )}
          <main>
            {intro ? (
              <div className="paper">
                <Pixel id="logo" size={76} />
                <h2>{profile.name} 소개</h2>
                <h3>{profile.nickname}</h3>
                <p>{profile.intro}</p>
                <Out url={profile.github}>
                  GitHub <ExternalLink size={17} />
                </Out>
              </div>
            ) : updates ? (
              <div className="paper">
                <h2>업데이트</h2>
                {apps.some((a) => a.date) ? (
                  apps
                    .filter((a) => a.date)
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((a) => (
                      <button
                        className="update plain"
                        key={a.key}
                        onClick={() => open(a)}
                      >
                        <Pixel id={a.key} />
                        {a.date.slice(0, 10)}　{a.title}
                        <ChevronRight />
                      </button>
                    ))
                ) : (
                  <p>공개한 앱의 업데이트가 여기에 표시됩니다.</p>
                )}
              </div>
            ) : (
              <>
                <div className="mobilebar">
                  <button onClick={() => toggle(!mobile)}>
                    <SlidersHorizontal size={18} />
                    {count
                      ? join([
                          f.grade && f.grade + "학년",
                          f.subject,
                          count + "개 조건",
                        ])
                      : "수업 필터"}{" "}
                    <ChevronDown size={16} />
                  </button>
                  <button onClick={clear}>초기화</button>
                </div>
                <section
                  className={
                    "filters " +
                    (mobile ? "expanded" : "") +
                    (tool ? " forTools" : "")
                  }
                >
                  <div className="selects">
                    {!tool && (
                      <>
                        {select(
                          "grade",
                          "전체 학년",
                          [1, 2, 3, 4, 5, 6],
                          "학년",
                        )}
                        {select("semester", "전체 학기", [1, 2], "학기")}
                        {select("subject", "전체 과목", subjects)}
                        {select(
                          "book",
                          "교과서",
                          series.map((b) => ({
                            id: b.id,
                            name: join([
                              !f.grade && b.grade + "학년",
                              !f.semester && b.semester + "학기",
                              !f.subject && b.subject,
                              bookName(b),
                            ]),
                          })),
                        )}
                        {select("unit", "전체 단원", unitOptions)}
                        {select(
                          "lesson",
                          "전체 차시",
                          lessonOptions.map((n) => ({
                            id: n,
                            name: join([
                              n + "차시",
                              f.unit &&
                                us
                                  .find((u) => u.name === f.unit)
                                  ?.lessons.find((l: Fields) => l.no == n)
                                  ?.name,
                            ]),
                          })),
                        )}
                      </>
                    )}
                    {tool && select("platform", "실행 환경", ["웹", "Windows"])}
                    <button
                      className={extra ? "green" : "pale"}
                      onClick={() => expand(!extra)}
                    >
                      <SlidersHorizontal size={18} />
                      상세 필터
                    </button>
                    <button
                      className="plain reset"
                      aria-label="조건 지우기"
                      title="조건 지우기"
                      onClick={clear}
                    >
                      <RotateCcw size={19} />
                    </button>
                  </div>
                  {extra && (
                    <div className="additional">
                      {!tool && (
                        <>
                          {select("stage", "수업 단계", stages)}
                          {select("form", "활동 형태", forms)}
                          {select("platform", "실행 환경", [
                            { id: "웹", name: "웹 · 설치 없음" },
                            { id: "Windows", name: "Windows · 설치형" },
                          ])}
                        </>
                      )}
                      {select("device", "기기", ["태블릿", "PC", "스마트폰"])}
                      <button onClick={() => copy(location.href)}>
                        <Share2 size={16} />
                        조건 공유
                      </button>
                    </div>
                  )}
                </section>
                <div id="results" className="sectionTitle">
                  <div className="row">
                    <Pixel id="books" size={36} />
                    <h2>{title}</h2>
                    <span className="count">{results.length}</span>
                  </div>
                  <div className="row shortcuts">
                    {!tool && (
                      <button
                        className="plain"
                        aria-label="내 교과서"
                        onClick={() => show("books")}
                      >
                        <BookMarked size={18} />
                        <span>내 교과서</span>
                      </button>
                    )}
                    <button
                      className="plain"
                      aria-label="최근 사용"
                      onClick={() => go("recent")}
                    >
                      <Clock3 size={18} />
                      <span>최근 사용</span>
                    </button>
                    {select("sort", view === "recent" ? "최근순" : "기본순", [
                      { id: "name", name: "이름순" },
                      { id: "date", name: "최신순" },
                    ])}
                    <div className="modes">
                      <button
                        className={list ? "" : "selected"}
                        aria-label="카드 보기"
                        onClick={() => rows(false)}
                      >
                        <LayoutGrid size={18} />
                      </button>
                      <button
                        className={list ? "selected" : ""}
                        aria-label="목록 보기"
                        onClick={() => rows(true)}
                      >
                        <Rows3 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
                {[0, 1, 2].map((rank) => {
                  const items = results.filter((res) => res.rank === rank);
                  if (!items.length)
                    return rank ? null : (
                      <div key="empty" className="empty">
                        <Pixel id="books" size={66} />
                        <h3>
                          {view === "stars" && !favorites.length
                            ? "별을 눌러 자주 쓰는 앱을 모아 보세요."
                            : view === "recent" && !recent.length
                              ? "최근에 살펴본 앱이 없어요."
                              : f.lesson
                                ? "이 차시에 등록된 앱이 아직 없어요."
                                : "조건에 맞는 앱이 없어요."}
                        </h3>
                        {f.lesson && (
                          <button onClick={() => change({ lesson: "" })}>
                            단원 전체 보기
                          </button>
                        )}{" "}
                        <button
                          onClick={() => (personal ? go("class") : clear())}
                        >
                          {personal ? "수업 앱 보기" : "조건 지우기"}
                        </button>
                      </div>
                    );
                  return (
                    <React.Fragment key={rank}>
                      {(rank > 0 || f.lesson) && (
                        <h3>
                          {
                            [
                              "선택한 차시에 맞는 앱",
                              "같은 단원에서 함께 쓸 앱",
                              "다른 교과서에서도 활용해 보세요",
                            ][rank]
                          }
                        </h3>
                      )}
                      <div className={"grid " + (list ? "list" : "")}>
                        {items.map(({ a, p }) => {
                          const subject =
                            p.subject ||
                            (a.tags.includes("영어") && "영어") ||
                            a.category;
                          const sub =
                            join([
                              p.grade &&
                                p.grade +
                                  "학년 " +
                                  (p.semester ? p.semester + "학기" : ""),
                              p.unit || p.topic,
                            ]) ||
                            a.category +
                              " · " +
                              (a.target ? "유아 · 초등 1학년" : a.platform);
                          return (
                            <article key={a.key}>
                              <div className="art">
                                <button
                                  aria-label={a.title + " 상세"}
                                  className="artbutton plain"
                                  onClick={() => open(a)}
                                >
                                  <Cover a={a} />
                                </button>
                                <span className="badge" data-s={subject}>
                                  {subject}
                                </span>
                                {favorite(a)}
                              </div>
                              <div className="body">
                                <div className="meta">
                                  {sub}
                                  {p.basis === "교사 추천" && (
                                    <span className="rec">추천</span>
                                  )}
                                </div>
                                <h3>
                                  <button
                                    className="plain"
                                    onClick={() => open(a)}
                                  >
                                    {a.title.split(" · ")[0]}
                                  </button>
                                </h3>
                                <p>{a.summary}</p>
                                <div className="tags">
                                  {unique([
                                    lessons(p) || p.pages?.split("(")[0],
                                    p.activity,
                                    p.stage,
                                    p.unit && !p.publisher
                                      ? "출판사 미확인"
                                      : p.publisher,
                                    ...a.tags.filter(
                                      (t) =>
                                        forms.includes(t) ||
                                        ["태블릿", "QR"].includes(t),
                                    ),
                                    ...(tool ? a.tags : []),
                                  ])
                                    .slice(0, 4)
                                    .map((t) => (
                                      <span key={t}>{t}</span>
                                    ))}
                                </div>
                                <div className="actions">
                                  <button onClick={() => open(a)}>
                                    {a.install ? "설치 안내" : "수업 활용법"}
                                  </button>
                                  <Launch a={a} go={() => seen(a.key)} />
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </React.Fragment>
                  );
                })}
              </>
            )}
          </main>
        </>
      )}
      <footer>
        <span>
          {profile.name}　·　{profile.nickname}
        </span>
        {local && !admin && (
          <button
            className="plain"
            onClick={() => {
              preview(!demo);
              setData(catalog(db!, !demo));
            }}
          >
            {demo ? "로컬 미리보기 · 공개본 보기" : "공개본 · 초안 보기"}
          </button>
        )}
        <button className="plain" onClick={openAdmin}>
          관리자
        </button>
      </footer>
      {detail && !admin && (
        <Modal close={() => change({ app: "" }, true)}>
          <Detail
            a={detail}
            p={results.find((z) => z.a.key === detail.key)?.p}
            go={() => seen(detail.key)}
          />
        </Modal>
      )}
      {modal === "books" && (
        <Modal close={() => show("")}>
          <h2>내 교과서</h2>
          <p>학년·학기·과목별로 이 기기에 기억합니다.</p>
          {!data.books.length && (
            <p>
              등록된 교과서가 없어요. 관리자에서 교과서를 추가할 수 있습니다.
            </p>
          )}
          {data.books.map((b) => {
            const k = [b.grade, b.semester, b.subject].join("/");
            return (
              <button
                key={b.id}
                className="update"
                onClick={() => {
                  const v = { ...books, [k]: b.id };
                  keep(v);
                  remember("books", v);
                  change(
                    {
                      grade: b.grade,
                      semester: b.semester,
                      subject: b.subject,
                      book: b.id,
                    },
                    false,
                    true,
                  );
                  show("");
                }}
              >
                {books[k] === b.id && <Check />}
                {label(b)}　{bookName(b)}
              </button>
            );
          })}
          <button
            onClick={() => {
              keep({});
              remember("books", {});
              clear();
              show("");
            }}
          >
            초기화
          </button>
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Site />);
