-- Preserve rows, grants, foreign keys and row-level policies.
alter table public.learning_modules rename to modulos;
alter table public.learning_module_progress rename to progreso;
alter table public.learning_platform_admins rename to administradores;
alter table public.learning_assessment_attempts rename to intentos;
alter table public.learning_assessment_responses rename to respuestas;
alter table public.learning_organizations rename to entidades;
alter table public.learning_organization_admins rename to gestores;
alter table public.learning_groups rename to grupos;
alter table public.learning_group_members rename to miembros;
alter table public.learning_certificates rename to certificados;
alter table public.learning_research_consents rename to consentimientos;
alter table public.learning_simulation_attempts rename to simulaciones;
alter table public.learning_editorial_lessons rename to lecciones;
alter table phishing_lab_private.assessment_items rename to preguntas;
alter table phishing_lab_private.group_invites rename to invitaciones;
alter table phishing_lab_private.simulation_keys rename to claves_simulacion;
alter table phishing_lab_private.assessment_classifications rename to clasificaciones;

-- SQL function bodies refer to tables by name.
create or replace function public.learning_assessment(p_kind text)
returns table (version integer, "position" smallint, category text, prompt text, options text[])
language sql stable security definer set search_path = ''
as $$
  select i.version, i.position, i.category, i.prompt, i.options
  from phishing_lab_private.preguntas i
  where auth.uid() is not null and i.assessment_kind = p_kind
    and i.version = (select max(j.version) from phishing_lab_private.preguntas j where j.assessment_kind = p_kind)
    and (p_kind = 'initial' or not exists (
      select 1 from public.modulos m where not exists (
        select 1 from public.progreso p
        where p.user_id = auth.uid() and p.module_id = m.id
      )
    ))
  order by i.position
$$;

create or replace function public.learning_submit_assessment(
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

  select id into attempt from public.intentos
  where user_id = participant and assessment_kind = p_kind and version = p_version;
  if found then return attempt; end if;

  select count(*), count(*) filter (where p_options[i.position] = i.correct_option)
  into question_count, points
  from public.learning_assessment(p_kind) q
  join phishing_lab_private.preguntas i
    on i.assessment_kind = p_kind and i.version = q.version and i.position = q.position
  where q.version = p_version;

  if question_count = 0 or cardinality(p_options) is distinct from question_count
    or cardinality(p_elapsed) is distinct from question_count or exists (
      select 1 from phishing_lab_private.preguntas i
      where i.assessment_kind = p_kind and i.version = p_version and (
        p_options[i.position] is null or p_options[i.position] not between 1 and cardinality(i.options)
        or p_elapsed[i.position] is null or p_elapsed[i.position] not between 0 and 3600000
      )
    ) then raise exception 'invalid assessment submission'; end if;

  insert into public.intentos (user_id, assessment_kind, version, score, total_questions)
  values (participant, p_kind, p_version, points, question_count)
  on conflict (user_id, assessment_kind, version) do nothing returning id into attempt;

  if attempt is null then
    select id into strict attempt from public.intentos
    where user_id = participant and assessment_kind = p_kind and version = p_version;
    return attempt;
  end if;

  insert into public.respuestas (attempt_id, position, category, selected_option, correct, elapsed_ms)
  select attempt, i.position, i.category, p_options[i.position],
    p_options[i.position] = i.correct_option, p_elapsed[i.position]
  from phishing_lab_private.preguntas i
  where i.assessment_kind = p_kind and i.version = p_version;
  return attempt;
end
$$;

create or replace function public.learning_final_feedback(p_attempt uuid)
returns table ("position" smallint, prompt text, explanation text, correct boolean)
language sql stable security definer set search_path = ''
as $$
  select i.position, i.prompt, i.explanation, r.correct
  from public.intentos a
  join public.respuestas r on r.attempt_id = a.id
  join phishing_lab_private.preguntas i
    on i.assessment_kind = a.assessment_kind and i.version = a.version and i.position = r.position
  where a.id = p_attempt and a.user_id = auth.uid() and a.assessment_kind = 'final'
  order by i.position
$$;

create or replace function public.learning_group_invites(p_group uuid)
returns table (id uuid, expires_at timestamptz, deactivated_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select i.id, i.expires_at, i.deactivated_at
  from phishing_lab_private.invitaciones i
  join public.grupos g on g.id = i.group_id
  join public.gestores a on a.organization_id = g.organization_id
  where i.group_id = p_group and a.user_id = auth.uid()
  order by i.created_at desc
$$;

create or replace function public.learning_create_invite(p_group uuid, p_days integer) returns text
language plpgsql security definer set search_path = ''
as $$
declare code text := gen_random_uuid()::text;
begin
  if p_days is null or p_days not between 1 and 90 or not exists (
    select 1 from public.grupos g
    join public.gestores a on a.organization_id = g.organization_id
    where g.id = p_group and a.user_id = auth.uid()
  ) then raise exception 'invalid invite request'; end if;

  insert into phishing_lab_private.invitaciones (group_id, code_hash, expires_at)
  values (p_group, sha256(convert_to(code, 'UTF8')), now() + make_interval(days => p_days));
  return code;
end
$$;

create or replace function public.learning_deactivate_invite(p_invite uuid) returns boolean
language sql security definer set search_path = ''
as $$
  with changed as (
    update phishing_lab_private.invitaciones i
    set deactivated_at = coalesce(i.deactivated_at, now())
    from public.grupos g
    join public.gestores a on a.organization_id = g.organization_id
    where i.id = p_invite and i.group_id = g.id and a.user_id = auth.uid()
    returning i.id
  )
  select exists (select 1 from changed)
$$;

create or replace function public.learning_join_group(p_code text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare target uuid;
begin
  if auth.uid() is null or p_code is null or p_code !~ '^[0-9a-f-]{36}$' then return false; end if;
  select i.group_id into target from phishing_lab_private.invitaciones i
  where i.code_hash = sha256(convert_to(p_code, 'UTF8')) and i.expires_at > now() and i.deactivated_at is null
  for share;
  if not found then return false; end if;
  insert into public.miembros (group_id, user_id) values (target, auth.uid()) on conflict do nothing;
  return true;
end
$$;

create or replace function public.learning_group_summary(p_group uuid)
returns table (participants bigint, completed bigint, initial_average numeric, final_average numeric)
language sql stable security definer set search_path = ''
as $$
  select count(m.user_id), count(f.id),
    case when count(i.id) >= 5 then round(avg(100.0 * i.score / i.total_questions), 1) end,
    case when count(f.id) >= 5 then round(avg(100.0 * f.score / f.total_questions), 1) end
  from public.grupos g
  join public.gestores a on a.organization_id = g.organization_id and a.user_id = auth.uid()
  left join public.miembros m on m.group_id = g.id
  left join lateral (
    select id, score, total_questions from public.intentos
    where user_id = m.user_id and assessment_kind = 'initial' and completed_at >= m.joined_at
    order by completed_at desc limit 1
  ) i on true
  left join lateral (
    select id, score, total_questions from public.intentos
    where user_id = m.user_id and assessment_kind = 'final' and completed_at >= m.joined_at
    order by completed_at desc limit 1
  ) f on true
  where g.id = p_group
  group by g.id
$$;

create or replace function public.learning_issue_certificate(p_name text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  participant uuid := auth.uid();
  qualifying_attempt uuid;
  certificate uuid;
  display_name text := nullif(btrim(p_name), '');
begin
  if participant is null then raise exception 'authentication required'; end if;
  if display_name is not null and (char_length(display_name) not between 2 and 80 or display_name ~ '[[:cntrl:]]') then
    raise exception 'invalid participant name';
  end if;
  if exists (
    select 1 from public.modulos m where not exists (
      select 1 from public.progreso p where p.user_id = participant and p.module_id = m.id
    )
  ) then return null; end if;
  select id into qualifying_attempt from public.intentos
  where user_id = participant and assessment_kind = 'final' and score::numeric * 100 >= 70 * total_questions
  order by completed_at desc limit 1;
  if qualifying_attempt is null then return null; end if;
  insert into public.certificados (user_id, attempt_id, participant_name)
  values (participant, qualifying_attempt, display_name)
  on conflict (user_id) do nothing returning id into certificate;
  if certificate is null then
    select id into strict certificate from public.certificados where user_id = participant;
  end if;
  return certificate;
end
$$;

create or replace function public.learning_research_summary()
returns table (
  initial_version integer, final_version integer, paired_participants bigint,
  initial_mean numeric, final_mean numeric, change_mean numeric
)
language sql stable security definer set search_path = ''
as $$
  with scores as (
    select i.version as iv, f.version as fv, 100.0 * i.score / i.total_questions as pre,
      100.0 * f.score / f.total_questions as post
    from public.consentimientos c
    join public.intentos i on i.user_id = c.user_id and i.assessment_kind = 'initial'
      and i.completed_at >= c.granted_at
    join public.intentos f on f.user_id = c.user_id and f.assessment_kind = 'final'
      and f.completed_at >= i.completed_at
    where exists (select 1 from public.administradores a where a.user_id = auth.uid())
  )
  select iv, fv, count(*), round(avg(pre), 1), round(avg(post), 1), round(avg(post - pre), 1)
  from scores group by iv, fv having count(*) >= 5
  order by iv, fv
$$;

create or replace function public.learning_platform_summary()
returns table (participants bigint, organizations bigint, initial_completed bigint, final_completed bigint,
  initial_mean numeric, final_mean numeric)
language sql stable security definer set search_path = ''
as $$
  with latest as (
    select distinct on (user_id, assessment_kind) user_id, assessment_kind, score, total_questions
    from public.intentos
    order by user_id, assessment_kind, completed_at desc
  )
  select count(distinct user_id), (select count(*) from public.entidades),
    count(*) filter (where assessment_kind = 'initial'), count(*) filter (where assessment_kind = 'final'),
    round(avg(100.0 * score / total_questions) filter (where assessment_kind = 'initial'), 1),
    round(avg(100.0 * score / total_questions) filter (where assessment_kind = 'final'), 1)
  from latest
  having exists (select 1 from public.administradores a where a.user_id = auth.uid())
$$;

create or replace function public.learning_record_simulation(p_category text, p_position smallint, p_suspicious boolean)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare expected boolean;
begin
  if auth.uid() is null or p_suspicious is null then raise exception 'invalid simulation submission'; end if;
  select suspicious into strict expected from phishing_lab_private.claves_simulacion
  where category = p_category and position = p_position;
  insert into public.simulaciones (user_id, category, position, selected_suspicious, correct)
  values (auth.uid(), p_category, p_position, p_suspicious, p_suspicious = expected)
  on conflict (user_id, category, position) do nothing;
  return p_suspicious = expected;
end
$$;

create or replace function public.learning_classification_metrics(p_attempt uuid)
returns table (false_positive bigint, false_negative bigint, legitimate_total bigint, suspicious_total bigint)
language sql stable security definer set search_path = ''
as $$
  select count(*) filter (where not c.is_suspicious and not r.correct),
    count(*) filter (where c.is_suspicious and not r.correct),
    count(*) filter (where not c.is_suspicious),
    count(*) filter (where c.is_suspicious)
  from public.intentos a
  join public.respuestas r on r.attempt_id = a.id
  join phishing_lab_private.clasificaciones c
    on c.assessment_kind = a.assessment_kind and c.version = a.version and c.position = r.position
  where a.id = p_attempt and a.user_id = auth.uid()
  group by a.id
$$;

create table public.usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null
);

alter table public.usuarios enable row level security;
revoke all on public.usuarios from public, anon, authenticated;
grant select on public.usuarios to authenticated;
create policy usuarios_read on public.usuarios for select to authenticated
  using (id = (select auth.uid()));

create function phishing_lab_private.sync_usuario() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is null or new.is_anonymous then
    delete from public.usuarios where id = new.id;
  else
    insert into public.usuarios (id, email, created_at)
    values (new.id, new.email, new.created_at)
    on conflict (id) do update set email = excluded.email;
  end if;
  return new;
end
$$;

revoke all on function phishing_lab_private.sync_usuario() from public, anon, authenticated;

-- Prevent concurrent Auth writes between the backfill and trigger installation.
lock table auth.users in share row exclusive mode;
insert into public.usuarios (id, email, created_at)
select id, email, created_at from auth.users
where email is not null and is_anonymous is not true;

create trigger sync_usuario
after insert or update of email, is_anonymous on auth.users
for each row execute function phishing_lab_private.sync_usuario();

notify pgrst, 'reload schema';
