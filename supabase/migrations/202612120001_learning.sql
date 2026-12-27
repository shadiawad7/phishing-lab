-- These tables use new names to preserve any existing assessment_results data.
create schema phishing_lab_private;
revoke all on schema phishing_lab_private from public, anon, authenticated;

create table public.learning_modules (
  id text primary key,
  title text not null,
  position smallint not null unique check (position > 0),
  created_at timestamptz not null default now()
);

insert into public.learning_modules (id, title, position) values
  ('phishing', 'Phishing', 1), ('smishing', 'Smishing', 2),
  ('quishing', 'Quishing', 3), ('web-phishing', 'Phishing web', 4),
  ('ingenieria-social', 'Ingeniería social', 5);

create table public.learning_module_progress (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  module_id text not null references public.learning_modules,
  completed_at timestamptz not null default now(),
  primary key (user_id, module_id)
);

create table public.learning_platform_admins (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

create table phishing_lab_private.assessment_items (
  assessment_kind text not null check (assessment_kind in ('initial', 'final')),
  version integer not null check (version > 0),
  position smallint not null check (position > 0),
  category text not null references public.learning_modules,
  prompt text not null,
  options text[] not null check (cardinality(options) >= 2),
  correct_option smallint not null check (correct_option between 1 and cardinality(options)),
  explanation text not null,
  primary key (assessment_kind, version, position)
);

create table public.learning_assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  assessment_kind text not null check (assessment_kind in ('initial', 'final')),
  version integer not null check (version > 0),
  score integer not null check (score >= 0),
  total_questions integer not null check (total_questions > 0 and score <= total_questions),
  completed_at timestamptz not null default now(),
  unique (user_id, assessment_kind, version)
);

create table public.learning_assessment_responses (
  attempt_id uuid not null references public.learning_assessment_attempts on delete cascade,
  position smallint not null check (position > 0),
  category text not null references public.learning_modules,
  selected_option smallint not null check (selected_option > 0),
  correct boolean not null,
  elapsed_ms integer not null check (elapsed_ms between 0 and 3600000),
  primary key (attempt_id, position)
);

alter table public.learning_modules enable row level security;
alter table public.learning_module_progress enable row level security;
alter table public.learning_platform_admins enable row level security;
alter table public.learning_assessment_attempts enable row level security;
alter table public.learning_assessment_responses enable row level security;
alter table phishing_lab_private.assessment_items enable row level security;

revoke all on public.learning_modules, public.learning_module_progress,
  public.learning_platform_admins, public.learning_assessment_attempts,
  public.learning_assessment_responses from public, anon, authenticated;
grant select on public.learning_modules, public.learning_module_progress,
  public.learning_platform_admins, public.learning_assessment_attempts,
  public.learning_assessment_responses to authenticated;
grant insert (module_id) on public.learning_module_progress to authenticated;

create policy learning_modules_read on public.learning_modules for select to authenticated using (true);
create policy learning_progress_read on public.learning_module_progress for select to authenticated using (user_id = (select auth.uid()));
create policy learning_progress_insert on public.learning_module_progress for insert to authenticated with check (user_id = (select auth.uid()));
create policy learning_admin_read on public.learning_platform_admins for select to authenticated using (user_id = (select auth.uid()));
create policy learning_attempt_read on public.learning_assessment_attempts for select to authenticated using (user_id = (select auth.uid()));
create policy learning_response_read on public.learning_assessment_responses for select to authenticated using (
  exists (select 1 from public.learning_assessment_attempts a
    where a.id = attempt_id and a.user_id = (select auth.uid()))
);

create function public.learning_assessment(p_kind text)
returns table (version integer, "position" smallint, category text, prompt text, options text[])
language sql stable security definer set search_path = ''
as $$
  select i.version, i.position, i.category, i.prompt, i.options
  from phishing_lab_private.assessment_items i
  where auth.uid() is not null and i.assessment_kind = p_kind
    and i.version = (select max(j.version) from phishing_lab_private.assessment_items j where j.assessment_kind = p_kind)
    and (p_kind = 'initial' or not exists (
      select 1 from public.learning_modules m where not exists (
        select 1 from public.learning_module_progress p
        where p.user_id = auth.uid() and p.module_id = m.id
      )
    ))
  order by i.position
$$;

create function public.learning_submit_assessment(
  p_kind text, p_version integer, p_options integer[], p_elapsed integer[]
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  participant uuid := auth.uid();
  attempt uuid;
  question_count integer;
  points integer;
begin
  if participant is null then raise exception 'authentication required'; end if;

  select id into attempt from public.learning_assessment_attempts
  where user_id = participant and assessment_kind = p_kind and version = p_version;
  if found then return attempt; end if;

  select count(*), count(*) filter (where p_options[i.position] = i.correct_option)
  into question_count, points
  from public.learning_assessment(p_kind) q
  join phishing_lab_private.assessment_items i
    on i.assessment_kind = p_kind and i.version = q.version and i.position = q.position
  where q.version = p_version;

  if question_count = 0 or cardinality(p_options) is distinct from question_count
    or cardinality(p_elapsed) is distinct from question_count or exists (
      select 1 from phishing_lab_private.assessment_items i
      where i.assessment_kind = p_kind and i.version = p_version and (
        p_options[i.position] is null or p_options[i.position] not between 1 and cardinality(i.options)
        or p_elapsed[i.position] is null or p_elapsed[i.position] not between 0 and 3600000
      )
    ) then raise exception 'invalid assessment submission'; end if;

  insert into public.learning_assessment_attempts (user_id, assessment_kind, version, score, total_questions)
  values (participant, p_kind, p_version, points, question_count)
  on conflict (user_id, assessment_kind, version) do nothing returning id into attempt;

  if attempt is null then
    select id into strict attempt from public.learning_assessment_attempts
    where user_id = participant and assessment_kind = p_kind and version = p_version;
    return attempt;
  end if;

  insert into public.learning_assessment_responses (attempt_id, position, category, selected_option, correct, elapsed_ms)
  select attempt, i.position, i.category, p_options[i.position],
    p_options[i.position] = i.correct_option, p_elapsed[i.position]
  from phishing_lab_private.assessment_items i
  where i.assessment_kind = p_kind and i.version = p_version;
  return attempt;
end
$$;

create function public.learning_final_feedback(p_attempt uuid)
returns table ("position" smallint, prompt text, explanation text, correct boolean)
language sql stable security definer set search_path = ''
as $$
  select i.position, i.prompt, i.explanation, r.correct
  from public.learning_assessment_attempts a
  join public.learning_assessment_responses r on r.attempt_id = a.id
  join phishing_lab_private.assessment_items i
    on i.assessment_kind = a.assessment_kind and i.version = a.version and i.position = r.position
  where a.id = p_attempt and a.user_id = auth.uid() and a.assessment_kind = 'final'
  order by i.position
$$;

revoke all on function public.learning_assessment(text),
  public.learning_submit_assessment(text, integer, integer[], integer[]),
  public.learning_final_feedback(uuid) from public, anon, authenticated;
grant execute on function public.learning_assessment(text),
  public.learning_submit_assessment(text, integer, integer[], integer[]),
  public.learning_final_feedback(uuid) to authenticated;
