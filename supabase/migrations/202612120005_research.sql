create table public.learning_research_consents (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  protocol_version integer not null default 1 check (protocol_version = 1),
  granted_at timestamptz not null default now()
);

alter table public.learning_research_consents enable row level security;
revoke all on public.learning_research_consents from public, anon, authenticated;
grant select, delete on public.learning_research_consents to authenticated;
grant insert (protocol_version) on public.learning_research_consents to authenticated;
create policy learning_consent_read on public.learning_research_consents for select to authenticated using (user_id = (select auth.uid()));
create policy learning_consent_grant on public.learning_research_consents for insert to authenticated with check (user_id = (select auth.uid()));
create policy learning_consent_withdraw on public.learning_research_consents for delete to authenticated using (user_id = (select auth.uid()));

create function public.learning_research_summary()
returns table (
  initial_version integer, final_version integer, paired_participants bigint,
  initial_mean numeric, final_mean numeric, change_mean numeric
)
language sql stable security definer set search_path = ''
as $$
  with scores as (
    select i.version as iv, f.version as fv, 100.0 * i.score / i.total_questions as pre,
      100.0 * f.score / f.total_questions as post
    from public.learning_research_consents c
    join public.learning_assessment_attempts i on i.user_id = c.user_id and i.assessment_kind = 'initial'
      and i.completed_at >= c.granted_at
    join public.learning_assessment_attempts f on f.user_id = c.user_id and f.assessment_kind = 'final'
      and f.completed_at >= i.completed_at
    where exists (select 1 from public.learning_platform_admins a where a.user_id = auth.uid())
  )
  select iv, fv, count(*), round(avg(pre), 1), round(avg(post), 1), round(avg(post - pre), 1)
  from scores group by iv, fv having count(*) >= 5
  order by iv, fv
$$;

create function public.learning_platform_summary()
returns table (participants bigint, organizations bigint, initial_completed bigint, final_completed bigint,
  initial_mean numeric, final_mean numeric)
language sql stable security definer set search_path = ''
as $$
  with latest as (
    select distinct on (user_id, assessment_kind) user_id, assessment_kind, score, total_questions
    from public.learning_assessment_attempts
    order by user_id, assessment_kind, completed_at desc
  )
  select count(distinct user_id), (select count(*) from public.learning_organizations),
    count(*) filter (where assessment_kind = 'initial'), count(*) filter (where assessment_kind = 'final'),
    round(avg(100.0 * score / total_questions) filter (where assessment_kind = 'initial'), 1),
    round(avg(100.0 * score / total_questions) filter (where assessment_kind = 'final'), 1)
  from latest
  having exists (select 1 from public.learning_platform_admins a where a.user_id = auth.uid())
$$;

revoke all on function public.learning_research_summary(), public.learning_platform_summary() from public, anon, authenticated;
grant execute on function public.learning_research_summary(), public.learning_platform_summary() to authenticated;
