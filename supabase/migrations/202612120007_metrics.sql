create table phishing_lab_private.assessment_classifications (
  assessment_kind text not null,
  version integer not null,
  position smallint not null,
  is_suspicious boolean not null,
  primary key (assessment_kind, version, position),
  foreign key (assessment_kind, version, position)
    references phishing_lab_private.assessment_items
);

insert into phishing_lab_private.assessment_classifications
  (assessment_kind, version, position, is_suspicious)
select kind, 1, item, item in (3, 5, 11, 18)
from unnest(array['initial', 'final']) as kind
cross join unnest(array[3, 5, 8, 11, 15, 18, 20]) as item;

alter table phishing_lab_private.assessment_classifications enable row level security;

create function public.learning_classification_metrics(p_attempt uuid)
returns table (false_positive bigint, false_negative bigint, legitimate_total bigint, suspicious_total bigint)
language sql stable security definer set search_path = ''
as $$
  select count(*) filter (where not c.is_suspicious and not r.correct),
    count(*) filter (where c.is_suspicious and not r.correct),
    count(*) filter (where not c.is_suspicious),
    count(*) filter (where c.is_suspicious)
  from public.learning_assessment_attempts a
  join public.learning_assessment_responses r on r.attempt_id = a.id
  join phishing_lab_private.assessment_classifications c
    on c.assessment_kind = a.assessment_kind and c.version = a.version and c.position = r.position
  where a.id = p_attempt and a.user_id = auth.uid()
  group by a.id
$$;

revoke all on function public.learning_classification_metrics(uuid) from public, anon, authenticated;
grant execute on function public.learning_classification_metrics(uuid) to authenticated;
