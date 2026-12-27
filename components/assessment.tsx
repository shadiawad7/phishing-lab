'use client'

import Link from 'next/link'
import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { submitAssessment } from '@/app/evaluacion/actions'
import type { AssessmentKind, AssessmentQuestion } from '@/lib/learning'

export function Assessment({ kind, questions }: { kind: AssessmentKind; questions: AssessmentQuestion[] }) {
  const [step, setStep] = useState(0)
  const [begun, setBegun] = useState(false)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()
  const timings = useRef<Record<number, number>>({})
  const started = useRef<number | null>(null)
  const router = useRouter()
  const question = questions[step]
  const answered = Object.keys(answers).length

  function trackTime() {
    const now = performance.now()
    const previous = started.current ?? now
    timings.current[step] = Math.min(3600000, (timings.current[step] ?? 0) + Math.round(now - previous))
    started.current = now
  }

  function submit() {
    trackTime()
    setError('')
    startTransition(async () => {
      try {
        const response = await submitAssessment(
          kind,
          questions[0].version,
          questions.map((_, index) => answers[index]),
          questions.map((_, index) => timings.current[index] ?? 0),
        )
        if (response.error) setError(response.error)
        else router.push('/resultados')
      } catch {
        setError('No se pudo guardar la evaluación. Puedes volver a intentarlo.')
      }
    })
  }

  if (!question) return <p role="status">No hay preguntas disponibles.</p>

  if (!begun) {
    return <section className="panel mx-auto max-w-2xl p-6">
      <p className="mb-4 text-sm text-muted-foreground">Puedes revisar tus respuestas antes de enviar el intento.</p>
      <button className="btn-primary" onClick={() => { started.current = performance.now(); setBegun(true) }}>Comenzar</button>
    </section>
  }

  return <section className="panel mx-auto max-w-2xl p-6 sm:p-8">
    <p className="text-sm text-muted-foreground">{answered} de {questions.length} respuestas</p>
    <progress className="mt-2 w-full accent-primary" aria-label="Preguntas respondidas" value={answered} max={questions.length} />
    <fieldset className="mt-5" disabled={pending}>
      <legend className="text-lg font-semibold">{step + 1}. {question.prompt}</legend>
      <div className="mt-4 grid gap-3">
        {question.options.map((option, index) => <label key={option} className="flex items-start gap-3 rounded-xl border border-border p-3">
          <input className="mt-1 accent-primary" type="radio" name="answer" checked={answers[step] === index + 1}
            onChange={() => setAnswers(current => ({ ...current, [step]: index + 1 }))} />
          {option}
        </label>)}
      </div>
    </fieldset>
    {error && <p className="mt-4 text-sm" role="alert">{error}</p>}
    <div className="mt-5 flex flex-wrap gap-3">
      <button className="btn-quiet" disabled={step === 0 || pending} onClick={() => { trackTime(); setStep(step - 1) }}>Anterior</button>
      {step < questions.length - 1
        ? <button className="btn-primary" disabled={answers[step] === undefined || pending} onClick={() => { trackTime(); setStep(step + 1) }}>Siguiente</button>
        : <button className="btn-primary" disabled={answered !== questions.length || pending} onClick={submit}>{pending ? 'Guardando…' : 'Enviar evaluación'}</button>}
      <Link href="/dashboard" className="btn-quiet">Salir</Link>
    </div>
  </section>
}
