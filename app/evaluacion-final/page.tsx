import { AppShell } from '@/components/app-shell'
import { Assessment } from '@/components/assessment'

export default function FinalAssessmentPage() {
  return <AppShell active="/evaluacion-final" title="Evaluación final"><div className="mb-6 text-center"><p className="eyebrow mb-3">Repasa lo aprendido</p><h1 className="text-3xl font-semibold tracking-tight">Evaluación final</h1><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">Vuelve a aplicar las señales de alerta. Compara este resultado con tu evaluación inicial en Mis resultados.</p></div><Assessment final /></AppShell>
}
