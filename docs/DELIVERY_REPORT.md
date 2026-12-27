# Entrega técnica

## Rutas y recorrido

| Ruta | Uso |
| --- | --- |
| `/` | Portada, objetivos, entidades, preguntas frecuentes y contexto del TFM. |
| `/dashboard` | Acceso y vista de progreso persistente. |
| `/evaluacion`, `/evaluacion-final` | Dos evaluaciones de veinte preguntas y puntuación transaccional. |
| `/modulos`, `/laboratorio`, `/actividad-qr` | Cinco módulos, treinta simulaciones y un destino didáctico para el QR. |
| `/resultados`, `/certificados` | Comparación, precisión por categoría, revisión final, historial anterior y emisión de PDF. |
| `/entidades` | Grupos, invitaciones, inscripción y resultados agregados. |
| `/configuracion`, `/privacidad` | Cuenta, contraseña, supresión y consentimiento. |
| `/admin`, `/admin/contenidos`, `/admin/investigacion` | Resumen global, gestión de lecciones complementarias y descarga CSV agregada. |
| `/auth/callback`, `/auth/error` | Confirmación y recuperación de cuenta. |

Los controladores de descarga del PDF y de los grupos verifican los permisos usando la sesión y las políticas de base de datos.

## Archivos

- `app/` contiene las rutas, acciones de servidor y exportaciones.
- `components/` reutiliza la navegación y el diseño de la aplicación e incorpora la evaluación, el laboratorio, el QR y los gráficos.
- `lib/` contiene el banco de práctica y tipos compartidos.
- `supabase/migrations/` contiene las nueve migraciones en orden, `supabase/install.sql` es el instalador transaccional para bases nuevas y `supabase/seed.sql` es la semilla sin datos de participantes.
- `supabase/tests/` contiene las verificaciones SQL. `tests/` contiene las verificaciones de navegador.
- `docs/` contiene la auditoría, guías, modelo de amenazas, metodología, diccionario de datos y limitaciones.

## Puesta en marcha y verificación

Usa `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en `.env.local`. Este último nombre admite una clave publicable. Consulta la guía de base de datos para instalar las tablas, la guía de administración para adjudicar roles y la guía de despliegue para Auth y Vercel. El comando de desarrollo es `pnpm dev`.

La base usa RLS para separar cuentas y entidades, funciones SQL restringidas, un esquema privado para las soluciones y transacciones para puntuación, emisión e invitaciones. Consulta `TESTING.md` para los resultados verificados y `LIMITATIONS.md` para lo que falta.

Antes de un piloto, valida las rúbricas y la equivalencia de las dos formas, aprueba el protocolo y la política de datos, prueba el recorrido con Supabase Auth y decide el método de análisis y el tratamiento del abandono. El código y la documentación no incluyen resultados de un estudio.
