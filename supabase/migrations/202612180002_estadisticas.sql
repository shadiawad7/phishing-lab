create function public.estadisticas_plataforma() returns jsonb
language sql stable security definer set search_path = ''
as $$
  with latest as (
    select distinct on (user_id, assessment_kind)
      user_id, assessment_kind, 100.0 * score / total_questions as score_pct
    from public.intentos
    order by user_id, assessment_kind, completed_at desc, version desc
  ), pairs as (
    select i.score_pct as initial, f.score_pct as final
    from latest i join latest f using (user_id)
    where i.assessment_kind = 'initial' and f.assessment_kind = 'final'
  ), challenges as (
    select k.category, k.position, count(s.user_id) as participants,
      count(s.user_id) filter (where s.correct) as correct
    from phishing_lab_private.claves_simulacion k
    left join public.simulaciones s using (category, position)
    group by k.category, k.position
  )
  select jsonb_build_object(
    'organizations', (select count(*) from public.entidades),
    'registered', (select count(*) from public.usuarios),
    'participants', (select count(distinct user_id) from (
      select user_id from public.intentos
      union all select user_id from public.simulaciones
      union all select user_id from public.progreso
    ) activity),
    'consenting', (select count(*) from public.consentimientos),
    'initial', (select count(*) from latest where assessment_kind = 'initial'),
    'final', (select count(*) from latest where assessment_kind = 'final'),
    'paired', (select count(*) from pairs),
    'initialMean', (select round(avg(initial), 1) from pairs),
    'finalMean', (select round(avg(final), 1) from pairs),
    'change', (select round(avg(final - initial), 1) from pairs),
    'challenges', (select coalesce(jsonb_agg(to_jsonb(c) order by participants desc, category, position), '[]'::jsonb) from challenges c)
  )
  where exists (select 1 from public.administradores where user_id = auth.uid())
    and (auth.jwt()->>'is_anonymous') is distinct from 'true'
$$;

revoke all on function public.estadisticas_plataforma() from public, anon, authenticated;
grant execute on function public.estadisticas_plataforma() to authenticated;
