# Seguridad de la aplicación

Consulta el modelo de amenazas para los límites de confianza. Mantén las claves privadas fuera del entorno del navegador. Se recomienda probar las funciones de autenticación con los orígenes reales y examinar los informes CSP antes de habilitar una política estricta. Verifica los límites de la API de Auth antes de aceptar registros públicos.

La aplicación usa una clave publicable, aplica RLS y autoriza transacciones sensibles en PostgreSQL. Los permisos de ejecución se conceden explícitamente. Las funciones con privilegios elevados usan un `search_path` vacío y referencias cualificadas a las tablas.
