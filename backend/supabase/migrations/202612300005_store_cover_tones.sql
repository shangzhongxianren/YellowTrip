-- Sampled from the current artwork. Avoid changing stores that have replaced their cover.
update trip.storefronts d set design=jsonb_set(d.design,'{coverTone}',to_jsonb(t.color))
from (values
 ('https://yellow-trip-admin-dev.pages.dev/spa-1.jpg','#193723'),
 ('https://yellow-trip-admin-dev.pages.dev/spa-2.jpg','#5b1d14'),
 ('https://yellow-trip-admin-dev.pages.dev/spa-3.jpg','#491720'),
 ('https://yellow-trip-admin-dev.pages.dev/spa-4.jpg','#5a3414'),
 ('https://yellow-trip-admin-dev.pages.dev/spa-5.jpg','#14353f'),
 ('https://images.unsplash.com/photo-1445116572660-236099ec97a0?w=800&q=80','#3d3930')
) as t(url,color)
where d.design->>'cover'=t.url and d.design->>'coverTone' is null;
