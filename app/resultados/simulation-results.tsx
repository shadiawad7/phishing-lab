import Link from 'next/link'
import { scenarios, type Category } from '@/lib/scenarios'

type Result = { category: string; position: number; correct: boolean; completed_at: string }
type Module = { id: string; title: string }

const format = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 })

function AccuracyRing({ correct, answered }: { correct: number; answered: number }) {
  const ratio = answered ? 100 * correct / answered : 0

  return <div
    className="grid size-24 shrink-0 place-items-center rounded-full p-2"
    style={{ background: `conic-gradient(var(--primary) ${ratio}%, var(--border) 0)` }}
    role="img"
    aria-label={answered ? `${format.format(ratio)} % de aciertos` : 'Sin retos completados'}
  >
    <div aria-hidden="true" className="grid size-full place-items-center rounded-full bg-card text-xl font-semibold">
      {answered ? `${format.format(ratio)} %` : '—'}
    </div>
  </div>
}

export function SimulationResults({ rows, modules, unavailable }: { rows: Result[]; modules: Module[]; unavailable: boolean }) {
  const groups = modules.map(module => {
    const attempts = rows.filter(row => row.category === module.id)
    const correct = attempts.filter(row => row.correct).length
    return { ...module, attempts, correct, accuracy: attempts.length ? correct / attempts.length : null }
  })
  const completed = groups.filter(group => group.accuracy !== null)
  const rates = completed.map(group => group.accuracy ?? 0)
  const best = completed.filter(group => group.accuracy === Math.max(...rates))
  const worst = completed.filter(group => group.accuracy === Math.min(...rates))
  const correct = rows.filter(row => row.correct).length

  return <section id="retos" className="mt-6 scroll-mt-24">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-semibold">Mis retos por módulo</h2>
      <Link href="/modulos" className="btn-quiet">Ver módulos</Link>
    </div>
    {unavailable ? <p className="mt-3" role="alert">No se pudieron cargar tus resultados por módulo.</p> : <>
      <div className="panel mt-4 flex flex-wrap items-center gap-5 p-5">
        <AccuracyRing correct={correct} answered={rows.length} />
        <div>
          <h3 className="font-semibold">Acierto global en los retos</h3>
          <p className="mt-1 text-sm text-muted-foreground">{rows.length} completados · {correct} aciertos · {rows.length - correct} fallos</p>
          <p className="mt-1 text-sm text-muted-foreground">Se cuenta la primera respuesta guardada de cada reto.</p>
        </div>
        {completed.length > 1 && <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {best[0].accuracy === worst[0].accuracy ? <div>
            <dt className="font-semibold">Empate en porcentaje de acierto</dt>
            <dd>{best.map(group => group.title).join(', ')}</dd>
          </div> : <>
            <div><dt className="font-semibold">Mejor módulo</dt><dd>{best.map(group => group.title).join(', ')} · {format.format((best[0].accuracy ?? 0) * 100)} %</dd></div>
            <div><dt className="font-semibold">Módulo con menor acierto</dt><dd>{worst.map(group => group.title).join(', ')} · {format.format((worst[0].accuracy ?? 0) * 100)} %</dd></div>
          </>}
        </dl>}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {groups.map(group => <section key={group.id} className="panel p-4">
          <div className="flex flex-wrap items-center gap-4">
            <AccuracyRing correct={group.correct} answered={group.attempts.length} />
            <div>
              <h3 className="font-semibold">{group.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {group.attempts.length ? `${group.attempts.length} completados · ${group.correct} aciertos · ${group.attempts.length - group.correct} fallos` : 'Sin retos completados'}
              </p>
            </div>
          </div>
          {group.attempts.length > 0 && <details className="mt-4 border-t border-border pt-3">
            <summary className="cursor-pointer text-sm font-medium">Ver retos de {group.title}</summary>
            <ul className="mt-2 divide-y divide-border">
              {group.attempts.map(row => <li key={row.position} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                <span>{scenarios[group.id as Category]?.[row.position - 1]?.title ?? `Reto ${row.position}`}</span>
                <span>{row.correct ? 'Acierto' : 'Fallo'} · {new Date(row.completed_at).toLocaleDateString('es-ES')}</span>
              </li>)}
            </ul>
          </details>}
        </section>)}
      </div>
    </>}
  </section>
}
