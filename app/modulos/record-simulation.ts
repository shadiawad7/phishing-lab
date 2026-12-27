'use server'

import { createClient } from '@/lib/supabase/server'
import { scenarios, isCategory } from '@/lib/scenarios'

export async function recordSimulation(category: string, position: number, suspicious: boolean) {
  if (
    !isCategory(category) || !Number.isInteger(position) ||
    !scenarios[category][position - 1] || typeof suspicious !== 'boolean'
  ) return { error: true }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('learning_record_simulation', {
    p_category: category, p_position: position, p_suspicious: suspicious,
  })

  return error || typeof data !== 'boolean' ? { error: true } : { correct: data }
}
