'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { ScenarioPreview } from './scenario-preview'
import { finishModulePractice } from '@/app/modulos/finish-practice'
import { recordSimulation } from '@/app/modulos/record-simulation'
import { scenarios, type Category } from '@/lib/scenarios'

export function ModulePractice({ category, title, positions }: { category: Category; title: string; positions: number[] }) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [selection, setSelection] = useState<boolean | null>(null)
  const [answer, setAnswer] = useState<{ correct: boolean; selectedSuspicious: boolean } | null>(null)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()
  const position = positions[step]
  const current = scenarios[category][position - 1]
  const isQr = category === 'quishing'
  const isLast = step === positions.length - 1
  const suspicious = answer ? answer.correct === answer.selectedSuspicious : false

  function submit(selectedSuspicious: boolean) {
    setError('')
    startTransition(async () => {
      try {
        const response = await recordSimulation(category, position, selectedSuspicious)
        if (typeof response.correct === 'boolean') setAnswer({ correct: response.correct, selectedSuspicious })
        else setError('No se pudo guardar tu respuesta. Vuelve a intentarlo.')
      } catch {
        setError('No se pudo guardar tu respuesta. Vuelve a intentarlo.')
      }
    })
  }

  function advance() {
    setError('')
    if (!isLast) {
      setStep(step + 1)
      setAnswer(null)
      setSelection(null)
      return
    }

    startTransition(async () => {
      try {
        if (await finishModulePractice(category, positions)) router.push('/modulos')
        else setError('No se pudo completar el módulo. Vuelve a intentarlo.')
      } catch {
        setError('No se pudo completar el módulo. Vuelve a intentarlo.')
      }
    })
  }

  return <>
    <Link href="/modulos" className="text-sm text-primary underline">Volver a módulos</Link>
    <h1 className="mt-3 text-3xl font-semibold">{title}</h1>
    <p className="mt-2 text-sm text-muted-foreground">Reto {step + 1} de {positions.length} · Tus estadísticas conservan la primera respuesta de cada reto.</p>
    <div className="mt-5 grid gap-4 lg:grid-cols-2">
      <section className="panel p-5" aria-label="Situación del reto">
        {answer && <h2 className="text-xl font-semibold">{current.title}</h2>}
        <ScenarioPreview key={position} category={category} step={position - 1} suspicious={suspicious} />
      </section>
      <section className="panel p-5">
        <h2 className="font-semibold">{answer ? 'Corrección de tu respuesta' : isQr ? '¿Qué harías con el QR?' : '¿Cómo lo clasificarías?'}</h2>
        {!answer && <form className="mt-4 grid gap-3" onSubmit={event => {
          event.preventDefault()
          if (selection !== null && !pending) submit(selection)
        }}>
          <fieldset className="flex flex-wrap gap-3" aria-label="Clasificación" disabled={pending}>
            <label className="btn-quiet"><input type="radio" name="classification" checked={selection === true} onChange={() => setSelection(true)} /> <span>{isQr ? 'Evitarlo y verificar el aviso' : 'Sospechoso'}</span></label>
            <label className="btn-quiet"><input type="radio" name="classification" checked={selection === false} onChange={() => setSelection(false)} /> <span>{isQr ? 'Confiaría en la página' : 'Legítimo'}</span></label>
          </fieldset>
          <button type="submit" className="btn-quiet w-fit" disabled={selection === null || pending}>{pending ? 'Guardando…' : 'Guardar respuesta'}</button>
        </form>}
        {answer && <div className="mt-4 text-sm" role="status">
          <p className="font-semibold">{answer.correct ? 'Clasificación correcta' : 'Revisa tu clasificación'}</p>
          <p className="mt-2 font-medium">{suspicious ? 'Caso sospechoso' : 'Caso legítimo'}</p>
          <p className="mt-2">{current.detail}</p>
          <p className="mt-2">{current.advice}</p>
        </div>}
        {error && <p className="mt-4 text-sm" role="alert">{error}</p>}
        <button type="button" className="btn-primary mt-4" disabled={!answer || pending} onClick={advance}>
          {isLast ? 'Terminar módulo' : 'Siguiente situación'}
        </button>
      </section>
    </div>
  </>
}
