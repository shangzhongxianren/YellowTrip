create table trip.languages(
 code text primary key check(code ~ '^[a-z]{2,3}(-[a-z0-9]{2,8}){0,3}$'),
 enabled boolean not null default true check (code <> 'en' or enabled)
);
insert into trip.languages(code)
select distinct lower(code) from (
 values ('en'),('zh'),('ja')
 union all
 select jsonb_object_keys(translations) from trip.countries
 union all select jsonb_object_keys(translations) from trip.cities
 union all select jsonb_object_keys(translations) from trip.regions
 union all select jsonb_array_elements_text(languages) from trip.countries
 union all select jsonb_array_elements_text(languages) from trip.cities
 union all select jsonb_array_elements_text(languages) from trip.regions
) as existing(code);

alter table trip.articles add column text_version uuid not null default gen_random_uuid();
create function trip.version_article() returns trigger language plpgsql set search_path='' as $$
begin
 if (new.title,new.place,new.blocks) is distinct from (old.title,old.place,old.blocks) then
   new.text_version := gen_random_uuid();
 end if;
 return new;
end $$;
create trigger version_text before update of title,place,blocks on trip.articles
 for each row execute function trip.version_article();

create table trip.article_translations(
 post_id text references trip.articles(id) on delete cascade,
 code text references trip.languages(code),
 version uuid not null,
 revision uuid not null default gen_random_uuid(),
 status text not null check(status in ('queued','failed','manual','translated')),
 content jsonb,
 progress jsonb not null default '[]',
 lease uuid,
 attempts int not null default 0,
 due timestamptz not null default now(),
 primary key(post_id,code)
);
create index translations_pending on trip.article_translations(due) where status='queued';
grant select,insert,update on trip.languages,trip.article_translations to yellow_trip_worker;
