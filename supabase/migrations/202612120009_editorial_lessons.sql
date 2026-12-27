create table public.learning_editorial_lessons (
  id uuid primary key default gen_random_uuid(),
  module_id text not null references public.learning_modules,
  title text not null check (char_length(btrim(title)) between 2 and 120),
  body text not null check (char_length(btrim(body)) between 10 and 8000),
  state text not null default 'draft' check (state in ('draft', 'published', 'archived')),
  updated_at timestamptz not null default now()
);

create index learning_editorial_lessons_module on public.learning_editorial_lessons(module_id, state);
alter table public.learning_editorial_lessons enable row level security;
revoke all on public.learning_editorial_lessons from public, anon, authenticated;
grant select on public.learning_editorial_lessons to authenticated;
grant insert (module_id, title, body) on public.learning_editorial_lessons to authenticated;
grant update (module_id, title, body, state, updated_at) on public.learning_editorial_lessons to authenticated;

create policy learning_editorial_read on public.learning_editorial_lessons for select to authenticated using (
  state = 'published' or exists (select 1 from public.learning_platform_admins a where a.user_id = (select auth.uid()))
);
create policy learning_editorial_insert on public.learning_editorial_lessons for insert to authenticated with check (
  state = 'draft' and exists (select 1 from public.learning_platform_admins a where a.user_id = (select auth.uid()))
);
create policy learning_editorial_update on public.learning_editorial_lessons for update to authenticated using (
  exists (select 1 from public.learning_platform_admins a where a.user_id = (select auth.uid()))
) with check (
  exists (select 1 from public.learning_platform_admins a where a.user_id = (select auth.uid()))
);
