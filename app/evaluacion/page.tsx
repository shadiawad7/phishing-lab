import { AppShell } from '@/components/app-shell'
import { Assessment } from '@/components/assessment'

export default function AssessmentPage() {
  return <AppShell active="/evaluacion" title="Evaluación inicial"><div className="mb-6 text-center"><p className="eyebrow mb-3">Antes de empezar</p><h1 className="text-3xl font-semibold tracking-tight">Evaluación inicial</h1><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">Cuatro situaciones para conocer tu punto de partida. No hay penalización: cada respuesta incluye una explicación educativa.</p></div><Assessment /></AppShell>
}
