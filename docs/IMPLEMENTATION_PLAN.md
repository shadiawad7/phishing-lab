# Plan de implementación

## Auditoría inicial

La raíz Git es `phishing-lab` y el remoto origin corresponde a `shadiawad7/phishing-lab`. El punto de partida es Next.js 16.4.6 con App Router, React 19, TypeScript estricto, Tailwind, componentes shadcn, Lucide, Recharts y Supabase SSR. Se conservarán la navegación y la identidad visual.

| Área | Estado inicial y prioridad |
| --- | --- |
| Acceso | Registro, confirmación y sesión ya conectados a Supabase. Faltan invitado, recuperación y gestión de cuenta. |
| Evaluaciones | Ambas rutas muestran el mismo banco de cuatro preguntas. El navegador recibe las soluciones y escribe su propia puntuación. |
| Persistencia | Se usa `assessment_results` sin migraciones en la copia. El esquema remoto queda por verificar mediante un inventario de solo lectura autorizado. |
| Formación | Cuatro fichas breves sin seguimiento. Laboratorio de cuatro situaciones, todas sospechosas. |
| Panel | El progreso cuenta dos tipos de evaluación. Los estados de módulos son fijos. |
| Administración | La sesión se comprueba en la interfaz, sin una comprobación de rol en la ruta. Los gráficos contienen cifras de demostración. |
| Seguridad | La CSP está en modo informe y su directiva de conexiones no contempla Supabase. Falta cobertura de autorización en base de datos. |
| Distribución | Sin documentación de instalación, pruebas automatizadas ni plantilla de entorno. |

## Fases y comprobaciones

1. Auditar estructura, integración y rutas. Completada para el repositorio local.
2. Crear migraciones reproducibles y RLS para separar datos de participantes, claves e identidades administrativas.
3. Incorporar acceso invitado y gestionar recuperación y ciclo de vida de cuenta.
4. Vincular el panel y el itinerario a registros de progreso.
5. Crear cinco módulos completos y 30 simulaciones con feedback e inspección segura.
6. Crear dos evaluaciones de 20 ítems y verificar puntuación, bloqueo y persistencia transaccional.
7. Calcular métricas y emitir certificados tras comprobar elegibilidad.
8. Aislar organizaciones, invitaciones y administración editorial.
9. Implementar consentimiento separado, retención y exportaciones sin identificadores directos.
10. Comprobar el itinerario completo, RLS, compilación y despliegue. Documentar metodología y resultados reales.

Cada fase debe actualizar este documento y registrar pruebas realizadas y comprobaciones pendientes. El despliegue y los cambios en Supabase remoto quedan sujetos a autorización expresa.

## Seguimiento

| Fase | Entregado y trabajo pendiente |
| --- | --- |
| 2 | Migraciones, instalador y RLS comprobados en PostgreSQL local. Queda inventariar el esquema remoto real. |
| 3 | Registro existente conservado. Añadidos invitado, reinicio de contraseña y cambio de contraseña. Añadida la supresión de cuenta. Queda la verificación con Supabase Auth. |
| 4–5 | Progreso persistente, cinco módulos, treinta simulaciones, QR interno y fuentes del curso. Falta validar en navegador y revisar el material con el equipo académico. |
| 6 | Dos evaluaciones de veinte preguntas, persistencia transaccional, bloqueo, tiempos y feedback final. |
| 7 | Resultados por categoría, falsos positivos y negativos y certificado PDF. Quedan gráficos históricos y parametrización del umbral. |
| 8 | Grupos, invitaciones, aislamiento y estadísticas agregadas. Incluye exportación agregada por entidad. Incluye ciclo editorial de lecciones complementarias. Queda la edición administrativa del temario base, evaluaciones y simulaciones. |
| 9 | Elección voluntaria y CSV agregado por versiones con supresión de grupos pequeños. Quedan retención configurable y análisis detallado. |
| 10 | Pruebas SQL y documentación de puesta en marcha. Quedan comprobaciones de navegador con Supabase Auth, auditoría de seguridad y piloto académico. |
