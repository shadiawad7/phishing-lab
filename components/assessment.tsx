'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, Check, RotateCcw, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const questions = [
  { prompt: 'Recibes un correo inesperado que amenaza con cerrar tu cuenta en unas horas. ¿Qué haces primero?', options: ['Abro el enlace para evitar el cierre.', 'Verifico la solicitud desde la web o app oficial.', 'Respondo al remitente para preguntar si es real.'], correct: 1, note: 'La urgencia busca reducir el tiempo para pensar. Verifica por una vía independiente, no desde el mensaje.' },
  { prompt: 'Un SMS anuncia un paquete que no esperabas y muestra un enlace. ¿Qué señal merece atención?', options: ['El mensaje incluye mi nombre.', 'No esperaba la entrega y el enlace dirige a un dominio desconocido.', 'El texto tiene un logotipo de la empresa.'], correct: 1, note: 'El contexto y el dominio son más útiles que un nombre o logotipo, que pueden copiarse.' },
  { prompt: 'Encuentras un código QR pegado encima de otro en un cartel. ¿Cuál es la opción más segura?', options: ['Escanearlo y decidir después de abrirlo.', 'No escanearlo; preguntar al establecimiento por el destino correcto.', 'Compartir una foto del código en redes.'], correct: 1, note: 'Un QR puede ocultar un destino. Confirma el origen antes de abrirlo.' },
  { prompt: 'Una página tiene el aspecto habitual de un servicio, pero su dominio contiene una palabra adicional. ¿Qué conviene hacer?', options: ['Comprobar cuidadosamente el dominio y entrar desde una dirección conocida.', 'Iniciar sesión: el diseño parece correcto.', 'Introducir cualquier dato para comprobar si funciona.'], correct: 0, note: 'El aspecto visual se puede imitar. El dominio exacto y una ruta conocida ofrecen una verificación más segura.' },
]

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export function Assessment({ final = false }: { final?: boolean }) {
  const [step, setStep] = useState(0)
  const [choice, setChoice] = useState<number | null>(null)
  const [answers, setAnswers] = useState<number[]>([])
  const [startedAt] = useState(() => Date.now())
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [completed, setCompleted] = useState<{ score: number; elapsed: number } | null>(null)
  const complete = step >= questions.length
  const current = questions[step]

  const submit = async () => {
    if (choice === null) return
    const nextAnswers = [...answers, choice]
    setAnswers(nextAnswers)
    setChoice(null)
    setStep((currentStep) => currentStep + 1)

    if (nextAnswers.length !== questions.length) return

    const score = nextAnswers.filter((answer, i) => answer === questions[i].correct).length
    const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000))
    setCompleted({ score, elapsed })
    setSaveStatus('saving')

    try {
      const supabase = createClient()
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError || !user) {
        setSaveStatus('error')
        return
      }

      const { error } = await supabase.from('assessment_results').insert({
        user_id: user.id,
        assessment_type: final ? 'final' : 'initial',
        score,
        total_questions: questions.length,
        duration_seconds: elapsed,
      })
      setSaveStatus(error ? 'error' : 'saved')
    } catch {
      setSaveStatus('error')
    }
  }

  const restart = () => {
    setStep(0)
    setChoice(null)
    setAnswers([])
    setSaveStatus('idle')
    setCompleted(null)
  }

  if (complete) {
    return <section className="panel mx-auto max-w-2xl p-6 sm:p-8" aria-live="polite"><span className="grid size-12 place-items-center rounded-xl bg-secondary text-primary"><ShieldCheck size={23} /></span><p className="eyebrow mt-5">Evaluación completada</p><h2 className="mt-2 text-3xl font-semibold">{completed?.score ?? 0} de {questions.length} respuestas acertadas</h2><p className="mt-2 text-sm text-muted-foreground">Tiempo empleado: {completed?.elapsed ?? 0} s · {final ? 'evaluación final' : 'evaluación inicial'}</p><div className="mt-6 flex flex-col gap-3">{questions.map((question, i) => <div key={question.prompt} className="rounded-xl border border-border bg-background p-4"><div className="flex items-start gap-2 text-sm font-medium"><span className="mt-0.5 text-primary">{answers[i] === question.correct ? <Check size={16} /> : '•'}</span>{question.prompt}</div><p className="mt-2 pl-6 text-sm leading-6 text-muted-foreground">{question.note}</p></div>)}</div><p role="status" aria-live="polite" className="mt-5 text-sm leading-6 text-muted-foreground">{saveStatus === 'saving' ? 'Guardando tu resultado privado…' : saveStatus === 'saved' ? 'Resultado guardado en tu cuenta.' : saveStatus === 'error' ? 'No se pudo guardar el resultado. Puedes repetir la evaluación para intentarlo de nuevo.' : ''}</p><div className="mt-5 flex flex-wrap gap-3"><button onClick={restart} className="btn-quiet"><RotateCcw size={15} />Repetir evaluación</button><Link className="btn-primary" href="/resultados">Ver resultados <ArrowRight size={16} /></Link></div></section>
  }

  return <section className="panel mx-auto max-w-2xl p-6 sm:p-8"><div className="flex items-center justify-between gap-4"><p className="eyebrow">{final ? 'Evaluación final' : 'Evaluación inicial'}</p><p className="text-xs text-muted-foreground">Pregunta {step + 1} de {questions.length}</p></div><div className="progress-track mt-4"><div className="progress-fill" style={{ width: `${((step + 1) / questions.length) * 100}%` }} /></div><h2 className="mt-7 text-xl font-semibold leading-8">{current.prompt}</h2><div className="mt-5 flex flex-col gap-3" role="radiogroup" aria-label="Opciones de respuesta">{current.options.map((option, i) => <button key={option} type="button" role="radio" aria-checked={choice === i} onClick={() => setChoice(i)} className={`rounded-xl border p-4 text-left text-sm leading-6 transition ${choice === i ? 'border-primary bg-secondary text-foreground' : 'border-border bg-background text-muted-foreground hover:border-primary'}`}>{option}</button>)}</div><div className="mt-6 flex items-center justify-between gap-3"><span className="text-xs text-muted-foreground">El resultado se guarda en tu cuenta.</span><button className="btn-primary shrink-0" disabled={choice === null} onClick={submit}>{step === questions.length - 1 ? 'Finalizar' : 'Continuar'} <ArrowRight size={15} /></button></div></section>
}
