begin;
insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);

do $$
declare
  attempt uuid;
  final_attempt uuid;
begin
  if (select count(*) from public.learning_assessment('initial')) <> 20 then
    raise exception 'expected 20 diagnostic questions';
  end if;
  if exists (select 1 from public.learning_assessment('final')) then
    raise exception 'final assessment should be locked';
  end if;
  if has_schema_privilege(current_user, 'phishing_lab_private', 'USAGE') then
    raise exception 'participants can access the answer key schema';
  end if;
  if has_table_privilege(current_user, 'public.administradores', 'INSERT') or
    has_table_privilege(current_user, 'public.intentos', 'UPDATE') then
    raise exception 'participants can modify roles or scores';
  end if;

  begin
    perform public.learning_submit_assessment('initial', 1, array_fill(0, array[20]), array_fill(200, array[20]));
    raise exception 'invalid answer accepted';
  exception when raise_exception then
    if sqlerrm <> 'invalid assessment submission' then raise; end if;
  end;

  attempt := public.learning_submit_assessment('initial', 1, array_fill(1, array[20]), array_fill(200, array[20]));
  if (select score from public.intentos where id = attempt) is distinct from 8 then
    raise exception 'unexpected score';
  end if;
  if (select count(*) from public.respuestas where attempt_id = attempt) <> 20 then
    raise exception 'expected 20 persisted responses';
  end if;
  if attempt <> public.learning_submit_assessment('initial', 1, array_fill(2, array[20]), array_fill(200, array[20])) then
    raise exception 'retry returned a different attempt';
  end if;
  if exists (select 1 from public.learning_final_feedback(attempt)) then
    raise exception 'diagnostic feedback was disclosed';
  end if;

  insert into public.progreso (module_id) select id from public.modulos;
  if (select count(*) from public.learning_assessment('final')) <> 20 then
    raise exception 'final assessment should be unlocked';
  end if;
  final_attempt := public.learning_submit_assessment('final', 1, array_fill(1, array[20]), array_fill(200, array[20]));
  if (select count(*) from public.learning_final_feedback(final_attempt)) <> 20 then
    raise exception 'missing final feedback';
  end if;

  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
  if exists (select 1 from public.intentos) or
     exists (select 1 from public.respuestas) or
     exists (select 1 from public.progreso) or
     exists (select 1 from public.learning_final_feedback(final_attempt)) then
    raise exception 'cross-participant disclosure';
  end if;
end
$$;

rollback;
