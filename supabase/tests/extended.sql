begin;
insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000003');
insert into public.entidades (id, name) values
  ('10000000-0000-4000-8000-000000000001', 'Entidad A'),
  ('10000000-0000-4000-8000-000000000002', 'Entidad B');
insert into public.gestores values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002');
insert into public.grupos (id, organization_id, name) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Grupo A'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'Grupo B');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);

do $$
declare
  code text;
  invite uuid;
  certificate uuid;
  correct_final integer[] := array[2,1,2,1,1,2,3,2,1,2,2,1,3,1,1,2,1,1,3,1];
begin
  if (select count(*) from public.entidades) <> 1 or
    (select count(*) from public.grupos) <> 1 or
    exists (select 1 from public.learning_group_summary('20000000-0000-4000-8000-000000000002')) then
    raise exception 'cross-organization disclosure';
  end if;
  begin
    insert into public.grupos (organization_id, name)
    values ('10000000-0000-4000-8000-000000000002', 'Unauthorized');
    raise exception 'organization insert escaped RLS';
  exception when insufficient_privilege then null;
  end;

  code := public.learning_create_invite('20000000-0000-4000-8000-000000000001', 14);
  select id into strict invite from public.learning_group_invites('20000000-0000-4000-8000-000000000001');
  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
  if public.learning_deactivate_invite(invite) then raise exception 'cross-organization modification'; end if;

  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000003', true);
  if public.learning_join_group('00000000-0000-4000-8000-000000000009') or not public.learning_join_group(code) then
    raise exception 'invitation validation failed';
  end if;
  if (select count(*) from public.grupos) <> 1 then raise exception 'joined group visibility'; end if;
  if public.learning_issue_certificate(null) is not null then raise exception 'ineligible certificate'; end if;
  if exists (select 1 from public.learning_platform_summary()) or exists (select 1 from public.learning_research_summary()) then
    raise exception 'participant can export platform data';
  end if;
  insert into public.consentimientos (protocol_version) values (1);
  insert into public.progreso (module_id) select id from public.modulos;
  if not public.learning_record_simulation('phishing', 1::smallint, true) then
    raise exception 'expected a correct simulation response';
  end if;
  if public.learning_record_simulation('phishing', 1::smallint, false) then
    raise exception 'expected an incorrect simulation response';
  end if;
  if (select count(*) from public.simulaciones) <> 1 then
    raise exception 'simulation was not persisted idempotently';
  end if;
  perform public.learning_submit_assessment('final', 1, correct_final, array_fill(200, array[20]));
  certificate := public.learning_issue_certificate('Nombre voluntario');
  if certificate is null or certificate <> public.learning_issue_certificate(null) then
    raise exception 'eligible certificate was not issued idempotently';
  end if;

  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
  if exists (select 1 from public.certificados) or exists (select 1 from public.consentimientos) or
    exists (select 1 from public.simulaciones) or
    (select participants from public.learning_group_summary('20000000-0000-4000-8000-000000000001')) <> 1 then
    raise exception 'private data leaked or aggregate incorrect';
  end if;
  if not public.learning_deactivate_invite(invite) then
    raise exception 'administrator could not deactivate invite';
  end if;
  if public.learning_join_group(code) then
    raise exception 'disabled code still usable';
  end if;
  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000003', true);
  if not public.learning_delete_account() then
    raise exception 'could not delete own account';
  end if;
  if exists (select 1 from public.certificados) or exists (select 1 from public.consentimientos) or
    exists (select 1 from public.simulaciones) then
    raise exception 'account deletion left learning records';
  end if;
end
$$;
rollback;
