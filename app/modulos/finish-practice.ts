'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { challengesPerSession, isCategory, scenarios } from '@/lib/scenarios'

export async function finishModulePractice(category: string, positions: number[]) {
  if (!isCategory(category) || !Array.isArray(positions) ||
    positions.length !== Math.min(challengesPerSession, scenarios[category].length) ||
    new Set(positions).size !== positions.length ||
    positions.some(position => !Number.isInteger(position) || !scenarios[category][position - 1])) return false

  const supabase = await createClient()
  const { data, error } = await supabase.from('simulaciones').select('position')
    .eq('category', category).in('position', positions)
  if (error) {
    console.error('No se pudieron consultar las respuestas del módulo', error.code)
    return false
  }
  if (data?.length !== positions.length) return false

  const { error: saveError } = await supabase.from('progreso').insert({ module_id: category })
  if (saveError && saveError.code !== '23505') {
    console.error('No se pudo registrar la finalización del módulo', saveError.code)
    return false
  }

  revalidatePath('/modulos')
  revalidatePath('/dashboard')
  revalidatePath('/evaluacion-final')
  return true
}
