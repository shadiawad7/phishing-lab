# Pruebas

## Reproducción

- Dependencias: `pnpm install --frozen-lockfile`.
- Tipos y lint: `pnpm typecheck` y `pnpm lint`.
- Compilación: `pnpm build`.
- Navegador: `pnpm exec playwright install chromium` y `pnpm test:e2e` después del build. Se prueba la navegación pública en escritorio y móvil. Para el itinerario invitado, usa exclusivamente una instancia Supabase de pruebas con migraciones y acceso anónimo activado, recompila con su configuración y ejecuta `PHISHING_LAB_E2E=1 pnpm test:e2e`. La prueba crea sesiones y resultados.
- SQL: instala `supabase/install.sql` en la base de pruebas y ejecuta cada archivo de `supabase/tests/` con `psql "${TEST_DATABASE_URL}" -v ON_ERROR_STOP=1 -f archivo.sql`. Las verificaciones revierten los datos que crean.

## Resultados

La instalación transaccional y la doble ejecución de la semilla pasaron en PostgreSQL 14 local. Se usó un esquema de prueba mínimo para reproducir los roles de API, la relación con `auth.users` y la identidad de sesión.

| Suite | Cobertura verificada |
| --- | --- |
| `learning.sql` | Diagnóstico, bloqueo de evaluación final, entrada inválida, puntuación, persistencia, reintentos, feedback y aislamiento entre participantes. |
| `extended.sql` | Entidades, invitaciones, simulaciones, permisos, elegibilidad del certificado y eliminación de datos. |
| `research.sql` | Inclusión por consentimiento, cálculo pareado, retirada y supresión de grupos pequeños. |
| `editorial.sql` | Permisos de escritura, visibilidad de borradores y publicación y archivo de lecciones. |

El análisis de dependencias de producción pasó tras retirar la CLI de shadcn, que solo aportaba utilidades CSS sin uso en la aplicación. Se conservaron los componentes shadcn generados en el repositorio. La verificación con Supabase Auth real queda pendiente de una instancia de pruebas preparada.

Pasaron lint y la compilación de producción con Turbopack, incluida la comprobación de TypeScript. Playwright pasó las dos pruebas de navegación pública, una en escritorio y otra en móvil. Las dos ejecuciones del itinerario invitado quedaron omitidas porque requieren Supabase Auth de pruebas configurado.
