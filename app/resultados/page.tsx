import Link from 'next/link'
import { ArrowRight, Award, CalendarDays, CircleHelp } from 'lucide-react'
import { AppShell } from '@/components/app-shell'
import { createClient } from '@/lib/supabase/server'

type AssessmentResult = {
  id: string
  assessment_type: 'initial' | 'final'
  score: number
  total_questions: number
  duration_seconds: number
  created_at: string
}

function percentage(result?: AssessmentResult) {
  return result ? Math.round((result.score / result.total_questions) * 100) : null
}

export default async function ResultsPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('assessment_results')
    .select('id, assessment_type, score, total_questions, duration_seconds, created_at')
    .order('created_at', { ascending: false })

  const results = (data ?? []) as AssessmentResult[]
  const initial = results.find((result) => result.assessment_type === 'initial')
  const final = results.find((result) => result.assessment_type === 'final')
  const initialPercent = percentage(initial)
  const finalPercent = percentage(final)
  const improvement = initialPercent !== null && finalPercent !== null ? finalPercent - initialPercent : null

  return <AppShell active="/resultados" title="Mis resultados"><div className="max-w-3xl"><p className="eyebrow mb-3">Resumen de aprendizaje</p><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Mis resultados</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Tus evaluaciones se consultan desde tu cuenta y están protegidas para que solo tú puedas verlas.</p></div>{error && <p role="status" className="mt-5 rounded-xl border border-border bg-card p-4 text-sm leading-6 text-muted-foreground">No se pudieron cargar tus resultados ahora. Vuelve a intentarlo más tarde.</p>}<div className="mt-6 grid gap-4 md:grid-cols-3"><article className="panel p-5"><p className="text-sm text-muted-foreground">Evaluación inicial</p><p className="mt-3 text-3xl font-semibold">{initialPercent === null ? '—' : <>{initialPercent}<span className="text-lg text-muted-foreground"> %</span></>}</p><p className="mt-2 text-xs text-muted-foreground">{initial ? `${initial.score} de ${initial.total_questions} respuestas correctas` : 'Todavía sin completar'}</p></article><article className="panel p-5"><p className="text-sm text-muted-foreground">Evaluación final</p><p className="mt-3 text-3xl font-semibold">{finalPercent === null ? '—' : <>{finalPercent}<span className="text-lg text-muted-foreground"> %</span></>}</p><p className="mt-2 text-xs text-muted-foreground">{final ? `${final.score} de ${final.total_questions} respuestas correctas` : 'Todavía sin completar'}</p></article><article className="panel p-5"><p className="text-sm text-muted-foreground">Cambio entre evaluaciones</p><p className="mt-3 text-3xl font-semibold text-primary">{improvement === null ? '—' : `${improvement > 0 ? '+' : ''}${improvement}`}<span className="text-lg">{improvement === null ? '' : ' pts'}</span></p><p className="mt-2 text-xs text-muted-foreground">Disponible al completar ambas</p></article></div><section className="panel mt-4 p-5 sm:p-6"><div className="flex items-start gap-3"><span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary"><Award size={19} /></span><div><h2 className="font-semibold">Historial de evaluaciones</h2><p className="mt-1 text-sm text-muted-foreground">Los intentos se guardan en tu cuenta privada.</p></div></div>{results.length === 0 && !error ? <div className="mt-6 rounded-xl border border-border bg-background p-5"><p className="text-sm font-medium">Aún no hay resultados guardados</p><p className="mt-2 text-sm leading-6 text-muted-foreground">Completa una evaluación para empezar a seguir tu progreso.</p><Link href="/evaluacion" className="btn-primary mt-4 inline-flex">Empezar evaluación <ArrowRight size={15} /></Link></div> : <ul className="mt-5 flex flex-col divide-y divide-border">{results.map((result) => <li key={result.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="text-sm font-medium">{result.assessment_type === 'initial' ? 'Evaluación inicial' : 'Evaluación final'}</p><p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays size={13} />{new Date(result.created_at).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' })}</p></div><div className="text-right"><p className="font-mono text-sm font-semibold">{percentage(result)}%</p><p className="text-xs text-muted-foreground">{result.score}/{result.total_questions} · {result.duration_seconds} s</p></div></li>)}</ul>}</section><div className="mt-5 flex items-start gap-3 text-sm leading-6 text-muted-foreground"><CircleHelp size={17} className="mt-0.5 shrink-0 text-primary" /><p>Los datos solo reflejan evaluaciones realizadas en Phishing Lab; no guardamos tus respuestas individuales.</p></div></AppShell>
}
