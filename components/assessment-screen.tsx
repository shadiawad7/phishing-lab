import Link from 'next/link'
import { AppShell } from '@/components/app-shell'
import { Assessment } from '@/components/assessment'
import { createClient } from '@/lib/supabase/server'
import type { AssessmentKind, AssessmentQuestion } from '@/lib/learning'

export async function AssessmentScreen({ kind }: { kind: AssessmentKind }) {
  const initial = kind === 'initial'
  const title = initial ? 'Evaluación inicial' : 'Evaluación final'
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data, error } = user
    ? await supabase.rpc('learning_assessment', { p_kind: kind })
    : { data: null, error: null }
  const questions = (data ?? []) as AssessmentQuestion[]
  const { data: attempt } = questions.length
    ? await supabase.from('intentos').select('id')
        .eq('assessment_kind', kind).eq('version', questions[0].version).maybeSingle()
    : { data: null }

  return <AppShell active={initial ? '/evaluacion' : '/evaluacion-final'} title={title}>
    <header className="mb-6 text-center">
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {initial ? 'Identifica tu punto de partida antes de empezar los módulos.' : 'Aplica lo aprendido y compara ambas evaluaciones.'}
      </p>
    </header>
    {error ? <p role="alert">No se pudo cargar la evaluación. Inténtalo más tarde.</p>
      : attempt ? <Link className="btn-primary" href="/resultados">Consultar mi resultado</Link>
      : questions.length ? <Assessment kind={kind} questions={questions} />
      : initial ? <p role="status">La evaluación inicial todavía no está disponible.</p>
      : <Link className="btn-primary" href="/modulos">Completar los módulos para acceder</Link>}
  </AppShell>
}
