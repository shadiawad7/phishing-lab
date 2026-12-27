# Base de datos

Para un proyecto Supabase nuevo, ejecuta `supabase/install.sql` una sola vez en SQL Editor, o aplica por orden las migraciones de `supabase/migrations/`. `supabase/seed.sql` se puede ejecutar repetidamente y no crea usuarios. Las migraciones ya incluyen el material de evaluación.

Para un proyecto existente, inventaría primero las tablas, las funciones, las políticas y los permisos. Comprueba que los nombres `learning_*` y el esquema `phishing_lab_private` están libres. Conserva `assessment_results` si existe. El historial anterior se presenta por separado ya que la aplicación antigua enviaba puntuaciones calculadas en el navegador.

- `modulos` define los cinco módulos requeridos.
- `progreso` vincula un usuario de Auth a un módulo, con fecha de finalización.
- `administradores` autoriza la ruta de administración. La asignación requiere privilegios en base de datos.
- `intentos` guarda una entrega por participante, tipo y versión.
- `respuestas` guarda sus respuestas, tiempos en milisegundos y aciertos.
- `phishing_lab_private.preguntas` guarda las preguntas, opciones, claves y explicaciones versionadas. Al editar el material crea una versión nueva manteniendo las filas históricas.

Las funciones de lectura de evaluación y de puntuación requieren una sesión. El cliente recibe el enunciado y las opciones. PostgreSQL valida los índices, comprueba los módulos requeridos y crea el intento y sus respuestas en una transacción.

```mermaid
erDiagram
  AUTH_USERS ||--o{ LEARNING_MODULE_PROGRESS : completa
  LEARNING_MODULES ||--o{ LEARNING_MODULE_PROGRESS : registra
  AUTH_USERS ||--o{ LEARNING_ASSESSMENT_ATTEMPTS : realiza
  LEARNING_ASSESSMENT_ATTEMPTS ||--|{ LEARNING_ASSESSMENT_RESPONSES : contiene
  LEARNING_MODULES ||--o{ LEARNING_ASSESSMENT_RESPONSES : clasifica
  AUTH_USERS ||--o| LEARNING_PLATFORM_ADMINS : autoriza
```

## Entidades, certificados e investigación

- `entidades` tiene varios `grupos` y asignaciones en `gestores`. `miembros` relaciona grupos con cuentas Auth. `phishing_lab_private.invitaciones` contiene los hashes y caducidades.
- `certificados` conserva el identificador de emisión, su evaluación final y el nombre opcional.
- `consentimientos` registra el consentimiento vigente. La retirada elimina la fila para que no se incluya en exportaciones futuras.
- `simulaciones` conserva la primera respuesta de cada participante por categoría y posición. El material se renderiza desde el repositorio. La clave de clasificación vive en `phishing_lab_private.claves_simulacion`.
- `phishing_lab_private.clasificaciones` marca las preguntas binarias válidas para contar falsos positivos y negativos sin mezclar preguntas de opción múltiple.

- `lecciones` guarda lecciones complementarias en borrador, publicadas o archivadas. Solo los administradores de plataforma pueden escribir o consultar contenido sin publicar.

## Actualizar una instalación existente

Si ya ejecutaste el instalador anterior, ejecuta únicamente `supabase/migrations/202612180001_nombres_y_usuarios.sql` en SQL Editor y reinicia la aplicación con el código actualizado. La migración renombra las tablas conservando sus filas y relaciones. En una base nueva, el instalador completo ya incluye el cambio.

`public.usuarios` muestra el UUID, correo y fecha de alta de las cuentas con correo. La migración incorpora las cuentas existentes y sincroniza las altas, cambios de correo y bajas con Supabase Auth. Cada participante puede consultar únicamente su propia fila desde la aplicación. El registro, las contraseñas y el inicio de sesión siguen gestionados por Supabase Auth.
