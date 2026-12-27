begin;
-- These tables use new names to preserve any existing assessment_results data.
create schema phishing_lab_private;
revoke all on schema phishing_lab_private from public, anon, authenticated;

create table public.learning_modules (
  id text primary key,
  title text not null,
  position smallint not null unique check (position > 0),
  created_at timestamptz not null default now()
);

insert into public.learning_modules (id, title, position) values
  ('phishing', 'Phishing', 1), ('smishing', 'Smishing', 2),
  ('quishing', 'Quishing', 3), ('web-phishing', 'Phishing web', 4),
  ('ingenieria-social', 'Ingeniería social', 5);

create table public.learning_module_progress (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  module_id text not null references public.learning_modules,
  completed_at timestamptz not null default now(),
  primary key (user_id, module_id)
);

create table public.learning_platform_admins (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

create table phishing_lab_private.assessment_items (
  assessment_kind text not null check (assessment_kind in ('initial', 'final')),
  version integer not null check (version > 0),
  position smallint not null check (position > 0),
  category text not null references public.learning_modules,
  prompt text not null,
  options text[] not null check (cardinality(options) >= 2),
  correct_option smallint not null check (correct_option between 1 and cardinality(options)),
  explanation text not null,
  primary key (assessment_kind, version, position)
);

create table public.learning_assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  assessment_kind text not null check (assessment_kind in ('initial', 'final')),
  version integer not null check (version > 0),
  score integer not null check (score >= 0),
  total_questions integer not null check (total_questions > 0 and score <= total_questions),
  completed_at timestamptz not null default now(),
  unique (user_id, assessment_kind, version)
);

create table public.learning_assessment_responses (
  attempt_id uuid not null references public.learning_assessment_attempts on delete cascade,
  position smallint not null check (position > 0),
  category text not null references public.learning_modules,
  selected_option smallint not null check (selected_option > 0),
  correct boolean not null,
  elapsed_ms integer not null check (elapsed_ms between 0 and 3600000),
  primary key (attempt_id, position)
);

alter table public.learning_modules enable row level security;
alter table public.learning_module_progress enable row level security;
alter table public.learning_platform_admins enable row level security;
alter table public.learning_assessment_attempts enable row level security;
alter table public.learning_assessment_responses enable row level security;
alter table phishing_lab_private.assessment_items enable row level security;

revoke all on public.learning_modules, public.learning_module_progress,
  public.learning_platform_admins, public.learning_assessment_attempts,
  public.learning_assessment_responses from public, anon, authenticated;
grant select on public.learning_modules, public.learning_module_progress,
  public.learning_platform_admins, public.learning_assessment_attempts,
  public.learning_assessment_responses to authenticated;
grant insert (module_id) on public.learning_module_progress to authenticated;

create policy learning_modules_read on public.learning_modules for select to authenticated using (true);
create policy learning_progress_read on public.learning_module_progress for select to authenticated using (user_id = (select auth.uid()));
create policy learning_progress_insert on public.learning_module_progress for insert to authenticated with check (user_id = (select auth.uid()));
create policy learning_admin_read on public.learning_platform_admins for select to authenticated using (user_id = (select auth.uid()));
create policy learning_attempt_read on public.learning_assessment_attempts for select to authenticated using (user_id = (select auth.uid()));
create policy learning_response_read on public.learning_assessment_responses for select to authenticated using (
  exists (select 1 from public.learning_assessment_attempts a
    where a.id = attempt_id and a.user_id = (select auth.uid()))
);

create function public.learning_assessment(p_kind text)
returns table (version integer, "position" smallint, category text, prompt text, options text[])
language sql stable security definer set search_path = ''
as $$
  select i.version, i.position, i.category, i.prompt, i.options
  from phishing_lab_private.assessment_items i
  where auth.uid() is not null and i.assessment_kind = p_kind
    and i.version = (select max(j.version) from phishing_lab_private.assessment_items j where j.assessment_kind = p_kind)
    and (p_kind = 'initial' or not exists (
      select 1 from public.learning_modules m where not exists (
        select 1 from public.learning_module_progress p
        where p.user_id = auth.uid() and p.module_id = m.id
      )
    ))
  order by i.position
$$;

create function public.learning_submit_assessment(
  p_kind text, p_version integer, p_options integer[], p_elapsed integer[]
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  participant uuid := auth.uid();
  attempt uuid;
  question_count integer;
  points integer;
begin
  if participant is null then raise exception 'authentication required'; end if;

  select id into attempt from public.learning_assessment_attempts
  where user_id = participant and assessment_kind = p_kind and version = p_version;
  if found then return attempt; end if;

  select count(*), count(*) filter (where p_options[i.position] = i.correct_option)
  into question_count, points
  from public.learning_assessment(p_kind) q
  join phishing_lab_private.assessment_items i
    on i.assessment_kind = p_kind and i.version = q.version and i.position = q.position
  where q.version = p_version;

  if question_count = 0 or cardinality(p_options) is distinct from question_count
    or cardinality(p_elapsed) is distinct from question_count or exists (
      select 1 from phishing_lab_private.assessment_items i
      where i.assessment_kind = p_kind and i.version = p_version and (
        p_options[i.position] is null or p_options[i.position] not between 1 and cardinality(i.options)
        or p_elapsed[i.position] is null or p_elapsed[i.position] not between 0 and 3600000
      )
    ) then raise exception 'invalid assessment submission'; end if;

  insert into public.learning_assessment_attempts (user_id, assessment_kind, version, score, total_questions)
  values (participant, p_kind, p_version, points, question_count)
  on conflict (user_id, assessment_kind, version) do nothing returning id into attempt;

  if attempt is null then
    select id into strict attempt from public.learning_assessment_attempts
    where user_id = participant and assessment_kind = p_kind and version = p_version;
    return attempt;
  end if;

  insert into public.learning_assessment_responses (attempt_id, position, category, selected_option, correct, elapsed_ms)
  select attempt, i.position, i.category, p_options[i.position],
    p_options[i.position] = i.correct_option, p_elapsed[i.position]
  from phishing_lab_private.assessment_items i
  where i.assessment_kind = p_kind and i.version = p_version;
  return attempt;
end
$$;

create function public.learning_final_feedback(p_attempt uuid)
returns table ("position" smallint, prompt text, explanation text, correct boolean)
language sql stable security definer set search_path = ''
as $$
  select i.position, i.prompt, i.explanation, r.correct
  from public.learning_assessment_attempts a
  join public.learning_assessment_responses r on r.attempt_id = a.id
  join phishing_lab_private.assessment_items i
    on i.assessment_kind = a.assessment_kind and i.version = a.version and i.position = r.position
  where a.id = p_attempt and a.user_id = auth.uid() and a.assessment_kind = 'final'
  order by i.position
$$;

revoke all on function public.learning_assessment(text),
  public.learning_submit_assessment(text, integer, integer[], integer[]),
  public.learning_final_feedback(uuid) from public, anon, authenticated;
grant execute on function public.learning_assessment(text),
  public.learning_submit_assessment(text, integer, integer[], integer[]),
  public.learning_final_feedback(uuid) to authenticated;
insert into phishing_lab_private.assessment_items
  (assessment_kind, version, position, category, prompt, options, correct_option, explanation)
values
('initial',1,1,'phishing','El nombre visible es Soporte, pero el remitente es ayuda@avisos.example.test. ¿Qué debes comprobar?',array['El remitente real y si corresponde al servicio','El color del encabezado','La hora del envío'],1,'El nombre visible es editable. Comprueba la dirección completa y valida por una vía independiente.'),
('initial',1,2,'phishing','Recibes un adjunto que no solicitaste de un proveedor habitual. ¿Qué haces?',array['Abrirlo si es pequeño','Confirmar el envío por un canal conocido','Reenviarlo a todo el equipo'],2,'Una cuenta conocida también puede estar comprometida. Verifica antes de abrir el archivo.'),
('initial',1,3,'phishing','Un correo exige tu contraseña para evitar el cierre inmediato de la cuenta. Clasifícalo.',array['Sospechoso','Legítimo'],1,'La solicitud de contraseña y la presión temporal son señales de alerta.'),
('initial',1,4,'phishing','¿Cuál es la forma más segura de comprobar un aviso inesperado sobre tu cuenta?',array['Responder al correo','Pulsar el enlace del aviso','Abrir la aplicación desde un acceso conocido'],3,'Una ruta independiente evita depender del enlace aportado en el mensaje.'),
('initial',1,5,'smishing','Un SMS pide pagar una entrega que no esperabas. Clasifícalo.',array['Legítimo','Sospechoso'],2,'El contexto inesperado y la petición de pago requieren una comprobación independiente.'),
('initial',1,6,'smishing','Un SMS nuevo aparece en el mismo hilo que otros mensajes de tu entidad. ¿Qué demuestra?',array['Que la entidad lo ha enviado','Que el móvil lo ha agrupado en el mismo hilo','Que el enlace ha sido verificado'],2,'La agrupación del dispositivo no autentica el contenido del SMS.'),
('initial',1,7,'smishing','¿Cómo confirmas un supuesto problema de facturación anunciado por SMS?',array['Consultas la app habitual','Llamas al número del mensaje','Envías tu número de tarjeta'],1,'Consulta la cuenta desde un acceso que ya conoces.'),
('initial',1,8,'smishing','La app de compras muestra el mismo estado que un SMS sin enlaces sobre un pedido que esperabas. Clasifícalo.',array['Coherente tras verificarlo','Sospechoso por contener una fecha'],1,'El contexto y la confirmación independiente respaldan el aviso.'),
('initial',1,9,'quishing','Ves una pegatina QR encima del código original de un cartel. ¿Qué haces?',array['Abres el destino antes de decidir','Confirmas el procedimiento con el establecimiento','Compartes una foto del código'],2,'Una pegatina superpuesta puede cambiar el destino previsto.'),
('initial',1,10,'quishing','La vista previa indica menu.example.test. ¿Qué parte estás observando?',array['El nombre de quien imprimió el código','El tipo de cámara','El dominio de destino'],3,'La vista previa indica el destino codificado, cuya pertenencia aún debes comprobar.'),
('initial',1,11,'quishing','Un QR de un cartel sin relación con el banco abre una solicitud de credenciales bancarias. Clasifícalo.',array['Sospechoso','Legítimo'],1,'El destino y los datos solicitados no encajan con el origen del código.'),
('initial',1,12,'quishing','¿Qué debes hacer si la vista previa de un QR oculta el dominio tras un enlace acortado?',array['Abrirlo porque el enlace es breve','Verificar el destino con el responsable por otra vía','Copiarlo a un formulario de pago'],2,'La URL acortada impide comprobar el destino desde la vista previa.'),
('initial',1,13,'web-phishing','El portal habitual es nebula.example.test. Ves nebula.seguridad.example.test. ¿Qué señal debes revisar?',array['El fondo de la página','El nombre completo del host','El idioma del botón'],2,'El host completo es distinto, aunque ambos incluyan el nombre Nébula.'),
('initial',1,14,'web-phishing','¿Qué confirma HTTPS por sí solo?',array['Una conexión cifrada con el sitio indicado','Que el negocio es legítimo','Que el formulario merece confianza'],1,'HTTPS protege el transporte hacia el destino; su uso no valida la finalidad del sitio.'),
('initial',1,15,'web-phishing','Llegas al portal de siempre desde un marcador propio y la operación coincide con lo que pediste. Clasifícalo.',array['Sospechoso por tener formulario','Coherente con la operación esperada'],2,'La ruta y el contexto respaldan la autenticidad; confirma también los detalles de la operación.'),
('initial',1,16,'web-phishing','Una página de soporte solo ofrece contacto con el número que aparece en el aviso que te trajo allí. ¿Cómo verificas?',array['Llamas a ese número','Buscas el teléfono en una fuente oficial que ya conoces','Compruebas si tiene icono de teléfono'],2,'La información de contacto de la propia página no es una comprobación independiente.'),
('initial',1,17,'ingenieria-social','Una persona que dice ser tu superior pide una transferencia inmediata y secreta. ¿Qué haces?',array['Confirmas la petición por el procedimiento habitual','Pagas antes de que venza el plazo','Envías una captura con datos bancarios'],1,'La autoridad, la urgencia y la confidencialidad buscan saltarse la verificación.'),
('initial',1,18,'ingenieria-social','Una supuesta operadora solicita tu código de un solo uso. Clasifícalo.',array['Legítimo','Sospechoso'],2,'El código es un secreto de autenticación y no debe dictarse.'),
('initial',1,19,'ingenieria-social','Un interlocutor te pide actuar antes de poder consultar con nadie. ¿Qué técnica utiliza principalmente?',array['Prueba de identidad','Presión temporal','Cifrado de datos'],2,'La presión temporal reduce el margen para contrastar la petición.'),
('initial',1,20,'ingenieria-social','Una compañera registra una petición habitual por el canal interno y acepta la doble aprobación. Clasifícala.',array['Coherente con el proceso','Sospechosa por requerir aprobación'],1,'El uso del procedimiento y la doble aprobación permiten validar la petición.'),
('final',1,1,'phishing','El nombre visible es Compras, pero la dirección indica consultas@externo.example.test. ¿Qué compruebas primero?',array['El tamaño de la firma','La identidad del remitente por la vía habitual','La presencia de un logotipo'],2,'Los nombres visibles y las firmas son fáciles de imitar. Confirma la identidad fuera del correo.'),
('final',1,2,'phishing','El contacto habitual de contabilidad envía una hoja de cálculo inesperada. ¿Cómo actúas?',array['Verificas con contabilidad el envío y su propósito','La abres si la firma es correcta','La subes a un servicio público'],1,'Reconocer al remitente no sustituye la verificación del adjunto.'),
('final',1,3,'phishing','Un correo dice que perderás acceso hoy si escribes tus credenciales en un enlace. Clasifícalo.',array['Legítimo','Sospechoso'],2,'La petición de credenciales por enlace y el plazo urgente justifican detenerse y verificar.'),
('final',1,4,'phishing','Un correo anuncia un cambio de datos de una cuenta. ¿Cómo verificas el aviso?',array['Accedes al portal desde tu marcador y revisas la cuenta','Respondes con tus datos de acceso','Entras desde el botón del correo'],1,'El marcador evita depender de un destino controlado por el remitente.'),
('final',1,5,'smishing','Un SMS anuncia una multa desconocida y exige pagar hoy por enlace. Clasifícalo.',array['Sospechoso','Legítimo'],1,'La multa inesperada y el plazo urgente son motivos para comprobarla por el canal oficial.'),
('final',1,6,'smishing','Un texto con enlace aparece bajo el mismo nombre que tu operador. ¿Qué puedes concluir?',array['El enlace ha sido comprobado','El nombre mostrado coincide','El operador necesariamente lo envió'],2,'El nombre mostrado no garantiza la autenticidad del aviso.'),
('final',1,7,'smishing','Un SMS anuncia que han bloqueado tu suscripción. ¿Cuál es la comprobación adecuada?',array['Responder con tu identificador','Pulsar el enlace de recuperación','Consultar el estado desde el área de cliente conocida'],3,'El área de cliente habitual permite contrastar el supuesto bloqueo.'),
('final',1,8,'smishing','Esperabas una recogida. Un SMS sin enlaces indica la misma franja que aparece en la app oficial. Clasifícalo.',array['Sospechoso porque incluye una hora','Coherente tras verificarlo'],2,'La aplicación confirma el contexto del aviso por una vía independiente.'),
('final',1,9,'quishing','En una mesa, un QR de pago está pegado sobre el identificador original. ¿Qué haces?',array['Compruebas el procedimiento con el personal','Realizas un pago pequeño de prueba','Compartes el código con otras mesas'],1,'La modificación física importa incluso si el cartel parece oficial.'),
('final',1,10,'quishing','Al leer un QR, la vista previa muestra reservas.example.test. ¿Qué dato es?',array['La identidad verificada del dueño','El dominio de destino','El número de reserva'],2,'El lector muestra el dominio codificado y no acredita quién lo controla.'),
('final',1,11,'quishing','Un QR de una exposición lleva a una página que pide tu clave corporativa. Clasifícalo.',array['Legítimo','Sospechoso'],2,'La clave solicitada no guarda relación con el propósito esperado.'),
('final',1,12,'quishing','Un QR para consultar horarios muestra una URL demasiado corta para reconocer el destino. ¿Qué haces?',array['Consultas los horarios en la web habitual','Abres el enlace en modo privado','Lo reenvías para ver si alguien lo conoce'],1,'La web habitual permite consultar el servicio sin navegar al destino oculto.'),
('final',1,13,'web-phishing','Usas aula.example.test y se te presenta aula-acceso.example.test. ¿Qué detalle debes verificar?',array['El icono de la pestaña','El color del botón','El nombre completo del host'],3,'El añadido cambia el host, aunque el nombre se parezca.'),
('final',1,14,'web-phishing','Una web desconocida tiene candado. ¿Qué información aporta?',array['La conexión con ese dominio usa cifrado','La entidad ha sido auditada','Cualquier pago está garantizado'],1,'El certificado no garantiza las intenciones del operador.'),
('final',1,15,'web-phishing','Abres tu portal habitual desde la aplicación oficial para consultar un trámite que acabas de iniciar. Clasifícalo.',array['Coherente con el trámite','Sospechoso por usar una página web'],1,'La ruta de acceso y la operación son coherentes con tu acción previa.'),
('final',1,16,'web-phishing','Un sitio dudoso muestra un número para recuperar la cuenta. ¿Dónde buscas el contacto?',array['En el propio aviso','En un contacto verificado previamente','En otro enlace de la misma página'],2,'Un contacto conseguido por separado permite validar el sitio sin depender de él.'),
('final',1,17,'ingenieria-social','Alguien que dice ser de dirección pide enviar datos de personal fuera del procedimiento. ¿Cómo respondes?',array['Confirmas la identidad y aplicas el procedimiento de datos','Envías solo los primeros datos','Pides una captura como prueba y después los envías'],1,'La autoridad aparente no sustituye los controles para compartir datos.'),
('final',1,18,'ingenieria-social','Una llamada de supuesto soporte te pide que dictes el código que acaba de llegar a tu móvil. Clasifícala.',array['Sospechosa','Legítima'],1,'El código puede autorizar una operación o un acceso y debe permanecer en tus manos.'),
('final',1,19,'ingenieria-social','Te dan pocos minutos para autorizar un cambio y te piden que no consultes a nadie. ¿Qué técnica destaca?',array['Doble aprobación','Verificación presencial','Presión temporal'],3,'El plazo estrecho intenta impedir que recurras a personas y canales de confianza.'),
('final',1,20,'ingenieria-social','Una solicitud ordinaria llega por el canal oficial y la persona espera la confirmación del responsable. Clasifícala.',array['Coherente con el proceso','Sospechosa por mencionar al responsable'],1,'Respetar el canal y las aprobaciones facilita una validación independiente.');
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
create table public.learning_research_consents (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  protocol_version integer not null default 1 check (protocol_version = 1),
  granted_at timestamptz not null default now()
);

alter table public.learning_research_consents enable row level security;
revoke all on public.learning_research_consents from public, anon, authenticated;
grant select, delete on public.learning_research_consents to authenticated;
grant insert (protocol_version) on public.learning_research_consents to authenticated;
create policy learning_consent_read on public.learning_research_consents for select to authenticated using (user_id = (select auth.uid()));
create policy learning_consent_grant on public.learning_research_consents for insert to authenticated with check (user_id = (select auth.uid()));
create policy learning_consent_withdraw on public.learning_research_consents for delete to authenticated using (user_id = (select auth.uid()));

create function public.learning_research_summary()
returns table (
  initial_version integer, final_version integer, paired_participants bigint,
  initial_mean numeric, final_mean numeric, change_mean numeric
)
language sql stable security definer set search_path = ''
as $$
  with scores as (
    select i.version as iv, f.version as fv, 100.0 * i.score / i.total_questions as pre,
      100.0 * f.score / f.total_questions as post
    from public.learning_research_consents c
    join public.learning_assessment_attempts i on i.user_id = c.user_id and i.assessment_kind = 'initial'
      and i.completed_at >= c.granted_at
    join public.learning_assessment_attempts f on f.user_id = c.user_id and f.assessment_kind = 'final'
      and f.completed_at >= i.completed_at
    where exists (select 1 from public.learning_platform_admins a where a.user_id = auth.uid())
  )
  select iv, fv, count(*), round(avg(pre), 1), round(avg(post), 1), round(avg(post - pre), 1)
  from scores group by iv, fv having count(*) >= 5
  order by iv, fv
$$;

create function public.learning_platform_summary()
returns table (participants bigint, organizations bigint, initial_completed bigint, final_completed bigint,
  initial_mean numeric, final_mean numeric)
language sql stable security definer set search_path = ''
as $$
  with latest as (
    select distinct on (user_id, assessment_kind) user_id, assessment_kind, score, total_questions
    from public.learning_assessment_attempts
    order by user_id, assessment_kind, completed_at desc
  )
  select count(distinct user_id), (select count(*) from public.learning_organizations),
    count(*) filter (where assessment_kind = 'initial'), count(*) filter (where assessment_kind = 'final'),
    round(avg(100.0 * score / total_questions) filter (where assessment_kind = 'initial'), 1),
    round(avg(100.0 * score / total_questions) filter (where assessment_kind = 'final'), 1)
  from latest
  having exists (select 1 from public.learning_platform_admins a where a.user_id = auth.uid())
$$;

revoke all on function public.learning_research_summary(), public.learning_platform_summary() from public, anon, authenticated;
grant execute on function public.learning_research_summary(), public.learning_platform_summary() to authenticated;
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
create function public.learning_delete_account() returns boolean
language sql security definer set search_path = ''
as $$
  with deleted as (
    delete from auth.users where id = (select auth.uid()) returning id
  )
  select exists (select 1 from deleted)
$$;

revoke all on function public.learning_delete_account() from public, anon, authenticated;
grant execute on function public.learning_delete_account() to authenticated;
create table public.learning_editorial_lessons (
  id uuid primary key default gen_random_uuid(),
  module_id text not null references public.learning_modules,
  title text not null check (char_length(btrim(title)) between 2 and 120),
  body text not null check (char_length(btrim(body)) between 10 and 8000),
  state text not null default 'draft' check (state in ('draft', 'published', 'archived')),
  updated_at timestamptz not null default now()
);

create index learning_editorial_lessons_module on public.learning_editorial_lessons(module_id, state);
alter table public.learning_editorial_lessons enable row level security;
revoke all on public.learning_editorial_lessons from public, anon, authenticated;
grant select on public.learning_editorial_lessons to authenticated;
grant insert (module_id, title, body) on public.learning_editorial_lessons to authenticated;
grant update (module_id, title, body, state, updated_at) on public.learning_editorial_lessons to authenticated;

create policy learning_editorial_read on public.learning_editorial_lessons for select to authenticated using (
  state = 'published' or exists (select 1 from public.learning_platform_admins a where a.user_id = (select auth.uid()))
);
create policy learning_editorial_insert on public.learning_editorial_lessons for insert to authenticated with check (
  state = 'draft' and exists (select 1 from public.learning_platform_admins a where a.user_id = (select auth.uid()))
);
create policy learning_editorial_update on public.learning_editorial_lessons for update to authenticated using (
  exists (select 1 from public.learning_platform_admins a where a.user_id = (select auth.uid()))
) with check (
  exists (select 1 from public.learning_platform_admins a where a.user_id = (select auth.uid()))
);
-- Preserve rows, grants, foreign keys and row-level policies.
alter table public.learning_modules rename to modulos;
alter table public.learning_module_progress rename to progreso;
alter table public.learning_platform_admins rename to administradores;
alter table public.learning_assessment_attempts rename to intentos;
alter table public.learning_assessment_responses rename to respuestas;
alter table public.learning_organizations rename to entidades;
alter table public.learning_organization_admins rename to gestores;
alter table public.learning_groups rename to grupos;
alter table public.learning_group_members rename to miembros;
alter table public.learning_certificates rename to certificados;
alter table public.learning_research_consents rename to consentimientos;
alter table public.learning_simulation_attempts rename to simulaciones;
alter table public.learning_editorial_lessons rename to lecciones;
alter table phishing_lab_private.assessment_items rename to preguntas;
alter table phishing_lab_private.group_invites rename to invitaciones;
alter table phishing_lab_private.simulation_keys rename to claves_simulacion;
alter table phishing_lab_private.assessment_classifications rename to clasificaciones;

-- SQL function bodies refer to tables by name.
create or replace function public.learning_assessment(p_kind text)
returns table (version integer, "position" smallint, category text, prompt text, options text[])
language sql stable security definer set search_path = ''
as $$
  select i.version, i.position, i.category, i.prompt, i.options
  from phishing_lab_private.preguntas i
  where auth.uid() is not null and i.assessment_kind = p_kind
    and i.version = (select max(j.version) from phishing_lab_private.preguntas j where j.assessment_kind = p_kind)
    and (p_kind = 'initial' or not exists (
      select 1 from public.modulos m where not exists (
        select 1 from public.progreso p
        where p.user_id = auth.uid() and p.module_id = m.id
      )
    ))
  order by i.position
$$;

create or replace function public.learning_submit_assessment(
  p_kind text, p_version integer, p_options integer[], p_elapsed integer[]
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  participant uuid := auth.uid();
  attempt uuid;
  question_count integer;
  points integer;
begin
  if participant is null then raise exception 'authentication required'; end if;

  select id into attempt from public.intentos
  where user_id = participant and assessment_kind = p_kind and version = p_version;
  if found then return attempt; end if;

  select count(*), count(*) filter (where p_options[i.position] = i.correct_option)
  into question_count, points
  from public.learning_assessment(p_kind) q
  join phishing_lab_private.preguntas i
    on i.assessment_kind = p_kind and i.version = q.version and i.position = q.position
  where q.version = p_version;

  if question_count = 0 or cardinality(p_options) is distinct from question_count
    or cardinality(p_elapsed) is distinct from question_count or exists (
      select 1 from phishing_lab_private.preguntas i
      where i.assessment_kind = p_kind and i.version = p_version and (
        p_options[i.position] is null or p_options[i.position] not between 1 and cardinality(i.options)
        or p_elapsed[i.position] is null or p_elapsed[i.position] not between 0 and 3600000
      )
    ) then raise exception 'invalid assessment submission'; end if;

  insert into public.intentos (user_id, assessment_kind, version, score, total_questions)
  values (participant, p_kind, p_version, points, question_count)
  on conflict (user_id, assessment_kind, version) do nothing returning id into attempt;

  if attempt is null then
    select id into strict attempt from public.intentos
    where user_id = participant and assessment_kind = p_kind and version = p_version;
    return attempt;
  end if;

  insert into public.respuestas (attempt_id, position, category, selected_option, correct, elapsed_ms)
  select attempt, i.position, i.category, p_options[i.position],
    p_options[i.position] = i.correct_option, p_elapsed[i.position]
  from phishing_lab_private.preguntas i
  where i.assessment_kind = p_kind and i.version = p_version;
  return attempt;
end
$$;

create or replace function public.learning_final_feedback(p_attempt uuid)
returns table ("position" smallint, prompt text, explanation text, correct boolean)
language sql stable security definer set search_path = ''
as $$
  select i.position, i.prompt, i.explanation, r.correct
  from public.intentos a
  join public.respuestas r on r.attempt_id = a.id
  join phishing_lab_private.preguntas i
    on i.assessment_kind = a.assessment_kind and i.version = a.version and i.position = r.position
  where a.id = p_attempt and a.user_id = auth.uid() and a.assessment_kind = 'final'
  order by i.position
$$;

create or replace function public.learning_group_invites(p_group uuid)
returns table (id uuid, expires_at timestamptz, deactivated_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select i.id, i.expires_at, i.deactivated_at
  from phishing_lab_private.invitaciones i
  join public.grupos g on g.id = i.group_id
  join public.gestores a on a.organization_id = g.organization_id
  where i.group_id = p_group and a.user_id = auth.uid()
  order by i.created_at desc
$$;

create or replace function public.learning_create_invite(p_group uuid, p_days integer) returns text
language plpgsql security definer set search_path = ''
as $$
declare code text := gen_random_uuid()::text;
begin
  if p_days is null or p_days not between 1 and 90 or not exists (
    select 1 from public.grupos g
    join public.gestores a on a.organization_id = g.organization_id
    where g.id = p_group and a.user_id = auth.uid()
  ) then raise exception 'invalid invite request'; end if;

  insert into phishing_lab_private.invitaciones (group_id, code_hash, expires_at)
  values (p_group, sha256(convert_to(code, 'UTF8')), now() + make_interval(days => p_days));
  return code;
end
$$;

create or replace function public.learning_deactivate_invite(p_invite uuid) returns boolean
language sql security definer set search_path = ''
as $$
  with changed as (
    update phishing_lab_private.invitaciones i
    set deactivated_at = coalesce(i.deactivated_at, now())
    from public.grupos g
    join public.gestores a on a.organization_id = g.organization_id
    where i.id = p_invite and i.group_id = g.id and a.user_id = auth.uid()
    returning i.id
  )
  select exists (select 1 from changed)
$$;

create or replace function public.learning_join_group(p_code text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare target uuid;
begin
  if auth.uid() is null or p_code is null or p_code !~ '^[0-9a-f-]{36}$' then return false; end if;
  select i.group_id into target from phishing_lab_private.invitaciones i
  where i.code_hash = sha256(convert_to(p_code, 'UTF8')) and i.expires_at > now() and i.deactivated_at is null
  for share;
  if not found then return false; end if;
  insert into public.miembros (group_id, user_id) values (target, auth.uid()) on conflict do nothing;
  return true;
end
$$;

create or replace function public.learning_group_summary(p_group uuid)
returns table (participants bigint, completed bigint, initial_average numeric, final_average numeric)
language sql stable security definer set search_path = ''
as $$
  select count(m.user_id), count(f.id),
    case when count(i.id) >= 5 then round(avg(100.0 * i.score / i.total_questions), 1) end,
    case when count(f.id) >= 5 then round(avg(100.0 * f.score / f.total_questions), 1) end
  from public.grupos g
  join public.gestores a on a.organization_id = g.organization_id and a.user_id = auth.uid()
  left join public.miembros m on m.group_id = g.id
  left join lateral (
    select id, score, total_questions from public.intentos
    where user_id = m.user_id and assessment_kind = 'initial' and completed_at >= m.joined_at
    order by completed_at desc limit 1
  ) i on true
  left join lateral (
    select id, score, total_questions from public.intentos
    where user_id = m.user_id and assessment_kind = 'final' and completed_at >= m.joined_at
    order by completed_at desc limit 1
  ) f on true
  where g.id = p_group
  group by g.id
$$;

create or replace function public.learning_issue_certificate(p_name text) returns uuid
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
    select 1 from public.modulos m where not exists (
      select 1 from public.progreso p where p.user_id = participant and p.module_id = m.id
    )
  ) then return null; end if;
  select id into qualifying_attempt from public.intentos
  where user_id = participant and assessment_kind = 'final' and score::numeric * 100 >= 70 * total_questions
  order by completed_at desc limit 1;
  if qualifying_attempt is null then return null; end if;
  insert into public.certificados (user_id, attempt_id, participant_name)
  values (participant, qualifying_attempt, display_name)
  on conflict (user_id) do nothing returning id into certificate;
  if certificate is null then
    select id into strict certificate from public.certificados where user_id = participant;
  end if;
  return certificate;
end
$$;

create or replace function public.learning_research_summary()
returns table (
  initial_version integer, final_version integer, paired_participants bigint,
  initial_mean numeric, final_mean numeric, change_mean numeric
)
language sql stable security definer set search_path = ''
as $$
  with scores as (
    select i.version as iv, f.version as fv, 100.0 * i.score / i.total_questions as pre,
      100.0 * f.score / f.total_questions as post
    from public.consentimientos c
    join public.intentos i on i.user_id = c.user_id and i.assessment_kind = 'initial'
      and i.completed_at >= c.granted_at
    join public.intentos f on f.user_id = c.user_id and f.assessment_kind = 'final'
      and f.completed_at >= i.completed_at
    where exists (select 1 from public.administradores a where a.user_id = auth.uid())
  )
  select iv, fv, count(*), round(avg(pre), 1), round(avg(post), 1), round(avg(post - pre), 1)
  from scores group by iv, fv having count(*) >= 5
  order by iv, fv
$$;

create or replace function public.learning_platform_summary()
returns table (participants bigint, organizations bigint, initial_completed bigint, final_completed bigint,
  initial_mean numeric, final_mean numeric)
language sql stable security definer set search_path = ''
as $$
  with latest as (
    select distinct on (user_id, assessment_kind) user_id, assessment_kind, score, total_questions
    from public.intentos
    order by user_id, assessment_kind, completed_at desc
  )
  select count(distinct user_id), (select count(*) from public.entidades),
    count(*) filter (where assessment_kind = 'initial'), count(*) filter (where assessment_kind = 'final'),
    round(avg(100.0 * score / total_questions) filter (where assessment_kind = 'initial'), 1),
    round(avg(100.0 * score / total_questions) filter (where assessment_kind = 'final'), 1)
  from latest
  having exists (select 1 from public.administradores a where a.user_id = auth.uid())
$$;

create or replace function public.learning_record_simulation(p_category text, p_position smallint, p_suspicious boolean)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare expected boolean;
begin
  if auth.uid() is null or p_suspicious is null then raise exception 'invalid simulation submission'; end if;
  select suspicious into strict expected from phishing_lab_private.claves_simulacion
  where category = p_category and position = p_position;
  insert into public.simulaciones (user_id, category, position, selected_suspicious, correct)
  values (auth.uid(), p_category, p_position, p_suspicious, p_suspicious = expected)
  on conflict (user_id, category, position) do nothing;
  return p_suspicious = expected;
end
$$;

create or replace function public.learning_classification_metrics(p_attempt uuid)
returns table (false_positive bigint, false_negative bigint, legitimate_total bigint, suspicious_total bigint)
language sql stable security definer set search_path = ''
as $$
  select count(*) filter (where not c.is_suspicious and not r.correct),
    count(*) filter (where c.is_suspicious and not r.correct),
    count(*) filter (where not c.is_suspicious),
    count(*) filter (where c.is_suspicious)
  from public.intentos a
  join public.respuestas r on r.attempt_id = a.id
  join phishing_lab_private.clasificaciones c
    on c.assessment_kind = a.assessment_kind and c.version = a.version and c.position = r.position
  where a.id = p_attempt and a.user_id = auth.uid()
  group by a.id
$$;

create table public.usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null
);

alter table public.usuarios enable row level security;
revoke all on public.usuarios from public, anon, authenticated;
grant select on public.usuarios to authenticated;
create policy usuarios_read on public.usuarios for select to authenticated
  using (id = (select auth.uid()));

create function phishing_lab_private.sync_usuario() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is null or new.is_anonymous then
    delete from public.usuarios where id = new.id;
  else
    insert into public.usuarios (id, email, created_at)
    values (new.id, new.email, new.created_at)
    on conflict (id) do update set email = excluded.email;
  end if;
  return new;
end
$$;

revoke all on function phishing_lab_private.sync_usuario() from public, anon, authenticated;

-- Prevent concurrent Auth writes between the backfill and trigger installation.
lock table auth.users in share row exclusive mode;
insert into public.usuarios (id, email, created_at)
select id, email, created_at from auth.users
where email is not null and is_anonymous is not true;

create trigger sync_usuario
after insert or update of email, is_anonymous on auth.users
for each row execute function phishing_lab_private.sync_usuario();

notify pgrst, 'reload schema';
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

commit;
