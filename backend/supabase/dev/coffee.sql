-- Only populate the untouched demo shop. Never replace a saved storefront.
with photos as (
  select array[
    'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=800&q=80',
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800&q=80',
    'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=800&q=80',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80',
    'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=800&q=80',
    'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&q=80',
    'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=800&q=80',
    'https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=800&q=80',
    'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800&q=80',
    'https://images.unsplash.com/photo-1445116572660-236099ec97a0?w=800&q=80',
    'https://images.unsplash.com/photo-1511537190424-bbbab87ac5eb?w=800&q=80',
    'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=800&q=80'
  ] as urls
), menu(pos, id, category, name, yuan, photo, summary, detail, tip) as (values
  (1,'orange','招牌特调','橙光冰拿铁',32,7,'鲜橙皮油 · 双份浓缩 · 鲜奶','在冰鲜奶上缓缓注入浓缩，最后挤入一小片橙皮的香气。先闻橙香，再搅匀喝。','仅供冰饮，可换燕麦奶。'),
  (2,'cloud','招牌特调','海盐云朵冷萃',30,3,'轻咸奶盖与冷萃的清甜回甘','低温浸泡十二小时的冷萃，覆上一层轻打海盐奶盖。沿杯口小口喝，让两层在嘴里相遇。','含乳制品，建议少冰。'),
  (3,'pair','招牌特调','古城双人下午茶',68,4,'任选两杯经典咖啡，搭配一份黄油可颂','适合逛完古城的两个人。可颂现烤回温，切成两半，和咖啡一起送到桌边。','每日 14:00–17:00 供应，限堂食。'),
  (4,'pour-over','经典咖啡','耶加雪菲手冲',38,1,'茉莉花香 · 白桃 · 蜂蜜尾韵','浅烘水洗豆，分段注水慢慢萃取。热时花香明亮，稍凉后白桃的甜感更清晰。','每杯约 240 ml，制作约需 8 分钟。'),
  (5,'flat-white','经典咖啡','澳白',28,2,'薄奶泡，浓郁的烤坚果香','双份精萃搭配细腻的蒸汽牛奶，杯量小，咖啡的风味更集中。','热饮 180 ml，可换燕麦奶。'),
  (6,'americano','经典咖啡','日晒美式',22,12,'黑莓果酸，尾调带一点可可香','选用中烘日晒豆，浓缩兑入清水，入口清爽，适合搭配巧克力蛋糕。','冰热可选，默认无糖。'),
  (7,'croissant','每日烘焙','法式黄油可颂',18,5,'外皮酥脆，内里有柔软的蜂窝层次','面团低温发酵，反复折入黄油。出炉后静置几分钟，轻轻撕开就能闻到麦香。','含小麦、蛋和乳制品。'),
  (8,'chocolate','每日烘焙','黑巧云朵蛋糕',36,6,'单人切片 · 70% 黑巧克力','湿润的可可蛋糕夹着轻盈的巧克力奶油，表面淋一层甘纳许，适合配一杯热美式。','含小麦、蛋和乳制品，冷藏供应。')
), products as (
  select jsonb_agg(jsonb_build_object(
    'id',id,'active',true,'currency','CNY','priceMinor',yuan*100,'cover',urls[photo],
    'translations','{}'::jsonb,'source',jsonb_build_object(
      'name',name,'category',category,'summary',summary,'blocks',jsonb_build_array(
        jsonb_build_object('kind','paragraph','text',detail,'bold',false,'italic',false),
        jsonb_build_object('kind','image','url',urls[case when pos<=6 then 8 else 10 end]),
        jsonb_build_object('kind','quote','text',tip,'bold',false,'italic',false)
      )
    )
  ) order by pos) as items from menu cross join photos
), cards(section,kind,title,pos,name,description,photo,tag) as (values
  (1,'food','店长的私藏搭配',1,'冰拿铁 × 可颂','橙香遇上刚出炉的黄油香',7,'招牌'),
  (1,'food','店长的私藏搭配',2,'黑巧 × 美式','一口微苦，一口绵密',6,'午后'),
  (1,'food','店长的私藏搭配',3,'澳白 × 好友','两杯热咖啡，慢慢聊',2,'人气'),
  (2,'gallery','古城里的小店',1,'窗边两人座','下午三点，阳光刚好落在桌上。',10,'靠窗'),
  (2,'gallery','古城里的小店',2,'街角入口','沿石板路转弯，认准咖啡招牌。',9,'门面'),
  (2,'gallery','古城里的小店',3,'手冲吧台','近距离看看咖啡师如何注水。',1,'吧台'),
  (3,'team','认识咖啡师',1,'阿澄','擅长浅烘手冲和花果调咖啡',null,'主理人'),
  (3,'team','认识咖啡师',2,'小禾','喜欢把时令水果做进咖啡里',null,'特调师'),
  (3,'team','认识咖啡师',3,'林一','负责拼配与每日烘焙曲线',null,'烘豆师'),
  (4,'feature','周末到店体验',1,'从生豆到一杯手冲','每周六 15:00，在吧台闻香、磨豆，亲手冲一杯当季单品。每场 4 席，提前到店登记。',11,'约 45 分钟')
), sections as (
  select section,jsonb_build_object('id',kind,'kind',kind,'title',title,
    'items',jsonb_agg(jsonb_build_object('id',kind||'-'||pos,'name',name,
      'description',description,'image',urls[photo],'tag',tag) order by pos)) as block
  from cards cross join photos group by section,kind,title
)
insert into trip.storefronts(shop_id,revision,design)
select s.id,1,jsonb_build_object(
  'cover',urls[10],'hours','每日 09:00–19:00',
  'intro','南头古城街角的独立咖啡馆。窗边留了两个座位，吧台每天换一支手冲豆。',
  'products',products.items,'sections',(select jsonb_agg(block order by section) from sections)
) from trip.shops s cross join products cross join photos
where s.id='coffee' and s.name='橙光咖啡' and s.active
on conflict (shop_id) do nothing;

-- Add an article only to the untouched, first-revision coffee demo.
update trip.storefronts set design=jsonb_set(
 design,'{sections,3,items,0}',(design#>'{sections,3,items,0}') ||
 jsonb_build_object('layout','article','blocks',jsonb_build_array(
  jsonb_build_object('kind','heading','text','先从一把豆子开始','bold',true,'italic',false),
  jsonb_build_object('kind','paragraph','text','坐在吧台，闻一闻刚磨开的豆子。第一杯试试花香明亮的浅烘，第二杯换成带坚果香的中烘。','bold',false,'italic',false),
  jsonb_build_object('kind','image','url',design#>>'{products,3,cover}'),
  jsonb_build_object('kind','quote','text','留一点咖啡，等它慢慢凉下来，再尝尝甜味有什么变化。','bold',false,'italic',false),
  jsonb_build_object('kind','paragraph','text','体验包含两款单品豆和手冲器具。请在开始前十分钟到店，向吧台出示登记信息。','bold',false,'italic',false)
 ))),revision=2,updated_at=now()
where shop_id='coffee' and revision=1 and design#>>'{sections,3,items,0,id}'='feature-1'
 and design#>>'{products,3,id}'='pour-over' and design#>'{sections,3,items,0,blocks}' is null
 and design#>>'{sections,3,items,0,layout}' is null;
