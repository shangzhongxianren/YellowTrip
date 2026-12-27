alter table trip.chat_lines add column image_ref jsonb
 check (image_ref is null or product is null);
