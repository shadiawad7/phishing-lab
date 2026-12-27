begin;
insert into auth.users (id) values
  ('40000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000002');
insert into public.administradores (user_id)
values ('40000000-0000-4000-8000-000000000001');

set local role authenticated;
select set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000001', true);

do $$
declare lesson uuid;
begin
  insert into public.lecciones (module_id, title, body)
  values ('phishing', 'Práctica complementaria', 'Contenido temporal de la prueba de publicación.')
  returning id into lesson;

  perform set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000002', true);
  if exists (select 1 from public.lecciones where id = lesson) then
    raise exception 'draft visible to participant';
  end if;
  begin
    insert into public.lecciones (module_id, title, body)
    values ('phishing', 'Sin permisos', 'Contenido temporal que no debe llegar a la base.');
    raise exception 'participant inserted editorial content';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000001', true);
  update public.lecciones set state = 'published' where id = lesson;

  perform set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000002', true);
  if not exists (select 1 from public.lecciones where id = lesson) then
    raise exception 'published lesson missing';
  end if;

  perform set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000001', true);
  update public.lecciones set state = 'archived' where id = lesson;
  perform set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000002', true);
  if exists (select 1 from public.lecciones where id = lesson) then
    raise exception 'archived lesson remained visible';
  end if;
end
$$;

rollback;
