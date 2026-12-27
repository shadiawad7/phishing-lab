# Despliegue

1. Crea un entorno Supabase y aplica la instalación de base de datos. Activa los proveedores de correo y acceso anónimo que requiera el itinerario.
2. En la configuración de URL de Auth, registra el origen de producción y las rutas `/auth/callback` y `/auth/callback?flujo=recuperacion` para cada entorno autorizado. Incluye las de `http://localhost:3000` si vas a probar en local.
3. En Vercel, selecciona el preset de Next.js y configura `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` para cada entorno.
4. Ejecuta `pnpm install --frozen-lockfile`, `pnpm exec tsc --noEmit` y `pnpm build` antes de publicar.
5. Tras desplegar en un entorno de prueba, verifica registro y confirmación, invitado, recuperación, los cinco módulos, ambas evaluaciones, resultados, feedback final y denegación de acceso a administración a un participante.

Antes de abrir el acceso público, comprueba los límites de Supabase Auth y configura protección frente a abuso en registros anónimos. Revisa la política de privacidad y los controles pendientes en el plan.
