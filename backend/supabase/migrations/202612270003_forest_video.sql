-- A standalone video in the development project only. Preserve any subsequent edits.
\getenv project_url SUPABASE_URL
\if :{?project_url}
select :'project_url' = 'https://jxeyowtwowgeoxjmfefd.supabase.co' as is_dev \gset
\if :is_dev
with created as (
  insert into trip.articles(id,title,shop_id,region_id,author_id,place,lat,lng,video,blocks,published_at)
  select 'forest-walk','深圳慢游 · 从溪谷到海边',shop_id,region_id,author_id,place,lat,lng,true,
    '[{"type":"video","value":"https://yellow-trip-admin-dev.pages.dev/forest-walk.mp4","width":1280,"height":720,"durationMs":60000},
      {"type":"text","value":"从林间小溪出发，穿过老街，最后到海边吹吹风。"}]'::jsonb,
    now()
  from trip.articles where id='coffee' and shop_id='coffee'
  on conflict (id) do nothing returning id
)
insert into trip.placements(post_id,official,topics)
select id,true,array['深圳散步','山海之间'] from created;
\endif
\endif
