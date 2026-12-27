# Phishing Lab

Prototipo de TFM para practicar la detección de fraude digital mediante situaciones ficticias, formación guiada y evaluaciones antes y después del curso.

## Inicio local

1. Instala Node.js 22 y la versión de pnpm indicada en `package.json`.
2. Ejecuta `pnpm install --frozen-lockfile`.
3. Copia `.env.example` a `.env.local` y rellena la URL y la clave pública de Supabase. Usa una clave publicable o la clave heredada `anon`.
4. Configura la base de datos y la autenticación siguiendo la guía.
5. Arranca `pnpm dev` y abre `http://localhost:3000`.

[Configuración de base de datos](docs/DATABASE.md) · [Despliegue](docs/DEPLOYMENT.md) · [Estado y alcance](docs/IMPLEMENTATION_PLAN.md)

La decisión de licencia está pendiente de aprobación. Se propone MIT para el código, con revisión individual de las fuentes y materiales educativos antes de distribuirlos.
