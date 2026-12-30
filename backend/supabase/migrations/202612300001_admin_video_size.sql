-- 10 GiB at 4 MiB per encrypted part.
alter table trip.video_uploads drop constraint video_uploads_total_check,
 add constraint video_uploads_total_check check(total between 2 and 2560);
alter table trip.video_jobs drop constraint video_jobs_chunks_check,
 add constraint video_jobs_chunks_check check(chunks between 1 and 2560);
