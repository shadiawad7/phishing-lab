create table phishing_lab_private.simulation_keys (
  category text not null references public.learning_modules,
  position smallint not null check (position between 1 and 6),
  suspicious boolean not null,
  primary key (category, position)
);

insert into phishing_lab_private.simulation_keys (category, position, suspicious) values
  ('phishing', 1, true),
  ('phishing', 2, false),
  ('phishing', 3, true),
  ('phishing', 4, false),
  ('phishing', 5, true),
  ('phishing', 6, false),
  ('smishing', 1, true),
  ('smishing', 2, false),
  ('smishing', 3, true),
  ('smishing', 4, false),
  ('smishing', 5, true),
  ('smishing', 6, false),
  ('quishing', 1, true),
  ('quishing', 2, false),
  ('quishing', 3, true),
  ('quishing', 4, false),
  ('quishing', 5, true),
  ('quishing', 6, false),
  ('web-phishing', 1, true),
  ('web-phishing', 2, false),
  ('web-phishing', 3, true),
  ('web-phishing', 4, false),
  ('web-phishing', 5, true),
  ('web-phishing', 6, false),
  ('ingenieria-social', 1, true),
  ('ingenieria-social', 2, false),
  ('ingenieria-social', 3, true),
  ('ingenieria-social', 4, false),
  ('ingenieria-social', 5, true),
  ('ingenieria-social', 6, false);

create table public.learning_simulation_attempts (
  user_id uuid not null references auth.users on delete cascade,
  category text not null,
  position smallint not null,
  selected_suspicious boolean not null,
  correct boolean not null,
  completed_at timestamptz not null default now(),
  primary key (user_id, category, position),
  foreign key (category, position) references phishing_lab_private.simulation_keys
);

alter table phishing_lab_private.simulation_keys enable row level security;
alter table public.learning_simulation_attempts enable row level security;
revoke all on public.learning_simulation_attempts from public, anon, authenticated;
grant select on public.learning_simulation_attempts to authenticated;
create policy learning_simulation_read on public.learning_simulation_attempts for select to authenticated using (user_id = (select auth.uid()));

create function public.learning_record_simulation(p_category text, p_position smallint, p_suspicious boolean)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare expected boolean;
begin
  if auth.uid() is null or p_suspicious is null then raise exception 'invalid simulation submission'; end if;
  select suspicious into strict expected from phishing_lab_private.simulation_keys
  where category = p_category and position = p_position;
  insert into public.learning_simulation_attempts (user_id, category, position, selected_suspicious, correct)
  values (auth.uid(), p_category, p_position, p_suspicious, p_suspicious = expected)
  on conflict (user_id, category, position) do nothing;
  return p_suspicious = expected;
end
$$;

revoke all on function public.learning_record_simulation(text, smallint, boolean) from public, anon, authenticated;
grant execute on function public.learning_record_simulation(text, smallint, boolean) to authenticated;
