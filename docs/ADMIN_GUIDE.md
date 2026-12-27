# Acceso de administración

Crea una cuenta normal y confirma el correo. Localiza su UUID en Supabase Auth y asigna acceso desde SQL Editor con una cuenta autorizada.

```sql
insert into public.administradores (user_id)
values ('UUID-DE-LA-CUENTA');
```

La ruta `/admin` comprueba la sesión y la asignación en el servidor. La interfaz muestra indicadores globales y permite gestionar lecciones complementarias. Desde Gestionar lecciones puedes preparar un borrador, publicar, retirar y archivar.

## Entidades

Crea la entidad y designa a la persona administradora desde SQL Editor.

```sql
with organization as (
  insert into public.entidades (name)
  values ('Nombre de la entidad')
  returning id
)
insert into public.gestores (organization_id, user_id)
select id, 'UUID-DE-LA-CUENTA'::uuid from organization;
```

En Entidades, la cuenta asignada puede crear grupos, generar invitaciones de 1 a 90 días, desactivarlas y ver los datos agregados. El código se muestra al generarlo y se guarda como hash. Las medias se muestran a partir de cinco resultados de cada tipo. Se tienen en cuenta las evaluaciones realizadas a partir de la fecha de incorporación al grupo.

La ruta de administración de plataforma permite consultar el resumen global y descargar el CSV agregado. Los permisos de administración de una entidad no dan acceso al CSV de investigación.

Los responsables de grupo pueden descargar el resumen agregado de su grupo. Los resultados individuales se conservan dentro del área de cada participante.

## Cuenta única de plataforma

Aplica la migración `202612180003_participantes_admin.sql`. Si ya tienes un administrador, puedes usar su cuenta. Si aún no tienes ninguno, en Supabase abre **Authentication → Users**, crea una cuenta con un correo tuyo y elige una contraseña única. Copia el UUID de esa cuenta y ejecuta el alta en la tabla de administradores que se muestra al principio de esta guía. Con los nombres actuales, la tabla es `public.administradores`.

Inicia sesión en `/dashboard` con esa cuenta y abre `/admin`. **Ver participantes** muestra el correo de las cuentas registradas, el progreso, los aciertos y las notas. Las sesiones de invitado se identifican con un fragmento de su UUID. Si la base ya tiene varias cuentas de administración de plataforma, decide qué cuenta mantendrá ese rol antes de aplicar el índice único.
