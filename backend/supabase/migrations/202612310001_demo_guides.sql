-- Demo content belongs only to the development project. Do not overwrite edits.
\getenv project_url SUPABASE_URL
\if :{?project_url}
select :'project_url' = 'https://jxeyowtwowgeoxjmfefd.supabase.co' as is_dev \gset
\if :is_dev
with examples(id, name, region, place, title, topic, photo, intro, body) as (
  values
    ('demo-guide-town', '巷里漫游（演示）', 'sz', '南山 · 南头古城', '清晨漫步南头古城', '古城漫步',
     'https://yellow-trip-admin-dev.pages.dev/guide-old-town.jpg',
     '从古城门出发，沿着树荫慢慢走进街巷，听导游讲骑楼、门楣和小店的故事。',
     '第一段先看城门与街道的方向，再拐进小巷，找一找老屋窗框上留下的花纹。回到主街时，选一间小店坐下，把刚才走过的路画在纸上。'),
    ('demo-guide-coast', '山海同行（演示）', 'dp', '大鹏 · 较场尾', '大鹏半岛的落日海岸', '海岸轻徒步',
     'https://yellow-trip-admin-dev.pages.dev/guide-coast.jpg',
     '下午从海边小巷出发，跟着导游沿海岸散步，看远处的山脊一点点变成剪影。',
     '前半段穿过渔村，留意屋檐下晾着的渔具。走到海边后放慢脚步，在步道的转弯处回望来路。日落前找一处开阔的观景点，看海面从浅蓝变成金色。')
), shops as (
  insert into trip.shops(id,name,category,region,address)
  select id,name,'导游',region,place from examples
  on conflict do nothing returning id
), storefronts as (
  insert into trip.storefronts(shop_id,revision,design)
  select s.id,1,jsonb_build_object('cover',e.photo,'intro',e.intro,'hours','预约制','products','[]'::jsonb,'sections','[]'::jsonb)
  from shops s join examples e using(id)
  returning shop_id
), articles as (
  insert into trip.articles(id,title,shop_id,region_id,place,blocks,published_at)
  select e.id||'-post',e.title,e.id,e.region,e.place,
    jsonb_build_array(
      jsonb_build_object('type','image','value',e.photo,'width',1774,'height',887),
      jsonb_build_object('type','text','value',e.intro),
      jsonb_build_object('type','text','value',e.body),
      jsonb_build_object('type','text','value','演示路线，图片为生成的场景示意，暂不提供实际预约。')
    ),now()
  from examples e join storefronts s on e.id=s.shop_id
  returning id,shop_id
)
insert into trip.placements(post_id,official,topics)
select a.id,true,array[e.topic,'演示'] from articles a join examples e on e.id=a.shop_id;
\endif
\endif
