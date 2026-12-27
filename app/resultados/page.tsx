import Link from 'next/link'
import { LearningResultsChart } from '@/components/learning-results-chart'
import { SimulationResults } from './simulation-results'
import { AppShell } from '@/components/app-shell'
import { createClient } from '@/lib/supabase/server'

type Attempt = { id: string; assessment_kind: 'initial' | 'final'; score: number; total_questions: number; completed_at: string }

function percentage(score: number, total: number) {
  return total > 0 ? Math.round(1000 * score / total) / 10 : null
}

export default async function ResultsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const [results, modules, responses, simulations] = await Promise.all([
    supabase.from('intentos').select('id,assessment_kind,score,total_questions,completed_at').order('completed_at', { ascending: false }),
    supabase.from('modulos').select('id,title').order('position'),
    supabase.from('respuestas').select('attempt_id,category,correct,elapsed_ms'),
    supabase.from('simulaciones').select('category,position,correct,completed_at').order('completed_at', { ascending: false }),
  ])
  const attempts = (results.data ?? []) as Attempt[]
  const initial = attempts.find(attempt => attempt.assessment_kind === 'initial')
  const final = attempts.find(attempt => attempt.assessment_kind === 'final')
  const initialPercent = initial ? percentage(initial.score, initial.total_questions) : null
  const finalPercent = final ? percentage(final.score, final.total_questions) : null
  const difference = initialPercent !== null && finalPercent !== null ? Math.round((finalPercent - initialPercent) * 10) / 10 : null
  const byCategory = (modules.data ?? []).map(module => {
    function precision(attempt: Attempt | undefined) {
      const rows = (responses.data ?? []).filter(row => row.attempt_id === attempt?.id && row.category === module.id)
      return percentage(rows.filter(row => row.correct).length, rows.length)
    }
    return { category: module.title, initial: precision(initial), final: precision(final) }
  })
  const classification = await Promise.all([initial, final].map(async attempt => {
    if (!attempt) return null
    const { data } = await supabase.rpc('learning_classification_metrics', { p_attempt: attempt.id }).maybeSingle()
    return data as { false_positive: number; false_negative: number; legitimate_total: number; suspicious_total: number } | null
  }))
  const weakest = [...byCategory].filter(item => item.final !== null).sort((a, b) => (a.final ?? 0) - (b.final ?? 0))[0]
  const feedback = final ? await supabase.rpc('learning_final_feedback', { p_attempt: final.id }) : null
  const legacy = user ? await supabase.from('assessment_results')
    .select('assessment_type,score,total_questions,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50) : null

  return <AppShell active="/resultados" title="Mis resultados">
    <h1 className="text-3xl font-semibold">Mis resultados</h1>
    <SimulationResults rows={simulations.data ?? []} modules={modules.data ?? []} unavailable={Boolean(simulations.error || modules.error)} />

    <p className="mt-2 text-sm text-muted-foreground">Consulta las evaluaciones guardadas en tu sesión.</p>
    {(results.error || modules.error || responses.error || feedback?.error) && <p role="alert" className="mt-4">No se pudieron cargar todos los datos.</p>}
    <div className="mt-6 grid gap-4 sm:grid-cols-3">
      {[
        { label: 'Evaluación inicial', value: initialPercent, unit: '%' },
        { label: 'Evaluación final', value: finalPercent, unit: '%' },
        { label: 'Cambio entre evaluaciones', value: difference, unit: 'puntos porcentuales' },
      ].map(({ label, value, unit }) => <section key={label} className="panel p-5">
        <h2 className="text-sm font-semibold">{label}</h2>
        <p className="mt-3 text-xl">{value === null ? 'Pendiente' : `${value.toLocaleString('es-ES')} ${unit}`}</p>
      </section>)}
    </div>
    {!results.error && !attempts.length && <Link className="btn-primary mt-6" href="/evaluacion">Empezar evaluación inicial</Link>}
    {(initial || final) && <section className="panel mt-6 overflow-x-auto p-5">
      <h2 className="font-semibold">Precisión por categoría</h2>
      <table className="mt-3 w-full text-left text-sm">
        <thead><tr><th scope="col">Categoría</th><th scope="col">Inicial</th><th scope="col">Final</th></tr></thead>
        <tbody>
          {byCategory.map(row => <tr key={row.category} className="border-t border-border">
            <th className="py-2 pr-4" scope="row">{row.category}</th>
            <td>{row.initial === null ? '—' : `${row.initial} %`}</td>
            <td>{row.final === null ? '—' : `${row.final} %`}</td>
          </tr>)}
        </tbody>
      </table>
      <LearningResultsChart data={byCategory} />
      {weakest && (weakest.final ?? 100) < 100 && <p className="mt-4 text-sm">
        Repasa {weakest.category}, tu categoría con menor precisión en la evaluación final. <Link className="text-primary underline" href="/modulos">Volver a la formación</Link>
      </p>}
      <ul className="mt-4 grid gap-2 text-sm text-muted-foreground">
        {classification.map((metrics, index) => metrics && <li key={index}>
          {index === 0 ? 'Inicial' : 'Final'} · Falsos positivos: {metrics.false_positive}/{metrics.legitimate_total} · Falsos negativos: {metrics.false_negative}/{metrics.suspicious_total}
        </li>)}
        {[initial, final].map(attempt => {
          if (!attempt) return null
          const rows = (responses.data ?? []).filter(row => row.attempt_id === attempt.id)
          return rows.length > 0 && <li key={attempt.id}>
            Tiempo medio por pregunta ({attempt.assessment_kind === 'initial' ? 'inicial' : 'final'}) · {(rows.reduce((total, row) => total + row.elapsed_ms, 0) / rows.length / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} s
          </li>
        })}
      </ul>
    </section>}
    {feedback?.data?.length > 0 && <section className="panel mt-6 p-5">
      <h2 className="font-semibold">Revisión de la evaluación final</h2>
      <ul className="mt-4 grid gap-4">
        {(feedback?.data as { position: number; prompt: string; explanation: string; correct: boolean }[]).map(item =>
          <li key={item.position} className="border-t border-border pt-3">
            <h3 className="text-sm font-semibold">{item.position}. {item.prompt}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{item.correct ? 'Respuesta correcta.' : 'Respuesta incorrecta.'} {item.explanation}</p>
          </li>)}
      </ul>
    </section>}
    {Boolean(legacy?.data?.length) && <section className="panel mt-6 p-5">
      <h2 className="font-semibold">Historial de la versión anterior</h2>
      <ul className="mt-3 grid gap-2 text-sm">
        {legacy?.data?.map((row, index) => <li key={index}>
          {row.assessment_type === 'initial' ? 'Evaluación inicial' : 'Evaluación final'} · {row.score}/{row.total_questions} · {new Date(row.created_at).toLocaleDateString('es-ES')}
        </li>)}
      </ul>
    </section>}
  </AppShell>
}
