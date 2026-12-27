import Link from 'next/link'
import { AppShell } from '@/components/app-shell'
import { createClient } from '@/lib/supabase/server'

export default async function DashboardPage() {
  const supabase = await createClient()
  const [modules, progress, simulations, attempts] = await Promise.all([
    supabase.from('modulos').select('id,title').order('position'),
    supabase.from('progreso').select('module_id,completed_at'),
    supabase.from('simulaciones').select('position', { count: 'exact', head: true }),
    supabase.from('intentos').select('assessment_kind,completed_at').order('completed_at', { ascending: false }),
  ])
  const done = new Set((progress.data ?? []).map(row => row.module_id))
  const initial = attempts.data?.some(row => row.assessment_kind === 'initial')
  const final = attempts.data?.some(row => row.assessment_kind === 'final')
  const count = modules.data?.length ?? 0
  const complete = count > 0 && done.size === count
  const next = !initial ? '/evaluacion' : !complete ? '/modulos' : !final ? '/evaluacion-final' : '/resultados'
  const nextLabel = !initial ? 'Empezar evaluación inicial' : !complete ? 'Continuar la formación' : !final ? 'Empezar evaluación final' : 'Ver mis resultados'
  const percent = Math.round(((done.size + Number(Boolean(initial)) + Number(Boolean(final))) / (count + 2)) * 100)

  return <AppShell title="Inicio">
    <h1 className="text-3xl font-semibold">Tu formación</h1>
    {modules.error || progress.error || attempts.error || simulations.error
      ? <p role="alert" className="mt-4">No se pudo consultar tu progreso. Vuelve a intentarlo más tarde.</p>
      : <>
        <section className="panel mt-6 p-5">
          <h2 className="font-semibold">Progreso del itinerario</h2>
          <progress className="mt-3 w-full accent-primary" aria-label="Progreso del itinerario" value={percent} max={100} />
          <p className="mt-2 text-sm text-muted-foreground">{percent} % · {done.size} de {count} módulos</p>
          <ul className="mt-4 grid gap-2 text-sm">
            <li>Simulaciones practicadas · {simulations.count ?? 0} de 30</li>
            <li>Evaluación inicial · {initial ? 'Completada' : 'Pendiente'}</li>
            <li>Evaluación final · {final ? 'Completada' : complete ? 'Disponible' : 'Disponible al completar la formación'}</li>
          </ul>
          <Link className="btn-primary mt-5" href={next}>{nextLabel}</Link>
        </section>
        <section className="mt-6 grid gap-3 sm:grid-cols-2">
          {modules.data?.map(module => <Link className="module-card p-4" key={module.id} href={`/modulos#${module.id}`}>
            <h2 className="font-semibold">{module.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{done.has(module.id) ? 'Completado' : 'Pendiente'}</p>
          </Link>)}
        </section>
      </>}
  </AppShell>
}
