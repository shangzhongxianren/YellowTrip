-- Existing public links remain readable. Only the Worker can write new media to R2.
drop policy if exists trip_upload on storage.objects;
drop function if exists public.trip_can_upload();

-- Only seed the dev project. No fake interaction counts or paid placement.
\getenv project_url SUPABASE_URL
\if :{?project_url}
select :'project_url' = 'https://jxeyowtwowgeoxjmfefd.supabase.co' as is_dev \gset
\if :is_dev
insert into trip.articles(id,title,region_id,place,lat,lng,blocks,published_at)
values('r2-preview','深圳旅行图集与短片 · 测试示例','sz','深圳南山区',22.54,113.93,
 '[{"type":"image","value":"https://media-dev.mewpupu.com/travel.png","width":1254,"height":1254},
   {"type":"text","value":"这是一篇图文混排测试文章。下方的 24 秒示例视频可以播放、暂停和拖动进度。"},
   {"type":"video","value":"https://media-dev.mewpupu.com/sample.mp4","width":1280,"height":720,"durationMs":24000}]'::jsonb,
 now()) on conflict(id) do nothing;
\endif
\endif
