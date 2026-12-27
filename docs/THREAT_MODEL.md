# Modelo de amenazas

Los activos principales son las sesiones, los resultados y las claves de evaluación. Un participante puede modificar las peticiones del navegador y llamar directamente a la API de Supabase. Se aplican controles tanto en las rutas como en PostgreSQL.

| Riesgo | Control actual |
| --- | --- |
| Lectura de resultados de otra persona | RLS comprueba `auth.uid()`; las respuestas heredan el acceso del intento y el feedback vuelve a comprobarlo. |
| Modificación directa de puntuaciones | La tabla de intentos carece de permisos de escritura para participantes y la función SQL calcula la nota. |
| Escalada de privilegios | La tabla de administradores solo permite consultar la asignación propia. |
| Publicación de soluciones | Las claves residen en un esquema privado. La consulta de evaluación selecciona exclusivamente enunciado y opciones. |
| Envíos duplicados | Restricción única por participante, tipo y versión. Un reintento devuelve el identificador original. |
| Navegación inducida | El contenido ficticio se renderiza como texto y las redirecciones de Auth usan rutas fijas. |

La autoindicación de módulos completados acredita que el participante marcó la ficha. Los tiempos se informan desde el cliente y pueden modificarse. Antes de un piloto público quedan por probar los límites de Auth, revisar el CSP con el proyecto Supabase real y completar las medidas de retención y supresión.
