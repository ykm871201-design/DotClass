-- 교사 한 명이 관리하는 카탈로그. 서버의 service_role만 읽고 쓸 수 있습니다.
create table if not exists public.classroom (
  id integer primary key check (id=1),
  revision integer not null default 0,
  payload jsonb,
  check (payload is null or jsonb_typeof(payload)='object')
);
alter table public.classroom enable row level security;
revoke all on table public.classroom from anon, authenticated, public;
grant select,update on table public.classroom to service_role;
insert into public.classroom(id) values(1) on conflict(id) do nothing;
