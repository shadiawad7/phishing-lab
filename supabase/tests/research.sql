begin;
insert into auth.users (id)
select ('30000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid
from generate_series(1, 7) i;

insert into public.administradores (user_id)
values ('30000000-0000-4000-8000-000000000007');

insert into public.consentimientos (user_id, granted_at)
select id, now() - interval '3 days' from auth.users
where id between '30000000-0000-4000-8000-000000000001' and '30000000-0000-4000-8000-000000000005';

insert into public.intentos (user_id, assessment_kind, version, score, total_questions, completed_at)
select id, 'initial', 1, 10, 20, now() - interval '2 days' from auth.users
where id between '30000000-0000-4000-8000-000000000001' and '30000000-0000-4000-8000-000000000006'
union all
select id, 'final', 1, 16, 20, now() - interval '1 day' from auth.users
where id between '30000000-0000-4000-8000-000000000001' and '30000000-0000-4000-8000-000000000006';

set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000007', true);
do $$
begin
  if not exists (
    select 1 from public.learning_research_summary()
    where paired_participants = 5 and initial_mean = 50 and final_mean = 80 and change_mean = 30
  ) then raise exception 'incorrect paired export or non-consenting participant included'; end if;
end
$$;

select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000005', true);
delete from public.consentimientos where user_id = auth.uid();
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000007', true);
do $$
begin
  if exists (select 1 from public.learning_research_summary()) then
    raise exception 'withdrawal or minimum cohort threshold failed';
  end if;
end
$$;

rollback;
