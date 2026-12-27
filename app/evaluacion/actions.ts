'use server'

import { createClient } from '@/lib/supabase/server'
import type { AssessmentKind } from '@/lib/learning'

export async function submitAssessment(
  kind: AssessmentKind,
  version: number,
  options: number[],
  elapsed: number[],
) {
  if (
    !['initial', 'final'].includes(kind) || !Number.isSafeInteger(version) || version < 1 ||
    !Array.isArray(options) || !Array.isArray(elapsed) ||
    options.length !== 20 || elapsed.length !== 20 ||
    !options.every(option => Number.isInteger(option) && option >= 1 && option <= 10) ||
    !elapsed.every(time => Number.isInteger(time) && time >= 0 && time <= 3600000)
  ) return { error: 'Revisa que hayas respondido todas las preguntas.' }

  const supabase = await createClient()
  const { data: attempt, error } = await supabase.rpc('learning_submit_assessment', {
    p_kind: kind,
    p_version: version,
    p_options: options,
    p_elapsed: elapsed,
  })
  if (error || typeof attempt !== 'string') {
    return { error: 'No se pudo guardar la evaluación. Puedes volver a intentarlo.' }
  }

  return { attempt }
}
