alter table trip.channels
 add column layout text not null default 'waterfall' check(layout in ('waterfall','card','services')),
 add column service_category text;
alter table trip.shortcuts
 add column layout text not null default 'waterfall' check(layout in ('waterfall','card','services')),
 add column icon_style text not null default 'plain' check(icon_style in ('plain','round','tile'));

update trip.channels set title='按摩',layout='services',service_category='按摩足疗'
 where title='展览' and not exists(select 1 from trip.channels where title='按摩');
update trip.shortcuts set title='按摩',layout='services',category='按摩足疗',channel_id=null,icon_key='massage',icon_url=null
 where title='展览' and not exists(select 1 from trip.shortcuts where title='按摩');

-- Keep sample inventory confined to the test dataset. No synthetic reviews or orders.
with examples(id,name,region,address,design) as (values
('demo-spa-1','松间里 · 中式推拿','sz','南山 · 科技园','{"cover":"https://yellow-trip-admin-dev.pages.dev/spa-1.jpg","intro":"独立雅间，木质香调，晚间可到店。","hours":"10:00–23:00","products":[{"id":"spa-1","cover":"https://yellow-trip-admin-dev.pages.dev/spa-1.jpg","priceMinor":9800,"currency":"CNY","active":true,"source":{"name":"40 分钟 肩颈舒缓推拿","category":"推拿养生","summary":"独立雅间，木质香调，晚间可到店。","blocks":[]},"translations":{}},{"id":"spa-2","cover":"https://yellow-trip-admin-dev.pages.dev/spa-1.jpg","priceMinor":12800,"currency":"CNY","active":true,"source":{"name":"60 分钟 足底放松","category":"休闲足浴","summary":"独立雅间，木质香调，晚间可到店。","blocks":[]},"translations":{}}],"sections":[]}'::jsonb),
('demo-spa-2','栖水 · 足浴会馆','sz','南山 · 南头古城','{"cover":"https://yellow-trip-admin-dev.pages.dev/spa-2.jpg","intro":"热水泡脚，搭配足底按摩和花茶。","hours":"11:00–24:00","products":[{"id":"spa-1","cover":"https://yellow-trip-admin-dev.pages.dev/spa-2.jpg","priceMinor":8900,"currency":"CNY","active":true,"source":{"name":"40 分钟 草本泡脚＋足底按摩","category":"休闲足浴","summary":"热水泡脚，搭配足底按摩和花茶。","blocks":[]},"translations":{}},{"id":"spa-2","cover":"https://yellow-trip-admin-dev.pages.dev/spa-2.jpg","priceMinor":11900,"currency":"CNY","active":true,"source":{"name":"60 分钟 肩背放松","category":"肩颈放松","summary":"热水泡脚，搭配足底按摩和花茶。","blocks":[]},"translations":{}}],"sections":[]}'::jsonb),
('demo-spa-3','兰庭 · 芳香 SPA','lh','罗湖 · 东门','{"cover":"https://yellow-trip-admin-dev.pages.dev/spa-3.jpg","intro":"安静单间，自选精油香型。","hours":"10:30–22:00","products":[{"id":"spa-1","cover":"https://yellow-trip-admin-dev.pages.dev/spa-3.jpg","priceMinor":18800,"currency":"CNY","active":true,"source":{"name":"60 分钟 芳香精油全身按摩","category":"按摩 SPA","summary":"安静单间，自选精油香型。","blocks":[]},"translations":{}},{"id":"spa-2","cover":"https://yellow-trip-admin-dev.pages.dev/spa-3.jpg","priceMinor":8800,"currency":"CNY","active":true,"source":{"name":"40 分钟 轻柔头部按摩","category":"头部护理","summary":"安静单间，自选精油香型。","blocks":[]},"translations":{}}],"sections":[]}'::jsonb),
('demo-spa-4','知竹 · 轻养生','sz','南山 · 后海','{"cover":"https://yellow-trip-admin-dev.pages.dev/spa-4.jpg","intro":"午休短时项目，提供无香选择。","hours":"09:00–21:00","products":[{"id":"spa-1","cover":"https://yellow-trip-admin-dev.pages.dev/spa-4.jpg","priceMinor":6900,"currency":"CNY","active":true,"source":{"name":"40 分钟 午间肩颈按摩","category":"肩颈放松","summary":"午休短时项目，提供无香选择。","blocks":[]},"translations":{}},{"id":"spa-2","cover":"https://yellow-trip-admin-dev.pages.dev/spa-4.jpg","priceMinor":13800,"currency":"CNY","active":true,"source":{"name":"60 分钟 全身推拿","category":"推拿养生","summary":"午休短时项目，提供无香选择。","blocks":[]},"translations":{}}],"sections":[]}'::jsonb),
('demo-spa-5','听澜 · 海景 SPA','dp','大鹏 · 较场尾','{"cover":"https://yellow-trip-admin-dev.pages.dev/spa-5.jpg","intro":"海边小院，旅行后放松双脚。","hours":"10:00–22:00","products":[{"id":"spa-1","cover":"https://yellow-trip-admin-dev.pages.dev/spa-5.jpg","priceMinor":16800,"currency":"CNY","active":true,"source":{"name":"60 分钟 海盐舒缓按摩","category":"按摩 SPA","summary":"海边小院，旅行后放松双脚。","blocks":[]},"translations":{}},{"id":"spa-2","cover":"https://yellow-trip-admin-dev.pages.dev/spa-5.jpg","priceMinor":7800,"currency":"CNY","active":true,"source":{"name":"40 分钟 热水足浴","category":"休闲足浴","summary":"海边小院，旅行后放松双脚。","blocks":[]},"translations":{}}],"sections":[]}'::jsonb)
), added as (
 insert into trip.shops(id,name,category,region,address)
 select e.id,e.name,'按摩足疗',e.region,e.address from examples e join trip.regions r on r.id=e.region
 where exists(select 1 from trip.media where url like 'https://media-dev.mewpupu.com/trip-media/%')
 on conflict do nothing returning id
)
insert into trip.storefronts(shop_id,revision,design)
 select a.id,1,e.design from added a join examples e on a.id=e.id;
