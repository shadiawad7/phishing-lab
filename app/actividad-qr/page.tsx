import Link from 'next/link'
import { notFound } from 'next/navigation'
import { QrDestinationPreview, QrScenarioContext } from '@/components/qr-destination-preview'

export default async function QrExercisePage({ searchParams }: { searchParams: Promise<{ caso?: string }> }) {
  const { caso } = await searchParams
  if (caso !== undefined) {
    if (!/^[1-6]$/.test(caso)) notFound()
    const index = Number(caso) - 1
    return <main className="mx-auto grid max-w-xl gap-4 px-5 py-10">
      <h1 className="text-2xl font-semibold">Inspecciona la página del QR</h1>
      <QrScenarioContext step={index} />
      <QrDestinationPreview step={index} />
      <Link className="btn-primary w-fit" href={`/modulos/quishing?caso=${caso}`}>Responder este reto</Link>
    </main>
  }

  return <main className="mx-auto max-w-xl px-5 py-12">
    <h1 className="text-3xl font-semibold">Destino del QR educativo</h1>
    <p className="mt-4 leading-7 text-muted-foreground">Has llegado a una actividad de Phishing Lab. Comprueba en la barra del navegador el dominio y compáralo con la dirección que mostraba el módulo.</p>
    <p className="mt-3 leading-7 text-muted-foreground">Antes de abrir un QR que encuentres fuera del curso, comprueba el origen del código y si el dominio encaja con la entidad que lo publica.</p>
    <Link className="btn-primary mt-6" href="/modulos#quishing">Volver a Quishing</Link>
  </main>
}
