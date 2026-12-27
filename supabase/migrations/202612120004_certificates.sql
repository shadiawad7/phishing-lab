create table public.learning_certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users on delete cascade,
  attempt_id uuid not null references public.learning_assessment_attempts on delete cascade,
  participant_name text check (char_length(participant_name) between 2 and 80),
  issued_at timestamptz not null default now()
);

alter table public.learning_certificates enable row level security;
revoke all on public.learning_certificates from public, anon, authenticated;
grant select on public.learning_certificates to authenticated;
create policy learning_certificate_read on public.learning_certificates for select to authenticated using (user_id = (select auth.uid()));

create function public.learning_issue_certificate(p_name text) returns uuid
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
    select 1 from public.learning_modules m where not exists (
      select 1 from public.learning_module_progress p where p.user_id = participant and p.module_id = m.id
    )
  ) then return null; end if;
  select id into qualifying_attempt from public.learning_assessment_attempts
  where user_id = participant and assessment_kind = 'final' and score::numeric * 100 >= 70 * total_questions
  order by completed_at desc limit 1;
  if qualifying_attempt is null then return null; end if;
  insert into public.learning_certificates (user_id, attempt_id, participant_name)
  values (participant, qualifying_attempt, display_name)
  on conflict (user_id) do nothing returning id into certificate;
  if certificate is null then
    select id into strict certificate from public.learning_certificates where user_id = participant;
  end if;
  return certificate;
end
$$;

revoke all on function public.learning_issue_certificate(text) from public, anon, authenticated;
grant execute on function public.learning_issue_certificate(text) to authenticated;
