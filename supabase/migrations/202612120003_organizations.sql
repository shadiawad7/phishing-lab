create table public.learning_organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  created_at timestamptz not null default now()
);

create table public.learning_organization_admins (
  organization_id uuid not null references public.learning_organizations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  primary key (organization_id, user_id)
);

create index learning_organization_admins_user on public.learning_organization_admins(user_id);

create table public.learning_groups (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.learning_organizations on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 120),
  created_at timestamptz not null default now(),
  unique (organization_id, name)
);

create table public.learning_group_members (
  group_id uuid not null references public.learning_groups on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index learning_group_members_user on public.learning_group_members(user_id);

create table phishing_lab_private.group_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.learning_groups on delete cascade,
  code_hash bytea not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null check (expires_at > created_at),
  deactivated_at timestamptz
);

create index learning_group_invites_group on phishing_lab_private.group_invites(group_id);

alter table public.learning_organizations enable row level security;
alter table public.learning_organization_admins enable row level security;
alter table public.learning_groups enable row level security;
alter table public.learning_group_members enable row level security;
alter table phishing_lab_private.group_invites enable row level security;

revoke all on public.learning_organizations, public.learning_organization_admins, public.learning_groups, public.learning_group_members from public, anon, authenticated;
grant select on public.learning_organizations, public.learning_organization_admins, public.learning_groups, public.learning_group_members to authenticated;
grant insert (organization_id, name) on public.learning_groups to authenticated;

create policy learning_org_admin_read on public.learning_organization_admins for select to authenticated using (user_id = (select auth.uid()));
create policy learning_org_read on public.learning_organizations for select to authenticated using (
  exists (select 1 from public.learning_organization_admins a where a.organization_id = id)
);
create policy learning_group_read on public.learning_groups for select to authenticated using (
  exists (select 1 from public.learning_organization_admins a where a.organization_id = learning_groups.organization_id)
  or exists (select 1 from public.learning_group_members m where m.group_id = id)
);
create policy learning_group_insert on public.learning_groups for insert to authenticated with check (
  exists (select 1 from public.learning_organization_admins a where a.organization_id = learning_groups.organization_id)
);
create policy learning_member_read on public.learning_group_members for select to authenticated using (user_id = (select auth.uid()));

create function public.learning_group_invites(p_group uuid)
returns table (id uuid, expires_at timestamptz, deactivated_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select i.id, i.expires_at, i.deactivated_at
  from phishing_lab_private.group_invites i
  join public.learning_groups g on g.id = i.group_id
  join public.learning_organization_admins a on a.organization_id = g.organization_id
  where i.group_id = p_group and a.user_id = auth.uid()
  order by i.created_at desc
$$;

create function public.learning_create_invite(p_group uuid, p_days integer) returns text
language plpgsql security definer set search_path = ''
as $$
declare code text := gen_random_uuid()::text;
begin
  if p_days is null or p_days not between 1 and 90 or not exists (
    select 1 from public.learning_groups g
    join public.learning_organization_admins a on a.organization_id = g.organization_id
    where g.id = p_group and a.user_id = auth.uid()
  ) then raise exception 'invalid invite request'; end if;

  insert into phishing_lab_private.group_invites (group_id, code_hash, expires_at)
  values (p_group, sha256(convert_to(code, 'UTF8')), now() + make_interval(days => p_days));
  return code;
end
$$;

create function public.learning_deactivate_invite(p_invite uuid) returns boolean
language sql security definer set search_path = ''
as $$
  with changed as (
    update phishing_lab_private.group_invites i
    set deactivated_at = coalesce(i.deactivated_at, now())
    from public.learning_groups g
    join public.learning_organization_admins a on a.organization_id = g.organization_id
    where i.id = p_invite and i.group_id = g.id and a.user_id = auth.uid()
    returning i.id
  )
  select exists (select 1 from changed)
$$;

create function public.learning_join_group(p_code text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare target uuid;
begin
  if auth.uid() is null or p_code is null or p_code !~ '^[0-9a-f-]{36}$' then return false; end if;
  select i.group_id into target from phishing_lab_private.group_invites i
  where i.code_hash = sha256(convert_to(p_code, 'UTF8')) and i.expires_at > now() and i.deactivated_at is null
  for share;
  if not found then return false; end if;
  insert into public.learning_group_members (group_id, user_id) values (target, auth.uid()) on conflict do nothing;
  return true;
end
$$;

create function public.learning_group_summary(p_group uuid)
returns table (participants bigint, completed bigint, initial_average numeric, final_average numeric)
language sql stable security definer set search_path = ''
as $$
  select count(m.user_id), count(f.id),
    case when count(i.id) >= 5 then round(avg(100.0 * i.score / i.total_questions), 1) end,
    case when count(f.id) >= 5 then round(avg(100.0 * f.score / f.total_questions), 1) end
  from public.learning_groups g
  join public.learning_organization_admins a on a.organization_id = g.organization_id and a.user_id = auth.uid()
  left join public.learning_group_members m on m.group_id = g.id
  left join lateral (
    select id, score, total_questions from public.learning_assessment_attempts
    where user_id = m.user_id and assessment_kind = 'initial' and completed_at >= m.joined_at
    order by completed_at desc limit 1
  ) i on true
  left join lateral (
    select id, score, total_questions from public.learning_assessment_attempts
    where user_id = m.user_id and assessment_kind = 'final' and completed_at >= m.joined_at
    order by completed_at desc limit 1
  ) f on true
  where g.id = p_group
  group by g.id
$$;

revoke all on function public.learning_group_invites(uuid), public.learning_create_invite(uuid, integer),
  public.learning_deactivate_invite(uuid), public.learning_join_group(text), public.learning_group_summary(uuid)
from public, anon, authenticated;
grant execute on function public.learning_group_invites(uuid), public.learning_create_invite(uuid, integer),
  public.learning_deactivate_invite(uuid), public.learning_join_group(text), public.learning_group_summary(uuid)
to authenticated;
