export type Fields = Record<string, any>;
export type App = Fields & {
  key: string;
  title: string;
  summary: string;
  category: string;
  tags: string[];
  platform: string;
  places: Fields[];
};
export type Item = {
  draft: App;
  live?: App;
  status: string;
  incoming?: Fields;
  hash?: string;
};
export type Data = {
  items: Item[];
  books: Fields[];
  profile: Fields;
  history: Fields[];
  version: number;
};
export type Catalog = { apps: App[]; profile: Fields; books: Fields[] };
export const tools = ["학급 운영", "교무 업무", "수업 준비"];
export const stages = ["도입", "연습", "적용", "정리", "체험", "표현"];
export const forms = ["개인", "짝", "모둠", "학급"];
export const unique = (a: any[]) => Array.from(new Set(a.filter(Boolean)));
export const join = (list: any[], del = " · ") =>
  list.filter(Boolean).join(del);
export const bookName = (b: Fields) =>
  join([b.year, b.type, b.publisher, b.author, b.edition, b.book], " ");
export const label = (p: Fields) =>
  join([
    p.grade && p.grade + "학년",
    p.semester && p.semester + "학기",
    p.subject,
    p.unit,
  ]);
export function lessons(p: Fields) {
  return p.lessonStart
    ? p.lessonStart +
        (p.lessonEnd && p.lessonEnd != p.lessonStart ? "~" + p.lessonEnd : "") +
        "차시"
    : "";
}
export const okUrl = (url: unknown) => {
  try {
    let u = new URL(String(url));
    return u.protocol === "https:" && !u.username && !u.password ? u.href : "";
  } catch {
    return "";
  }
};
export const norm = (s: string) =>
  s.toLowerCase().replace(/\s/g, "").replaceAll("높임표현", "높임말");
export const range = (p: Fields) =>
  Array.from(
    {
      length: Math.min(
        500,
        (+p.lessonEnd || +p.lessonStart) - p.lessonStart + 1,
      ),
    },
    (_, i) => +p.lessonStart + i,
  ).filter(Boolean);
export function search(apps: App[], f: Fields) {
  const results: { a: App; p: Fields; rank: number }[] = [];
  for (const a of apps) {
    if (
      (f.platform && a.platform != f.platform) ||
      (f.form && !a.tags.includes(f.form)) ||
      (f.device && !a.tags.includes(f.device))
    )
      continue;
    const base = [a.title, a.summary, a.category, ...a.tags, a.platform];
    let best;
    for (const p of a.places.length ? a.places : [{}]) {
      const general =
        a.common && !f.unit && !f.stage && !f.subject && !f.lesson && !f.book;
      if (
        (f.grade && p.grade != f.grade && !general && a.target != f.grade) ||
        (f.semester && p.semester != f.semester && !general) ||
        (f.subject &&
          p.subject != f.subject &&
          !(a.target && a.tags.includes(f.subject))) ||
        (f.stage && p.stage != f.stage)
      )
        continue;
      const alt = f.book && f.book !== p.bookId;
      if (f.unit && p.unit !== f.unit && !alt) continue;
      if (alt && f.unit && p.unit !== f.unit) {
        const other = norm((p.unit || "").replace(/^\d+[.단원\s]*/, ""));
        const selected = norm(f.unit.replace(/^\d+[.단원\s]*/, ""));
        if (!other || !selected || other !== selected) continue;
      }
      const text = norm(
        join([
          ...base,
          label(p),
          p.topic,
          lessons(p),
          p.pages,
          p.activity,
          p.stage,
          p.publisher,
          p.book,
          ...range(p).map((x) => x + "차시"),
        ]),
      );
      if (f.q && !text.includes(norm(f.q))) continue;
      if (
        f.lesson &&
        !range(p).includes(+f.lesson) &&
        !f.unit &&
        (!p.unit ||
          !apps.some((a) =>
            a.places.some(
              (o) =>
                o.unit === p.unit &&
                o.subject === p.subject &&
                o.grade == p.grade &&
                o.semester == p.semester &&
                o.bookId === p.bookId &&
                range(o).includes(+f.lesson),
            ),
          ))
      )
        continue;
      let rank =
        alt || (general && f.grade != p.grade && f.grade)
          ? 2
          : f.lesson && !range(p).includes(+f.lesson)
            ? 1
            : 0;
      if (!best || rank < best.rank) best = { a, p, rank };
    }
    if (best) results.push(best);
  }
  return results;
}
export function catalog(d: Data, preview = false): Catalog {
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
        studentUrl: studentVerified ? okUrl(studentUrl) : "",
      },
    ];
  });
  return {
    apps,
    profile: d.profile,
    books: d.books.filter((b) => preview || b.public),
  };
}
export function action(d: Data, app: App, op: string) {
  if (!app.key || !app.title?.trim()) throw Error("이름을 입력해 주세요.");
  if (op === "publish" && (!app.summary?.trim() || app.category === "제외"))
    throw Error("설명과 공개할 분류를 확인하세요.");
  for (const p of app.places) {
    if (
      !p.subject ||
      [p.lessonStart, p.lessonEnd].some(
        (n) => n && (!Number.isInteger(+n) || +n < 1),
      ) ||
      (p.lessonEnd && (!p.lessonStart || +p.lessonEnd < +p.lessonStart)) ||
      (p.lessonStart && (+p.lessonStart < 1 || +p.lessonStart > 500)) ||
      +p.lessonEnd > 500
    )
      throw Error("과목과 차시 범위를 확인하세요.");
    if (p.bookId) {
      const b = d.books.find((b) => b.id === p.bookId);
      if (
        !b ||
        !b.units.some((u: Fields) => u.name === p.unit) ||
        (op === "publish" && !b.public)
      )
        throw Error("교과서와 단원을 확인하고 교과서를 먼저 공개하세요.");
    }
  }
  const i =
    d.items.find((i) => i.draft.key === app.key) ||
    ({ draft: app, status: "draft" } as Item);
  if (!d.items.includes(i)) d.items.unshift(i);
  if (op === "save" || op === "publish") {
    i.draft = structuredClone(app);
    delete i.incoming;
  }
  i.status =
    op === "publish"
      ? "published"
      : op === "archive"
        ? "archived"
        : op === "exclude"
          ? "excluded"
          : "draft";
  if (op === "publish") {
    i.live = structuredClone({ ...app, date: new Date().toISOString() });
  } else if (op !== "save") delete i.live;
  d.history.unshift({ time: new Date().toISOString(), title: app.title, op });
}
export function validate(d: Data) {
  if (
    !Array.isArray(d.items) ||
    !Array.isArray(d.books) ||
    !Array.isArray(d.history) ||
    !d.profile?.name ||
    d.items.some(
      (i) =>
        !i.draft?.key ||
        !i.draft?.title ||
        !Array.isArray(i.draft.places) ||
        !Array.isArray(i.draft.tags) ||
        (i.live &&
          (!i.live.title ||
            !Array.isArray(i.live.tags) ||
            !Array.isArray(i.live.places))),
    ) ||
    d.books.some((b) => !b.id || !b.publisher || !Array.isArray(b.units)) ||
    unique(d.books.map((b) => b.id)).length !== d.books.length ||
    unique(d.items.map((i) => i.draft.key)).length !== d.items.length
  )
    throw Error("백업 형식이나 중복 ID를 확인하세요.");
  const ids = d.items.map((i) => i.draft.githubId).filter(Boolean);
  if (new Set(ids).size !== ids.length) throw Error("중복 저장소가 있습니다.");
}
