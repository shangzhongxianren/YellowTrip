alter table trip.comments
  add column images text[] not null default '{}' check (cardinality(images) <= 6),
  add column mentions jsonb not null default '[]' check (jsonb_typeof(mentions) = 'array' and jsonb_array_length(mentions) <= 10);

alter table trip.item_comments
  add column mentions jsonb not null default '[]' check (jsonb_typeof(mentions) = 'array' and jsonb_array_length(mentions) <= 10);
