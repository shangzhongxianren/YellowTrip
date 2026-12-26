-- A standalone video in the development project only. Preserve any subsequent edits.
\getenv project_url SUPABASE_URL
\if :{?project_url}
select :'project_url' = 'https://jxeyowtwowgeoxjmfefd.supabase.co' as is_dev \gset
\if :is_dev
with created as (
  insert into trip.articles(id,title,shop_id,region_id,author_id,place,lat,lng,video,blocks,published_at)
  select 'coffee-video','深圳的海风与街角咖啡',shop_id,region_id,author_id,place,lat,lng,true,
    '[{"type":"video","value":"https://media-dev.mewpupu.com/sample.mp4","width":1280,"height":720,"durationMs":24000},
      {"type":"text","value":"沿着海边走到树荫尽头，看骑车的人从身旁经过。傍晚回到南头古城，在橙光咖啡的窗边坐一会儿，等天色一点点暗下来。"}]'::jsonb,
    now()
  from trip.articles where id='coffee' and shop_id='coffee'
  on conflict (id) do nothing returning id
)
insert into trip.placements(post_id,official,topics)
select id,true,array['深圳散步','咖啡时光'] from created;
\endif
\endif
