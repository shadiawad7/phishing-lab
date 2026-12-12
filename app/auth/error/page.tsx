import Link from 'next/link'

export default function AuthErrorPage() {
  return <main className="grid min-h-screen place-items-center bg-background px-4 py-10 text-foreground"><section className="panel w-full max-w-md p-6 text-center sm:p-8"><p className="eyebrow">Phishing Lab</p><h1 className="mt-3 text-2xl font-semibold">No se pudo confirmar el acceso</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">El enlace puede haber caducado o ya no ser válido. Vuelve a la aplicación e inténtalo de nuevo.</p><Link href="/dashboard" className="btn-primary mt-6 inline-flex">Volver al inicio</Link></section></main>
}
