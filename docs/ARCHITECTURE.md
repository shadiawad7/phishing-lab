# Arquitectura

Next.js App Router renderiza las pantallas y obtiene la sesión de Supabase mediante cookies. Las acciones de servidor validan datos y llaman a PostgREST usando la sesión de la persona. Las funciones SQL con privilegios controlados se encargan de las operaciones que modifican puntuaciones, invitaciones o certificados. Las tablas privadas contienen las claves y los hashes.

```mermaid
flowchart LR
  Browser[Navegador] --> Next[Next.js App Router]
  Next --> Auth[Supabase Auth]
  Next --> Api[PostgREST con sesión]
  Api --> Rls[Tablas con RLS]
  Api --> Rpc[Funciones autorizadas]
  Rpc --> Private[Esquema privado]
  Rpc --> Rls
```

Perfiles de acceso: participante registrado o invitado, administrador de entidad y administrador de plataforma. Los permisos del último grupo se adjudican en tablas protegidas y se comprueban antes de devolver información global.
