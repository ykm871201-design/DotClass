begin;
create schema dotclass_private;
revoke all on schema dotclass_private from public, anon, authenticated;
create table dotclass_private.catalog (
 id integer primary key check(id=1),
 key_hash bytea not null,
 revision integer not null default 0,
 payload jsonb
);
alter table dotclass_private.catalog enable row level security;
revoke all on dotclass_private.catalog from public, anon, authenticated;
create function public.dotclass_v1_store(p_key text,p_next jsonb,p_revision integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare doc jsonb;
begin
 select payload into doc from dotclass_private.catalog
 where id=1 and key_hash=sha256(convert_to(p_key,'UTF8'));
 if not found then raise insufficient_privilege using message='Access denied'; end if;
 if p_next is not null then
  if jsonb_typeof(p_next->'items') is distinct from 'array' or
    (p_next->>'version')::integer is distinct from p_revision+1 then
   raise exception 'Invalid payload';
  end if;
  update dotclass_private.catalog set payload=p_next, revision=revision+1
  where id=1 and revision=p_revision returning payload into doc;
  if not found then return jsonb_build_object('conflict',true); end if;
 end if;
 return jsonb_build_object('payload',doc);
end;
$$;
revoke all on function public.dotclass_v1_store(text,jsonb,integer) from public, authenticated;
grant execute on function public.dotclass_v1_store(text,jsonb,integer) to anon;
with secrets as materialized (
 select 'dck_'||replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','') as k
), inserted as (
 insert into dotclass_private.catalog(id,key_hash)
 select 1,sha256(convert_to(k,'UTF8')) from secrets returning id
)
select k as dotclass_db_key,'dcs_'||replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','') as session_secret from secrets,inserted;
commit;
