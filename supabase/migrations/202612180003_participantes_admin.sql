-- A single platform administrator. Organization managers remain separate.
create unique index administradores_unico on public.administradores ((true));

create function public.participantes_admin(p_offset integer default 0)
returns table (
  id uuid, email text, alta timestamptz, modulos bigint, retos bigint,
  aciertos bigint, inicial numeric, final numeric
)
language sql stable security definer set search_path = ''
as $$
  with page as (
    select u.id, p.email, u.created_at
    from auth.users u
    left join public.usuarios p on p.id = u.id
    where exists (select 1 from public.administradores a where a.user_id = auth.uid())
      and (auth.jwt()->>'is_anonymous') is distinct from 'true'
    order by u.created_at desc, u.id
    limit 51 offset greatest(coalesce(p_offset, 0), 0)
  )
  select u.id, u.email, u.created_at,
    (select count(*) from public.progreso p where p.user_id = u.id),
    (select count(*) from public.simulaciones s where s.user_id = u.id),
    (select count(*) from public.simulaciones s where s.user_id = u.id and s.correct),
    (select round(100.0 * a.score / a.total_questions, 1) from public.intentos a
      where a.user_id = u.id and a.assessment_kind = 'initial' order by a.completed_at desc, a.version desc limit 1),
    (select round(100.0 * a.score / a.total_questions, 1) from public.intentos a
      where a.user_id = u.id and a.assessment_kind = 'final' order by a.completed_at desc, a.version desc limit 1)
  from page u order by u.created_at desc, u.id
$$;

revoke all on function public.participantes_admin(integer) from public, anon, authenticated;
grant execute on function public.participantes_admin(integer) to authenticated;
