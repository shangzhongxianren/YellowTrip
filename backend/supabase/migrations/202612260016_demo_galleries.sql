-- Only populate the original single-cover demos on the development project.
\getenv project_url SUPABASE_URL
\if :{?project_url}
select :'project_url' = 'https://jxeyowtwowgeoxjmfefd.supabase.co' as is_dev \gset
\if :is_dev
with galleries(id, cover, tiles) as (values
  ('r2-preview', 'https://media-dev.mewpupu.com/travel.png', array[2,7,3,8,4]),
  ('coffee', 'https://mock.yellowtrip.example/photos/3', array[0,1]),
  ('bbq', 'https://mock.yellowtrip.example/photos/1', array[6,4]),
  ('sea', 'https://mock.yellowtrip.example/photos/2', array[5,4]),
  ('art', 'https://mock.yellowtrip.example/photos/0', array[7,3]),
  ('hill', 'https://mock.yellowtrip.example/photos/8', array[2,4])
), originals as (
  select a.id, a.text_version, (
    select jsonb_agg(jsonb_build_object(
      'type','image','value','https://mock.yellowtrip.example/photos/' || tile
    ) order by pos)
    from unnest(g.tiles) with ordinality as t(tile,pos)
  ) as photos
  from trip.articles a join galleries g using (id)
  where a.blocks #>> '{0,value}' = g.cover
    and a.blocks #>> '{1,type}' = 'text'
    and jsonb_array_length(jsonb_path_query_array(a.blocks, '$[*] ? (@.type == "image")')) = 1
  for update of a
), changed as (
  update trip.articles a
  set blocks = jsonb_build_array(a.blocks->0) || o.photos || (a.blocks - 0),
      updated_at = now()
  from originals o where a.id = o.id
  returning a.id, o.text_version as previous_version, a.text_version
)
-- The version trigger fires for image edits too. Text and its order are unchanged.
update trip.article_translations t set version = c.text_version
from changed c where t.post_id = c.id and t.version = c.previous_version;
\endif
\endif
